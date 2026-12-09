"""Retry transient LLM-provider failures with exponential backoff and full jitter.

The retry policy is intentionally narrow: only HTTP responses that are safe to
replay are retried (408, 429, 500, 502, 503, 504). Authentication errors, bad
requests, context-window overflows and transport failures (connection errors,
timeouts) are surfaced immediately so the caller can fail over to the next
provider without hammering an endpoint that is already unreachable.

Usage::

    text = await call_with_retry(lambda: provider_call(...))

``func`` is a zero-argument factory returning a fresh awaitable for every
attempt, which is required for correctness when retrying HTTP requests.
"""

from __future__ import annotations

import asyncio
import logging
import math
import random
from collections.abc import Awaitable, Callable
from typing import TypeVar

logger = logging.getLogger(__name__)

T = TypeVar("T")

#: HTTP status codes that indicate a transient failure worth retrying.
RETRYABLE_STATUS_CODES: frozenset[int] = frozenset({408, 429, 500, 502, 503, 504})

#: Hard ceiling on retries per call (in addition to the initial attempt).
MAX_RETRIES: int = 4

#: First backoff ceiling, in seconds. Each retry doubles the ceiling.
DEFAULT_BASE_DELAY_SECONDS: float = 0.5

#: Upper bound on the jitter window for a single retry, in seconds.
DEFAULT_MAX_DELAY_SECONDS: float = 8.0

_RNG = random.Random()


class RetryExhaustedError(RuntimeError):
    """Raised when a retryable error persists through every permitted attempt.

    Attributes:
        attempts: Total number of attempts made (initial call included).
        last_error: The exception raised by the final attempt.
    """

    def __init__(self, attempts: int, last_error: BaseException) -> None:
        super().__init__(
            f"call failed after {attempts} attempt(s): "
            f"{type(last_error).__name__}: {last_error}"
        )
        self.attempts = attempts
        self.last_error = last_error


def status_code_of(exc: BaseException) -> int | None:
    """Extract an HTTP status code from an exception, if one is attached.

    Supports LiteLLM/OpenAI-style exceptions (``status_code``) and
    ``httpx.HTTPStatusError``-style exceptions (``response.status_code``).
    """

    status_code = getattr(exc, "status_code", None)
    if isinstance(status_code, int):
        return status_code

    response = getattr(exc, "response", None)
    response_status = getattr(response, "status_code", None)
    if isinstance(response_status, int):
        return response_status

    return None


def is_retryable(exc: BaseException) -> bool:
    """Return ``True`` when ``exc`` represents a transient, retryable failure."""

    status_code = status_code_of(exc)
    return status_code is not None and status_code in RETRYABLE_STATUS_CODES


def compute_backoff(
    retry_number: int,
    *,
    base_delay: float = DEFAULT_BASE_DELAY_SECONDS,
    max_delay: float = DEFAULT_MAX_DELAY_SECONDS,
    rng: random.Random | None = None,
) -> float:
    """Return a full-jitter delay for the given retry number (1-based).

    Full jitter draws uniformly from ``[0, min(max_delay, base_delay * 2 ** (n-1))]``.
    It avoids synchronized retry storms across concurrent callers while still
    preserving exponential growth of the worst-case wait.

    Args:
        retry_number: Retry index, starting at 1 for the first retry.
        base_delay: Base backoff ceiling in seconds.
        max_delay: Absolute ceiling for any single delay in seconds.
        rng: Optional random source, injectable for deterministic tests.

    Returns:
        A non-negative delay in seconds.
    """

    if retry_number < 1:
        raise ValueError("retry_number must be >= 1")
    if base_delay <= 0 or max_delay <= 0:
        return 0.0

    # Clamp the exponent before exponentiation so huge retry numbers cannot
    # overflow a float; the min() against max_delay does the real capping.
    exponent = min(retry_number - 1, 30)
    ceiling = min(max_delay, base_delay * math.pow(2.0, exponent))
    generator = rng if rng is not None else _RNG
    return generator.uniform(0.0, ceiling)


async def call_with_retry(
    func: Callable[[], Awaitable[T]],
    *,
    max_retries: int = MAX_RETRIES,
    base_delay: float = DEFAULT_BASE_DELAY_SECONDS,
    max_delay: float = DEFAULT_MAX_DELAY_SECONDS,
    rng: random.Random | None = None,
    sleep: Callable[[float], Awaitable[None]] = asyncio.sleep,
) -> T:
    """Await ``func()``, retrying transient failures with full-jitter backoff.

    Retries occur only for :data:`RETRYABLE_STATUS_CODES` and never exceed
    :data:`MAX_RETRIES`, regardless of ``max_retries``. Non-retryable exceptions
    propagate unchanged so the caller can decide whether to fall through to the
    next provider. When retryable failures exhaust the budget, a
    :class:`RetryExhaustedError` is raised with the last error chained.

    Args:
        func: Zero-argument factory returning a fresh awaitable per attempt.
        max_retries: Requested retries; clamped to the ``[0, MAX_RETRIES]`` range.
        base_delay: First backoff ceiling in seconds.
        max_delay: Absolute ceiling for any single delay in seconds.
        rng: Optional random source, injectable for deterministic tests.
        sleep: Async sleep implementation, injectable for tests.

    Returns:
        The value returned by the first successful attempt.

    Raises:
        RetryExhaustedError: All retryable attempts failed.
        asyncio.CancelledError: The surrounding task was cancelled (never retried).
    """

    retries = max(0, min(int(max_retries), MAX_RETRIES))
    retries_used = 0

    while True:
        try:
            return await func()
        except Exception as exc:
            if not is_retryable(exc):
                raise

            if retries_used >= retries:
                raise RetryExhaustedError(retries_used + 1, exc) from exc

            retries_used += 1
            delay = compute_backoff(
                retries_used, base_delay=base_delay, max_delay=max_delay, rng=rng
            )
            logger.warning(
                "retryable provider error (status=%s); retry %d/%d in %.2fs",
                status_code_of(exc),
                retries_used,
                retries,
                delay,
            )
            await sleep(delay)
