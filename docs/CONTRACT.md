# OpsPilot API Contract (frozen)

Base URL: `/api`. All money is **integer paise** (never floats). Dates are
ISO-8601 (`YYYY-MM-DD`), timestamps ISO-8601 datetimes. Every response may fail
with `{"detail": "..."}` (`ErrorOut`).

Auth: `Authorization: Bearer <jwt>` on every route (skeleton JWT dependency).

## POST /api/agent/run

Request body (`AgentRunRequest`):

```json
{"command": "Protect cash for the next 13 weeks", "resume_run_id": null}
```

Response: `text/event-stream` (SSE, `Cache-Control: no-cache`,
`X-Accel-Buffering: no`). Each message is exactly:

```
event: <type>
data: <json>
<blank line>
```

Event types (`AgentEvent`, discriminated on `type`). Every event carries
`type, run_id, seq (int, starts at 0), ts (ISO datetime)`. `seq` is strictly
increasing per run.

| type | extra fields |
| --- | --- |
| `run_started` | `command: str` |
| `step_started` | `step_index: int, label: str` |
| `thought` | `step_index: int, text: str (<=280 chars)` |
| `tool_call` | `step_index: int, tool: str, args: object` |
| `tool_result` | `step_index: int, tool: str, result: object, duration_ms: int` |
| `provider_switch` | `step_index: int, from_provider: str, to_provider: str, reason: str` |
| `proposal_created` | `proposal: ProposalOut` |
| `run_completed` | `summary: str, proposal_ids: [str]` |
| `run_failed` | `error: str` |

Ordering within a step: `step_started`, `thought`, `tool_call`, `tool_result`.
`provider_switch`, when present, appears immediately after `step_started`.
Proposals are emitted after the last step, then `run_completed`. A failing run
ends with `run_failed` and no `run_completed`.

`ProposalOut`:

```json
{"id": "...", "run_id": "...", "kind": "collection_reminder",
 "title": "...", "summary": "...", "payload": {}, "evidence": {},
 "risk_level": "low|medium|high", "status": "pending|approved|rejected|executed",
 "created_at": "2026-12-09T09:15:00+00:00"}
```

## GET /api/cash/forecast?scenario=likely|worst&whatif=none|approved

`ForecastOut`:

```json
{"scenario": "likely",
 "weeks": [{"week_number": 1, "inflow_paise": 0, "outflow_paise": 3500000,
            "closing_balance_paise": 6500000}],
 "first_negative_week": 5, "min_balance_paise": -2500000,
 "min_balance_week": 5, "beyond_horizon_inflow_paise": 900000,
 "assumptions": ["..."]}
```

`whatif=approved` assumes approved collection reminders are collected in week 1
and approved purchase orders become extra bills due `today + lead_time_days`.
Each what-if shows up in `assumptions`.

## GET /api/proposals

Response: `[ProposalOut]`, newest first.

## POST /api/proposals/{id}/decide

Request: `{"decision": "approve"}` or `{"decision": "reject"}`.
Approve sets `status=executed` with
`payload.execution = {"simulated": true, "at": <iso>}` — no real message or
order is sent. Response: the updated `ProposalOut`.

## POST /api/debug/kill-provider

Demo flag only (enabled by `OPSPILOT_DEMO_KILL=1`). Forces the primary LLM
provider to fail so the failover path can be shown live. Response:
`{"killed": true, "primary": "gemini"}`.

## Compatibility rules

- Money: integer paise everywhere; field names end in `_paise`.
- Floats only for non-money ratios (velocity, probability, score).
- Sequences are 0-based and strictly increasing.
- `docs/mocks/sample_run.jsonl` is a full valid run; frontend may replay it.
