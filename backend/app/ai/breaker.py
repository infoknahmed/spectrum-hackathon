"""A small, dependency-free circuit breaker for LLM providers.

Behaviour
---------
* **Closed** — requests flow normally. Every failure is timestamped. When the
  provider accumulates ``failure_threshold`` failures inside
  ``failure_window_seconds``, the breaker opens.
* **Open** — requests are skipped until ``recovery_seconds`` have elapsed.
* **Half-open** — exactly one probe request is admitted. Success closes the
  breaker and clears the failure history; failure re-opens it for another
  recovery period. If a probe never reports an outcome (for example the task
  was cancelled), a new probe is admitted after the recovery period.

The breaker is synchronous and protected by a lock so it can be shared safely
by concurrent async callers, worker threads, or both. It uses a monotonic clock
and is therefore immune to wall-clock adjustments.
"""

from __future__ import annotations

import threading
import time
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass
from enum import Enum

DEFAULT_FAILURE_THRESHOLD: int = 3
DEFAULT_FAILURE_WINDOW_SECONDS: float = 60.0
DEFAULT_RECOVERY_SECONDS: float = 60.0


class CircuitState(str, Enum):
    """Tri-state breaker state."""

    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


@dataclass(frozen=True, slots=True)
class BreakerSnapshot:
    """Point-in-time view of a breaker, useful for health endpoints and logs."""

    name: str
    state: CircuitState
    failures_in_window: int
    retry_in_seconds: float


class CircuitBreaker:
    """Skip a provider after repeated failures within a rolling time window.

    Args:
        name: Provider identifier, used for logging and snapshots.
        failure_threshold: Failures required inside the window to open the
            breaker.
        failure_window_seconds: Width of the rolling failure-count window.
        recovery_seconds: How long the breaker stays open before admitting a
            single half-open probe (and how long a probe may remain in flight).
        clock: Monotonic clock source, injectable for deterministic tests.

    Example::

        breaker = CircuitBreaker("gemini")
        if not breaker.allow_request():
            # skip this provider
            ...
        try:
            ...
        except Exception:
            breaker.record_failure()
        else:
            breaker.record_success()
    """

    def __init__(
        self,
        name: str,
        *,
        failure_threshold: int = DEFAULT_FAILURE_THRESHOLD,
        failure_window_seconds: float = DEFAULT_FAILURE_WINDOW_SECONDS,
        recovery_seconds: float = DEFAULT_RECOVERY_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        if not name:
            raise ValueError("name must be a non-empty string")
        if failure_threshold < 1:
            raise ValueError("failure_threshold must be >= 1")
        if failure_window_seconds <= 0:
            raise ValueError("failure_window_seconds must be > 0")
        if recovery_seconds <= 0:
            raise ValueError("recovery_seconds must be > 0")

        self._name = name
        self._failure_threshold = failure_threshold
        self._failure_window = failure_window_seconds
        self._recovery = recovery_seconds
        self._clock = clock
        self._lock = threading.Lock()

        self._state = CircuitState.CLOSED
        self._failures: deque[float] = deque()
        self._opened_at: float | None = None
        self._probe_in_flight = False
        self._probe_deadline: float | None = None

    @property
    def name(self) -> str:
        """The provider name this breaker guards."""

        return self._name

    @property
    def state(self) -> CircuitState:
        """Current effective state (an elapsed cooldown reads as half-open)."""

        with self._lock:
            now = self._clock()
            self._prune(now)
            if (
                self._state is CircuitState.OPEN
                and self._opened_at is not None
                and now - self._opened_at >= self._recovery
            ):
                return CircuitState.HALF_OPEN
            return self._state

    def allow_request(self) -> bool:
        """Return whether a request may proceed, reserving the half-open probe.

        Callers must report the outcome with :meth:`record_success` or
        :meth:`record_failure`; otherwise a half-open probe stays reserved until
        its deadline elapses.
        """

        with self._lock:
            now = self._clock()
            self._prune(now)

            if self._state is CircuitState.CLOSED:
                return True

            if self._state is CircuitState.OPEN:
                if (
                    self._opened_at is None
                    or now - self._opened_at < self._recovery
                ):
                    return False
                self._state = CircuitState.HALF_OPEN
                self._probe_in_flight = False
                self._probe_deadline = None

            # Half-open: admit one probe at a time, but never wedge forever if
            # the probe's outcome was never recorded.
            probing = self._probe_in_flight and (
                self._probe_deadline is None or now < self._probe_deadline
            )
            if probing:
                return False

            self._probe_in_flight = True
            self._probe_deadline = now + self._recovery
            return True

    def record_success(self) -> None:
        """Record a successful call.

        Success closes the breaker when it is open/half-open and clears the
        failure window. While closed, success does not erase recent failures:
        the policy is a rolling count of failures within the window, not a
        consecutive-failure count.
        """

        with self._lock:
            if self._state is not CircuitState.CLOSED:
                self._state = CircuitState.CLOSED
                self._failures.clear()
                self._opened_at = None
            self._probe_in_flight = False
            self._probe_deadline = None

    def record_failure(self) -> None:
        """Record a failed call, opening the breaker once the threshold is hit."""

        with self._lock:
            now = self._clock()
            self._failures.append(now)
            self._prune(now)

            if (
                self._state is not CircuitState.CLOSED
                or len(self._failures) >= self._failure_threshold
            ):
                self._open(now)

            self._probe_in_flight = False
            self._probe_deadline = None

    def reset(self) -> None:
        """Force the breaker closed and forget all recorded failures."""

        with self._lock:
            self._state = CircuitState.CLOSED
            self._failures.clear()
            self._opened_at = None
            self._probe_in_flight = False
            self._probe_deadline = None

    def snapshot(self) -> BreakerSnapshot:
        """Return an immutable view of the breaker's current condition."""

        with self._lock:
            now = self._clock()
            self._prune(now)

            state = self._state
            retry_in = 0.0
            if (
                state is CircuitState.OPEN
                and self._opened_at is not None
                and now - self._opened_at >= self._recovery
            ):
                state = CircuitState.HALF_OPEN
            elif state is CircuitState.OPEN and self._opened_at is not None:
                retry_in = max(0.0, self._recovery - (now - self._opened_at))

            return BreakerSnapshot(
                name=self._name,
                state=state,
                failures_in_window=len(self._failures),
                retry_in_seconds=retry_in,
            )

    def _open(self, now: float) -> None:
        """Move to open state, starting (or restarting) the cooldown."""

        self._state = CircuitState.OPEN
        self._opened_at = now
        self._probe_in_flight = False
        self._probe_deadline = None

    def _prune(self, now: float) -> None:
        """Drop failure timestamps that have fallen out of the rolling window."""

        cutoff = now - self._failure_window
        while self._failures and self._failures[0] <= cutoff:
            self._failures.popleft()
