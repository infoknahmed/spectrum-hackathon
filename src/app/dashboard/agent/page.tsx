"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { m } from "motion/react";
import {
  Bot,
  Check,
  FileCheck2,
  MessageCircle,
  Play,
  Sparkles,
  Square,
  Wrench,
  X,
} from "lucide-react";
import { getAgentRun, getProposals, runAgent } from "@/lib/api";
import { AGENTS } from "@/lib/dashboard-data";
import type { AgentRunEvent, AgentRunEventType, Proposal } from "@/lib/golden-cache";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { HudPill } from "@/components/hud/HudPill";
import { MonoLabel} from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { Ruler } from "@/components/hud/Ruler";
import { NegotiationDialog } from "@/components/dashboard/negotiation-dialog";
import { ProposalNegotiationDialog } from "@/components/dashboard/proposal-dialog";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, rowEnter } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";

const EVENT_ICON: Record<AgentRunEventType, typeof Play> = {
  run_started: Play,
  thought: Sparkles,
  tool_call: Wrench,
  tool_result: MessageCircle,
  proposal_created: FileCheck2,
  run_completed: Check,
};

const RISK_LABEL = { low: "LOW", medium: "MED", high: "HIGH" } as const;

function ConsoleSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-16 rounded-xl border border-white/10 bg-white/[0.03]" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[15rem_minmax(0,1fr)_19rem]">
        <div className="h-72 rounded-xl border border-white/10 bg-white/[0.03]" />
        <div className="h-[28rem] rounded-xl border border-white/10 bg-white/[0.03]" />
        <div className="h-72 rounded-xl border border-white/10 bg-white/[0.03]" />
      </div>
    </div>
  );
}

export default function AgentConsolePage() {
  const { safe } = useMotionSafe();
  const [liveEvents, setLiveEvents] = useState<AgentRunEvent[] | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, "approved" | "rejected">>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const { data: recordedEvents, isLoading: eventsLoading } = useQuery<AgentRunEvent[]>({
    queryKey: ["agent-run"],
    queryFn: ({ signal }) => getAgentRun(signal),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

  const { data: proposals, isLoading: proposalsLoading } = useQuery<Proposal[]>({
    queryKey: ["proposals"],
    queryFn: ({ signal }) => getProposals(signal),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

  const events = liveEvents ?? recordedEvents ?? [];
  const eventCount = events.length;

  useEffect(() => {
    const container = timelineRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [eventCount]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function startRun() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLiveEvents([]);
    setIsRunning(true);

    try {
      await runAgent({
        signal: controller.signal,
        onEvent: (event) => {
          setLiveEvents((previous) => [...(previous ?? []), event]);
        },
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        // Stream aborted or unavailable; the recorded run stays on screen.
        setIsRunning(false);
      }
    } finally {
      if (!controller.signal.aborted) setIsRunning(false);
    }
  }

  function stopRun() {
    abortRef.current?.abort();
    setIsRunning(false);
  }

  function decide(proposalId: string, decision: "approved" | "rejected") {
    setDecisions((previous) => ({ ...previous, [proposalId]: decision }));
  }

  if (eventsLoading || proposalsLoading || !proposals) {
    return <ConsoleSkeleton />;
  }

  const pending = proposals.filter((proposal) => !decisions[proposal.id]).length;
  const activeProposal = proposals.find((proposal) => proposal.id === activeId) ?? null;
  const activeDecision = activeProposal ? decisions[activeProposal.id] : undefined;

  function openProposal(id: string) {
    setActiveId(id);
    setModalOpen(true);
  }

  return (
    <Stagger className="space-y-4">
      <m.div
        variants={safe(bentoCard)}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <SectionTag>Agent console</SectionTag>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
            Watch OpsPilot think.
          </h1>
          <p className="mt-2 font-sans text-sm leading-6 text-white/75">
            A recorded run, streamed one step at a time from the golden cache.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <NegotiationDialog />
          <button
            type="button"
            onClick={isRunning ? stopRun : startRun}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-[4px] px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
              isRunning
                ? "border border-loss/40 text-loss hover:bg-loss/10"
                : "bg-black text-white hover:bg-neutral-900"
            )}
          >
            {isRunning ? (
              <Square className="size-3 fill-current" aria-hidden="true" />
            ) : (
              <Play className="size-3 fill-current" aria-hidden="true" />
            )}
            {isRunning ? "Stop run" : "Run agent"}
          </button>
        </div>
      </m.div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[15rem_minmax(0,1fr)_19rem] xl:items-start">
        {/* Roster */}
        <m.article variants={safe(bentoCard)} className="card-surface">
          <div className="flex items-center justify-between">
            <MonoLabel>Agent roster</MonoLabel>
            <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
              <span className="size-1.5 rounded-full bg-gain" aria-hidden="true" />3 online
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {AGENTS.map((agent) => (
              <div
                key={agent.id}
                className="flex items-center gap-2.5 rounded-[4px] border border-white/10 px-2.5 py-2"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-[3px] border border-white/15 font-mono text-[9px] text-white/80">
                  {agent.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] text-white">{agent.name}</p>
                  <p className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-white/60">
                    {agent.role}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            <MonoLabel>Demo mode</MonoLabel>
            <p className="mt-2 font-sans text-[12px] leading-5 text-white/75">
              Every thought, quote and proposal is pre-recorded. The run streams at 1s per step.
            </p>
          </div>
        </m.article>

        {/* Timeline */}
        <m.article variants={safe(bentoCard)} className="card-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <MonoLabel>Reasoning timeline</MonoLabel>
              <h2 className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                run_demo_0001
              </h2>
            </div>
            <HudPill>{isRunning ? "streaming" : "complete"}</HudPill>
          </div>

          <p className="mt-2 font-mono text-[10px] tabular-nums text-white/60">
            {events.length} events · 1s per step
          </p>

          <div
            ref={timelineRef}
            className="relative mt-4 max-h-[34rem] overflow-y-auto pr-1"
          >
            {events.length === 0 ? (
              <div className="grid h-40 place-items-center rounded-[4px] border border-dashed border-white/15 font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                Waiting for the first event
              </div>
            ) : (
              <div className="relative">
                {/* Spine: vertical hairline + tick ruler behind the event dots. */}
                <div className="pointer-events-none absolute inset-y-0 left-3 w-px">
                  <span className="hairline-draw-y absolute inset-0 block w-px origin-top bg-hair" />
                  <div className="absolute inset-y-0 left-0 -translate-x-1/2">
                    <Ruler orientation="vertical" count={Math.max(events.length * 2, 12)} majorEvery={4} tickGap={14} />
                  </div>
                </div>

                <div className="space-y-2 pl-8">
                  {events.map((event, index) => {
                    const Icon = EVENT_ICON[event.type];
                    const isLast = index === events.length - 1;
                    return (
                      <m.div
                        key={`${event.seq}-${index}`}
                        variants={safe(rowEnter)}
                        initial="hidden"
                        animate="show"
                        className="relative rounded-[4px] border border-white/10 bg-white/[0.02] p-3"
                      >
                        <m.span
                          layoutId={isLast ? "agent-active" : undefined}
                          layout
                          className={cn(
                            "absolute -left-[1.65rem] top-4 size-1.5 -translate-x-1/2 rounded-full",
                            isLast ? "ring-1 ring-emerald-400/40" : "bg-white/40"
                          )}
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          <Icon className="size-3 text-white/60" aria-hidden="true" />
                          <span className="rounded-[2px] bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white/75">
                            {event.type.replaceAll("_", " ")}
                          </span>
                          <HudPill className="ml-1 text-[7px] rounded-[2px] bg-emerald-400/40 text-ink-950">{event.type.replaceAll("_", " ").toUpperCase()}</HudPill>
                          <span className="text-[12px] text-white/75">{event.label}</span>
                          <span className="ml-auto font-mono text-[10px] tabular-nums text-white/55">
                            {event.at}
                          </span>
                        </div>

                        <p className="mt-1.5 font-sans text-[13px] leading-6 text-white/80">
                          {event.text}
                          {isLast && isRunning ? (
                            <span
                              aria-hidden="true"
                              className="ml-0.5 inline-block h-3 w-px translate-y-0.5 animate-[caret-blink_1s_steps(1,end)_infinite] bg-white/70"
                            />
                          ) : null}
                        </p>
                      </m.div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
              <Bot className="size-3" aria-hidden="true" />
              OpsPilot orchestrator
            </span>
            <MonoLabel>golden cache</MonoLabel>
          </div>
        </m.article>

        {/* Approval inbox */}
        <m.article variants={safe(bentoCard)} className="card-surface">
          <div className="flex items-center justify-between">
            <MonoLabel>Approval inbox</MonoLabel>
            <HudPill>{pending} pending</HudPill>
          </div>

          <div className="mt-4 space-y-2">
            {proposals.map((proposal) => {
              const decision = decisions[proposal.id];
              return (
                <div
                  key={proposal.id}
                  className={cn(
                    "relative rounded-[4px]",
                    decision === "approved" && "text-gain"
                  )}
                >
                  {/* Shared element: background/border only. */}
                  <m.div
                    layoutId={`negotiation-${proposal.id}`}
                    transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }}
                    className="absolute inset-0 rounded-[4px] border border-white/10 bg-white/[0.02]"
                  />
                  <div className="relative p-3">
                    <button
                      type="button"
                      onClick={() => openProposal(proposal.id)}
                      className="block w-full text-left"
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-[12px] font-medium leading-snug text-white">
                          {proposal.title}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em]",
                            proposal.risk_level === "high"
                              ? "bg-loss text-ink-950"
                              : proposal.risk_level === "medium"
                                ? "bg-warn text-ink-950"
                                : "bg-gain text-ink-950"
                          )}
                        >
                          {RISK_LABEL[proposal.risk_level]}
                        </span>
                      </span>
                      <span className="mt-1 block truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                        {proposal.counterparty}
                      </span>
                      <span className="mt-1 block font-mono text-[13px] tabular-nums text-white">
                        {formatPaise(proposal.amount_paise)}
                      </span>
                    </button>

                    {decision ? (
                      <p
                        className={cn(
                          "mt-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em]",
                          decision === "approved" ? "text-gain" : "text-loss"
                        )}
                      >
                        {decision === "approved" ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <X className="size-3" aria-hidden="true" />
                        )}
                        {decision}
                      </p>
                    ) : (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => decide(proposal.id, "approved")}
                          className="inline-flex h-6 flex-1 items-center justify-center gap-1 rounded-[2px] bg-white/15 font-mono text-[9px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                          <Check className="size-2.5" aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decide(proposal.id, "rejected")}
                          className="inline-flex h-6 flex-1 items-center justify-center gap-1 rounded-[2px] border border-white/15 font-mono text-[9px] uppercase tracking-[0.14em] text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                          <X className="size-2.5" aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </m.article>
      </div>

      <ProposalNegotiationDialog
        proposal={activeProposal}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onApprove={(id) => decide(id, "approved")}
        onReject={(id) => decide(id, "rejected")}
        decision={activeDecision}
      />
    </Stagger>
  );
}
