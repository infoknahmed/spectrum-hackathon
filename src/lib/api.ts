/**
 * Demo API facade.
 *
 * In the hackathon build every network call is replaced by a Golden Cache
 * read. The 500ms latency is deliberate: it exercises the Skeleton states
 * that the production UI will use, without ever touching the live LLM API.
 */

import {
  agents_run,
  buyers_risk,
  cash_forecast,
  negotiation_draft,
  proposals,
  type AgentRunEvent,
  type BuyerRisk,
  type CashForecast,
  type ForecastScenario,
  type NegotiationDraft,
  type Proposal,
} from "@/lib/golden-cache";

export const GOLDEN_CACHE_LATENCY_MS = 500;
export const AGENT_STEP_MS = 1_000;

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function snapshot<T>(value: T): T {
  return typeof structuredClone === "function"
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T);
}

/* ------------------------------------------------------------------ */
/* Read endpoints                                                      */
/* ------------------------------------------------------------------ */

export async function getCashForecast(
  scenario: ForecastScenario = "likely",
  signal?: AbortSignal
): Promise<CashForecast> {
  await wait(GOLDEN_CACHE_LATENCY_MS, signal);
  return snapshot(cash_forecast[scenario]);
}

export async function getProposals(signal?: AbortSignal): Promise<Proposal[]> {
  await wait(GOLDEN_CACHE_LATENCY_MS, signal);
  return snapshot(proposals);
}

export async function getBuyersRisk(signal?: AbortSignal): Promise<BuyerRisk[]> {
  await wait(GOLDEN_CACHE_LATENCY_MS, signal);
  return snapshot(buyers_risk);
}

export async function getNegotiationDraft(signal?: AbortSignal): Promise<NegotiationDraft> {
  await wait(GOLDEN_CACHE_LATENCY_MS, signal);
  return snapshot(negotiation_draft);
}

export async function getAgentRun(signal?: AbortSignal): Promise<AgentRunEvent[]> {
  await wait(GOLDEN_CACHE_LATENCY_MS, signal);
  return snapshot(agents_run);
}

export type AiHealthStatus = {
  provider: string;
  model: string;
  latency: number;
  status: "ok" | "degraded" | "down";
  cached: boolean;
};

/**
 * Deterministic health check for the AI status pill. The real endpoint is
 * still served at /api/v1/ai/health, but the demo never waits on it.
 */
export async function getAiHealth(signal?: AbortSignal): Promise<AiHealthStatus> {
  await wait(300, signal);
  return {
    provider: "Golden Cache",
    model: "DeepSeek V4.1 Flash",
    latency: 42,
    status: "ok",
    cached: true,
  };
}

/* ------------------------------------------------------------------ */
/* Agent streaming                                                     */
/* ------------------------------------------------------------------ */

export type RunAgentOptions = {
  signal?: AbortSignal;
  /** Delay between events. Defaults to 1s to showcase the timeline animation. */
  stepMs?: number;
  onEvent?: (event: AgentRunEvent, index: number) => void;
};

/**
 * Replays the recorded agent run one event at a time. This mirrors the SSE
 * contract (thought → tool_call → tool_result → proposal_created) while
 * remaining fully offline.
 */
export async function runAgent({
  signal,
  stepMs = AGENT_STEP_MS,
  onEvent,
}: RunAgentOptions = {}): Promise<AgentRunEvent[]> {
  const events: AgentRunEvent[] = [];

  for (let index = 0; index < agents_run.length; index += 1) {
    if (index > 0 || stepMs > 0) {
      await wait(stepMs, signal);
    }
    const event = snapshot(agents_run[index]);
    events.push(event);
    onEvent?.(event, index);
  }

  return events;
}
