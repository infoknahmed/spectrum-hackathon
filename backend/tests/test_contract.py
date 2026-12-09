"""Contract freeze tests: the sample run must validate against AgentEvent."""

from __future__ import annotations

import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

from pydantic import TypeAdapter

from backend.app.contract.events import AgentEvent

SAMPLE_PATH = Path(__file__).resolve().parents[2] / "docs" / "mocks" / "sample_run.jsonl"

EVENT_ADAPTER: TypeAdapter[Any] = TypeAdapter(AgentEvent)


def load_events() -> list[dict[str, Any]]:
    """Load the sample run as raw JSON objects."""
    lines = [line for line in SAMPLE_PATH.read_text(encoding="utf-8").splitlines() if line.strip()]
    return [json.loads(line) for line in lines]


def iter_money_fields(value: Any, path: str = "$") -> Iterator[tuple[str, Any]]:
    """Yield (path, value) for every key ending in ``_paise``."""
    if isinstance(value, dict):
        for key, child in value.items():
            child_path = f"{path}.{key}"
            if key.endswith("_paise"):
                yield child_path, child
            yield from iter_money_fields(child, child_path)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from iter_money_fields(child, f"{path}[{index}]")


def test_every_line_validates() -> None:
    """Each line must parse as a discriminated AgentEvent."""
    events = load_events()
    assert len(events) >= 14
    parsed = [EVENT_ADAPTER.validate_python(event) for event in events]
    assert [event.type for event in parsed][0] == "run_started"
    assert parsed[-1].type == "run_completed"


def test_sequence_is_strictly_increasing_from_zero() -> None:
    """seq must start at 0 and strictly increase."""
    events = load_events()
    seqs = [event["seq"] for event in events]
    assert seqs[0] == 0
    assert all(later > earlier for earlier, later in zip(seqs, seqs[1:]))


def test_sample_contains_required_event_types() -> None:
    """The mock must demonstrate a provider switch and two proposals."""
    types = [event["type"] for event in load_events()]
    assert types.count("provider_switch") == 1
    assert types.count("proposal_created") == 2


def test_all_money_fields_are_ints() -> None:
    """No money value may be a float or a string."""
    for event in load_events():
        for path, value in iter_money_fields(event):
            assert isinstance(value, int) and not isinstance(value, bool), f"{path} is not int: {value!r}"
