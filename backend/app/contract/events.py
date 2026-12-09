"""Streaming agent-event contract.

Every message on ``POST /api/agent/run`` is one of these events, serialised as
``data: <json>`` under an SSE ``event: <type>`` line. ``seq`` starts at 0 and is
strictly increasing within a run.
"""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Any, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .api import ProposalOut


class _EventBase(BaseModel):
    """Fields common to every agent event."""

    model_config = ConfigDict(extra="forbid")

    type: str
    run_id: str
    seq: int = Field(ge=0)
    ts: str

    @field_validator("ts")
    @classmethod
    def _validate_iso_datetime(cls, value: str) -> str:
        """Reject timestamps that are not ISO-8601 datetimes."""
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class RunStartedEvent(_EventBase):
    """The run began."""

    type: Literal["run_started"] = "run_started"
    command: str


class StepStartedEvent(_EventBase):
    """A new agent step began."""

    type: Literal["step_started"] = "step_started"
    step_index: int
    label: str


class ThoughtEvent(_EventBase):
    """The agent's short public rationale for the step."""

    type: Literal["thought"] = "thought"
    step_index: int
    text: str = Field(max_length=280)


class ToolCallEvent(_EventBase):
    """The agent chose a tool and arguments."""

    type: Literal["tool_call"] = "tool_call"
    step_index: int
    tool: str
    args: dict[str, Any]


class ToolResultEvent(_EventBase):
    """A tool returned its result."""

    type: Literal["tool_result"] = "tool_result"
    step_index: int
    tool: str
    result: dict[str, Any]
    duration_ms: int


class ProviderSwitchEvent(_EventBase):
    """The LLM provider changed between calls."""

    type: Literal["provider_switch"] = "provider_switch"
    step_index: int
    from_provider: str
    to_provider: str
    reason: str


class ProposalCreatedEvent(_EventBase):
    """A proposal was persisted."""

    type: Literal["proposal_created"] = "proposal_created"
    proposal: ProposalOut


class RunCompletedEvent(_EventBase):
    """The run finished successfully."""

    type: Literal["run_completed"] = "run_completed"
    summary: str
    proposal_ids: list[str]


class RunFailedEvent(_EventBase):
    """The run ended with an error."""

    type: Literal["run_failed"] = "run_failed"
    error: str


AgentEvent = Annotated[
    Union[
        RunStartedEvent,
        StepStartedEvent,
        ThoughtEvent,
        ToolCallEvent,
        ToolResultEvent,
        ProviderSwitchEvent,
        ProposalCreatedEvent,
        RunCompletedEvent,
        RunFailedEvent,
    ],
    Field(discriminator="type"),
]

EVENT_TYPES: frozenset[str] = frozenset(
    {
        "run_started",
        "step_started",
        "thought",
        "tool_call",
        "tool_result",
        "provider_switch",
        "proposal_created",
        "run_completed",
        "run_failed",
    }
)
