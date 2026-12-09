"""LLM client protocol and a thin failover wrapper over ``app.ai.chain``.

The wrapper masks PII, asks for JSON only, strips code fences, parses, and
validates against the requested Pydantic model (retrying the parse once). It
does not modify the failover internals.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any, Literal, Protocol, TypeVar, cast, runtime_checkable

from pydantic import BaseModel, ConfigDict, ValidationError

from ..ai.chain import CHAIN, complete
from .pii import mask_pii, restore_pii

T = TypeVar("T", bound=BaseModel)

JSON_INSTRUCTION = (
    "Respond with exactly one JSON object and nothing else. "
    "Do not wrap it in code fences and do not add prose."
)

_JSON_FENCE = "```"

# Demo-only kill switch: force the primary provider to be skipped.
_kill_primary = False


def set_kill_primary(killed: bool) -> None:
    """Enable or disable the demo kill switch for the primary provider."""
    global _kill_primary
    _kill_primary = killed


def kill_primary_active() -> bool:
    """Return whether the demo kill switch is on."""
    return _kill_primary


class Message(BaseModel):
    """One chat message."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["system", "user", "assistant", "tool"]
    content: str


@runtime_checkable
class LLMClient(Protocol):
    """Anything that can return a validated JSON model plus its provider name."""

    async def complete_json(
        self,
        *,
        system: str,
        messages: list[Message],
        response_model: type[T],
    ) -> tuple[T, str]:
        """Return ``(validated_model, provider_name)``."""
        ...


class LLMError(RuntimeError):
    """Raised when no provider returned usable JSON."""


def _extract_json(text: str) -> Any:
    """Strip code fences and parse the first JSON object in ``text``."""
    cleaned = text.strip()
    if cleaned.startswith(_JSON_FENCE):
        cleaned = cleaned[len(_JSON_FENCE) :].strip()
        if cleaned.startswith("json"):
            cleaned = cleaned[4:].strip()
        if cleaned.endswith(_JSON_FENCE):
            cleaned = cleaned[: -len(_JSON_FENCE)].strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end < start:
        raise ValueError("response contains no JSON object")
    return json.loads(cleaned[start : end + 1])


class FailoverLLMClient:
    """JSON-only wrapper around the skeleton's Gemini -> DeepSeek chain."""

    async def complete_json(
        self,
        *,
        system: str,
        messages: list[Message],
        response_model: type[T],
    ) -> tuple[T, str]:
        """Call the chain, mask PII, and validate JSON into ``response_model``."""
        masked_system, mapping = mask_pii(system)
        masked_messages: list[dict[str, str]] = []
        for message in messages:
            masked_content, local_mapping = mask_pii(message.content)
            mapping.update(local_mapping)
            masked_messages.append({"role": message.role, "content": masked_content})

        payload = [{"role": "system", "content": f"{masked_system}\n\n{JSON_INSTRUCTION}"}]
        payload.extend(masked_messages)

        fingerprint = json.dumps(
            {"system": masked_system, "messages": masked_messages, "model": response_model.__name__},
            sort_keys=True,
            ensure_ascii=False,
        )
        cache_key = "opspilot-" + hashlib.sha256(fingerprint.encode("utf-8")).hexdigest()

        last_error: Exception | None = None
        for _attempt in range(2):
            raw_text, provider = await self._call(payload, cache_key)
            restored = restore_pii(raw_text, mapping)
            try:
                data = _extract_json(restored)
                return cast(T, response_model.model_validate(data)), provider
            except (ValueError, json.JSONDecodeError, ValidationError) as exc:
                last_error = exc
                continue

        raise LLMError(f"could not parse a valid {response_model.__name__} response") from last_error

    async def _call(
        self, payload: list[dict[str, str]], cache_key: str
    ) -> tuple[str, str]:
        """Call the chain, optionally forcing the primary provider to fail."""
        original_key: Any = None
        forced = _kill_primary and bool(CHAIN)
        if forced:
            original_key = CHAIN[0].get("key")
            CHAIN[0]["key"] = None
        try:
            response = await complete(payload, cache_key=cache_key)
        except Exception as exc:  # provider chain exhausted
            raise LLMError("all LLM providers and the golden cache failed") from exc
        finally:
            if forced:
                CHAIN[0]["key"] = original_key
        return str(response["text"]), str(response["provider"])
