"""File-backed "golden" response cache with record / replay / auto modes.

Each cached response is a single JSON document under the configured directory.
File names are derived from the cache key via SHA-256 so arbitrary keys (URLs,
prompts, JSON blobs) map deterministically onto safe paths, with a readable
slug prefix for operators.

Modes
-----
``record``
    Live responses are persisted. Reads are rejected: the cache is an output,
    not a fallback, in this mode.
``replay``
    Reads only. Writes are rejected, so a replay run can never corrupt the
    fixtures it depends on.
``auto``
    Reads are allowed for use as a fallback; writes are rejected. Live traffic
    is the source of truth.

All file I/O runs in a worker thread via :func:`asyncio.to_thread` so the event
loop is never blocked, and writes are atomic (temp file + ``os.replace``) so a
crash or concurrent reader never observes a partial JSON document.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import re
import tempfile
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

logger = logging.getLogger(__name__)

CacheMode = Literal["record", "replay", "auto"]

#: Every mode understood by :class:`GoldenCache`.
CACHE_MODES: frozenset[str] = frozenset({"record", "replay", "auto"})

#: Bumped whenever the on-disk schema changes incompatibly.
SCHEMA_VERSION: int = 1

_SLUG_PATTERN = re.compile(r"[^a-z0-9]+")
_MAX_SLUG_LENGTH = 48


class GoldenCacheError(RuntimeError):
    """Base error for golden-cache operations."""


class GoldenCacheMissError(GoldenCacheError):
    """Raised when a cache key has no entry in a mode that requires one."""

    def __init__(self, cache_key: str, folder: Path) -> None:
        super().__init__(f"no golden cache entry for key {cache_key!r} in {folder}")
        self.cache_key = cache_key
        self.folder = folder


class GoldenCacheModeError(GoldenCacheError):
    """Raised when an operation is not permitted in the active mode."""


@dataclass(frozen=True, slots=True)
class GoldenEntry:
    """A single cached completion and its provenance."""

    cache_key: str
    text: str
    provider: str
    created_at: str
    schema_version: int = SCHEMA_VERSION

    def to_dict(self) -> dict[str, object]:
        """Serialise the entry to a JSON-compatible mapping."""

        return {
            "schema_version": self.schema_version,
            "cache_key": self.cache_key,
            "text": self.text,
            "provider": self.provider,
            "created_at": self.created_at,
        }

    @classmethod
    def from_dict(cls, payload: object, *, source: Path) -> GoldenEntry:
        """Validate and deserialise an entry read from ``source``.

        Args:
            payload: Decoded JSON document.
            source: File the document came from, used in error messages.

        Raises:
            GoldenCacheError: The document is malformed or has an unsupported
                schema version.
        """

        if not isinstance(payload, dict):
            raise GoldenCacheError(f"{source}: entry is not a JSON object")

        schema_version = payload.get("schema_version")
        if schema_version != SCHEMA_VERSION:
            raise GoldenCacheError(
                f"{source}: unsupported schema_version {schema_version!r} "
                f"(expected {SCHEMA_VERSION})"
            )

        values: dict[str, str] = {}
        for field in ("cache_key", "text", "provider", "created_at"):
            value = payload.get(field)
            if not isinstance(value, str) or not value:
                raise GoldenCacheError(
                    f"{source}: field {field!r} must be a non-empty string"
                )
            values[field] = value

        return cls(schema_version=SCHEMA_VERSION, **values)


class GoldenCache:
    """Read and write golden completions rooted at ``folder``.

    Args:
        folder: Directory holding the JSON entries. It is created lazily on the
            first write, so a read-only replay deployment never mutates disk.
        mode: One of ``"record"``, ``"replay"`` or ``"auto"``.

    Raises:
        GoldenCacheModeError: ``mode`` is not a supported value.
    """

    def __init__(
        self, folder: str | Path, mode: CacheMode = "auto"
    ) -> None:
        if mode not in CACHE_MODES:
            raise GoldenCacheModeError(
                f"invalid cache mode {mode!r}; expected one of "
                f"{sorted(CACHE_MODES)}"
            )

        self._folder = Path(folder).expanduser().resolve()
        self._mode: CacheMode = mode

    @property
    def folder(self) -> Path:
        """Absolute path to the cache directory."""

        return self._folder

    @property
    def mode(self) -> CacheMode:
        """The active cache mode."""

        return self._mode

    def path_for(self, cache_key: str) -> Path:
        """Return the deterministic entry path for ``cache_key``.

        The key is hashed (not trusted as a filename), and a short readable slug
        is kept as a prefix for operator convenience.
        """

        self._validate_key(cache_key)
        digest = hashlib.sha256(cache_key.encode("utf-8")).hexdigest()[:16]
        slug = _SLUG_PATTERN.sub("-", cache_key.lower()).strip("-")[
            :_MAX_SLUG_LENGTH
        ].strip("-")
        filename = f"{slug}-{digest}.json" if slug else f"{digest}.json"
        return self._folder / filename

    async def get(self, cache_key: str) -> GoldenEntry | None:
        """Return the cached entry for ``cache_key``, or ``None`` if absent.

        A missing, unreadable, corrupt, or key-mismatched entry is treated as a
        cache miss and logged; it never raises for data reasons. Reads are
        rejected in ``record`` mode.

        Raises:
            GoldenCacheModeError: The cache is in ``record`` mode.
        """

        if self._mode == "record":
            raise GoldenCacheModeError(
                "get() is not available in record mode; record mode only writes"
            )

        path = self.path_for(cache_key)
        entry = await asyncio.to_thread(self._read_entry, path, cache_key)
        if entry is not None:
            logger.debug("golden cache hit for key %r (%s)", cache_key, path.name)
        return entry

    async def put(
        self,
        cache_key: str,
        text: str,
        provider: str,
    ) -> GoldenEntry:
        """Persist a completion for ``cache_key``, overwriting any existing entry.

        Writes are atomic. Only ``record`` mode may write.

        Args:
            cache_key: Stable identifier for the request (for example a hash of
                the messages).
            text: Provider response text to store.
            provider: Name of the provider that produced ``text``.

        Returns:
            The entry as written.

        Raises:
            GoldenCacheModeError: The cache is not in ``record`` mode.
            GoldenCacheError: The entry could not be written.
        """

        if self._mode != "record":
            raise GoldenCacheModeError(
                f"put() requires record mode; cache is in {self._mode!r} mode"
            )

        self._validate_key(cache_key)
        if not isinstance(text, str) or not text.strip():
            raise ValueError("text must be a non-empty string")
        if not isinstance(provider, str) or not provider.strip():
            raise ValueError("provider must be a non-empty string")

        entry = GoldenEntry(
            cache_key=cache_key,
            text=text,
            provider=provider,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        path = self.path_for(cache_key)
        await asyncio.to_thread(self._write_entry, path, entry)
        logger.info(
            "golden cache recorded key %r from provider %r (%s)",
            cache_key,
            provider,
            path.name,
        )
        return entry

    async def delete(self, cache_key: str) -> bool:
        """Delete the entry for ``cache_key``.

        Returns:
            ``True`` if a file was removed, ``False`` if there was nothing to
            delete.
        """

        path = self.path_for(cache_key)
        return await asyncio.to_thread(self._delete_entry, path)

    def _read_entry(self, path: Path, cache_key: str) -> GoldenEntry | None:
        try:
            raw = path.read_text(encoding="utf-8")
        except FileNotFoundError:
            return None
        except OSError as exc:
            logger.warning("could not read golden entry %s: %s", path, exc)
            return None

        try:
            payload = json.loads(raw)
            entry = GoldenEntry.from_dict(payload, source=path)
        except (json.JSONDecodeError, GoldenCacheError) as exc:
            logger.warning("ignoring corrupt golden entry %s: %s", path, exc)
            return None

        if entry.cache_key != cache_key:
            logger.warning(
                "ignoring golden entry %s: key mismatch (file has %r, wanted %r)",
                path,
                entry.cache_key,
                cache_key,
            )
            return None

        return entry

    def _write_entry(self, path: Path, entry: GoldenEntry) -> None:
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            payload = json.dumps(
                entry.to_dict(), indent=2, sort_keys=True, ensure_ascii=False
            )
            temp_path: Path | None = None
            try:
                with tempfile.NamedTemporaryFile(
                    mode="w",
                    encoding="utf-8",
                    dir=path.parent,
                    prefix=".tmp-",
                    suffix=".json",
                    delete=False,
                ) as handle:
                    temp_path = Path(handle.name)
                    handle.write(payload)
                    handle.write("\n")
                    handle.flush()
                    os.fsync(handle.fileno())
                os.replace(temp_path, path)
            except BaseException:
                if temp_path is not None:
                    try:
                        temp_path.unlink(missing_ok=True)
                    except OSError:
                        pass
                raise
        except OSError as exc:
            raise GoldenCacheError(f"could not write golden entry {path}: {exc}") from exc

    def _delete_entry(self, path: Path) -> bool:
        try:
            path.unlink()
        except FileNotFoundError:
            return False
        except OSError as exc:
            raise GoldenCacheError(
                f"could not delete golden entry {path}: {exc}"
            ) from exc
        return True

    @staticmethod
    def _validate_key(cache_key: str) -> None:
        if not isinstance(cache_key, str) or not cache_key.strip():
            raise ValueError("cache_key must be a non-empty string")

    def __repr__(self) -> str:
        return f"GoldenCache(folder={str(self._folder)!r}, mode={self._mode!r})"
