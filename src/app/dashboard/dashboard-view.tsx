"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Bot, Check, Minus, X } from "lucide-react";
import { getCashForecast } from "@/lib/api";
import {
  ACTIVITY,
  AGENTS,
  PROPOSALS,
  type CashForecast,
  type ForecastScenario,
  type ProposalSummary,
} from "@/lib/dashboard-data";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CashForecastChart } from "@/components/dashboard/cash-forecast-chart";
import { CountUp } from "@/components/motion/CountUp";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, layoutSpring, eventIn } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { HudPill } from "@/components/hud/HudPill";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { Page } from "@/components/hud/Page";
import { HudButton } from "@/components/hud/HudButton";
import { SectionTag } from "@/components/hud/SectionTag";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { useForecastImpact } from "@/lib/biz/forecast-hook";

const SCENARIOS: { value: ForecastScenario; label: string }[] = [
  { value: "likely", label: "Likely" },
  { value: "worst", label: "Worst" },
  { value: "whatif", label: "What-if" },
];

const RISK_LABEL = { low: "LOW", medium: "MED", high: "HIGH" } as const;



export default function DashboardView() {
  const { safe } = useMotionSafe();
  const [scenario, setScenario] = useState<ForecastScenario>("likely");
  const [confidence, setConfidence] = useState(100);
  const [queue, setQueue] = useState<ProposalSummary[]>(() =>
    PROPOSALS.filter((proposal) => proposal.status === "pending")
  );
  const [decisions, setDecisions] = useState<Record<string, "approved" | "rejected">>({});

  const bizForecast = useForecastImpact(scenario);

  const { data: baseForecast, isLoading } = useQuery<CashForecast>({
    queryKey: ["cash-forecast", scenario],
    queryFn: ({ signal }) => getCashForecast(scenario, signal),
    placeholderData: keepPreviousData,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

  if (isLoading || !baseForecast) return <DashboardSkeleton />;

  const weeks = bizForecast.weeks;
  const currentBalance = weeks[0]?.closing_balance_paise ?? 0;
  const totalInflow = weeks.reduce((sum, week) => sum + week.inflow_paise, 0);
  const totalOutflow = weeks.reduce((sum, week) => sum + week.outflow_paise, 0);
  const negativeWeek = bizForecast.cashOutWeekAfter ?? bizForecast.cashOutWeekBefore ?? null;
  const approved = Object.values(decisions).filter((value) => value === "approved").length;
  const rejected = Object.values(decisions).filter((value) => value === "rejected").length;

  function decide(id: string, decision: "approved" | "rejected") {
    setDecisions((previous) => ({ ...previous, [id]: decision }));
    setQueue((previous) => previous.filter((proposal) => proposal.id !== id));
  }

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div variants={safe(bentoCard)} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionTag>Live workspace</SectionTag>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
              Good morning, Aarav.
            </h1>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              Your agents kept cash moving overnight. Three decisions are waiting.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <MonoLabel>Synced 2m ago</MonoLabel>
            <HudButton href="/dashboard/agent">Run agent</HudButton>
          </div>
        </m.div>

        {/* KPI strip */}
        <m.article variants={safe(bentoCard)} className="card-surface">
          <div className="grid grid-cols-2 gap-y-6 md:grid-cols-4 md:divide-x md:divide-white/10">
            <div className="md:pr-6">
              <MonoLabel>Cash on hand · week 1</MonoLabel>
              <p className="mt-3 font-sans text-4xl font-medium tracking-tight [font-variant-numeric:tabular-nums_slashed-zero]">
                <CountUp value={currentBalance} format={formatPaise} duration={0.8} />
              </p>
              <p className="mt-2 flex items-center gap-1.5 font-mono text-xs tabular-nums text-gain">
                <ArrowUpRight className="size-3" aria-hidden="true" />
                +8.2% vs last week
              </p>
            </div>

            <div className="md:px-6">
              <MonoLabel>13-week inflow</MonoLabel>
              <p className="mt-3 font-sans text-2xl font-medium tracking-tight [font-variant-numeric:tabular-nums]">
                <CountUp value={totalInflow} format={formatPaise} duration={0.8} />
              </p>
              <p className="mt-2 flex items-center gap-1.5 font-mono text-xs tabular-nums text-gain">
                <ArrowDownLeft className="size-3" aria-hidden="true" />
                +12.4% collected
              </p>
            </div>

            <div className="md:px-6">
              <MonoLabel>13-week outflow</MonoLabel>
              <p className="mt-3 font-sans text-2xl font-medium tracking-tight [font-variant-numeric:tabular-nums]">
                <CountUp value={totalOutflow} format={formatPaise} duration={0.8} />
              </p>
              <p className="mt-2 flex items-center gap-1.5 font-mono text-xs tabular-nums text-loss">
                <ArrowUpRight className="size-3" aria-hidden="true" />
                −3.2% committed
              </p>
            </div>

            <div className="md:pl-6">
              <MonoLabel>Cash-out week</MonoLabel>
              <p className="mt-3 font-sans text-2xl font-medium tracking-tight [font-variant-numeric:tabular-nums]">
                {negativeWeek ? `W${negativeWeek}` : "None"}
              </p>
              <p className="mt-2 font-mono text-xs tabular-nums text-white/75">
                {negativeWeek ? "Negative balance expected" : "Horizon stays positive"}
              </p>
              <HudPill className="ml-2">CASH-OUT WEEK {negativeWeek}</HudPill>
            </div>
          </div>
        </m.article>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Forecast */}
          <m.article variants={safe(bentoCard)} className="card-surface lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <MonoLabel>Cash forecast</MonoLabel>
                <h2 className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                  13 weeks of closing balance
                </h2>
                <p className="mt-1 font-sans text-sm text-white/75">
                  {scenario === "whatif"
                    ? `What-if at ${confidence}% collections`
                    : `${scenario} scenario · BizProvider`}
                </p>
              </div>

              <div className="flex gap-1 rounded-[3px] border border-white/10 p-0.5" role="group" aria-label="Forecast scenario">
                {SCENARIOS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setScenario(option.value)}
                    aria-pressed={scenario === option.value}
                    className={cn(
                      "rounded-[2px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
                      scenario === option.value
                        ? "bg-white/15 text-white"
                        : "text-white/60 hover:text-white"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <CashForecastChart
              weeks={weeks}
              cashOutWeekBefore={bizForecast.cashOutWeekBefore}
              cashOutWeekAfter={bizForecast.cashOutWeekAfter}
            />

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 sm:grid-cols-3">
              <div>
                <MonoLabel>Lowest balance</MonoLabel>
                <p className="mt-2 font-mono text-[13px] tabular-nums text-white">
                  {formatPaise(weeks.find((w) => w.closing_balance_paise < 0)?.closing_balance_paise ?? bizForecast.weeks[0]?.closing_balance_paise ?? 0)}
                </p>
              </div>
              <div>
                <MonoLabel>First negative</MonoLabel>
                <p className="mt-2 font-mono text-[13px] tabular-nums text-white">
                  {negativeWeek ? `Week ${negativeWeek}` : "None"}
                </p>
              </div>
              <div>
                <MonoLabel>Beyond horizon</MonoLabel>
                <p className="mt-2 font-mono text-[13px] tabular-nums text-white">
                  {formatPaise(bizForecast.weeks[bizForecast.weeks.length - 1]?.closing_balance_paise ?? 0)}
                </p>
              </div>
            </div>

            {scenario === "whatif" ? (
              <div className="mt-5 rounded-[4px] border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between gap-3">
                  <MonoLabel>Assume collections land</MonoLabel>
                  <HudPill>{confidence}%</HudPill>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={confidence}
                  onChange={(event) => setConfidence(Number(event.target.value))}
                  aria-label="Collection confidence percentage"
                  className="mt-4 w-full cursor-pointer accent-sky-light"
                />
                <p className="mt-2 font-mono text-[10px] tabular-nums text-white/60">
                  Cash-out {negativeWeek ? `week ${negativeWeek}` : "avoided"} · lowest{' '}
                  {formatPaise(weeks.find((w) => w.closing_balance_paise < 0)?.closing_balance_paise ?? bizForecast.weeks[0]?.closing_balance_paise ?? 0)}
                </p>
              </div>
            ) : null}
          </m.article>

          {/* Approval queue */}
          <m.article variants={safe(bentoCard)} className="card-surface flex flex-col lg:col-span-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <MonoLabel>Approval queue</MonoLabel>
                <h2 className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                  {queue.length} waiting
                </h2>
              </div>
              <Link
                href="/dashboard/agent"
                aria-label="Open the agent approval inbox"
                className="grid size-8 place-items-center rounded-[3px] border border-white/15 text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <p className="mt-2 font-sans text-sm text-white/75">
              Drafted by agents, held for you. Nothing leaves without a decision.
            </p>

            <div className="mt-4 flex flex-1 flex-col gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {queue.map((proposal) => (
                  <m.div
                    key={proposal.id}
                    layout="position"
                    transition={layoutSpring}
                    variants={safe(eventIn)}
                    initial="hidden"
                    animate="show"
                    exit="exitSlide"
                    className="rounded-[4px] border border-white/10 bg-white/[0.02] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 text-[13px] font-medium leading-snug text-white">
                        {proposal.title}
                      </p>
                      <span
                        className={cn(
                          "shrink-0 rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em]",
                          proposal.risk_level === "high"
                            ? "bg-loss text-ink-950"
                            : proposal.risk_level === "medium"
                              ? "bg-warn text-ink-950"
                              : "bg-gain text-ink-950"
                        )}
                      >
                        {RISK_LABEL[proposal.risk_level]}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 font-sans text-[12px] leading-5 text-white/75">
                      {proposal.summary}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => decide(proposal.id, "approved")}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-white/15 font-mono text-[9px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <Check className="size-3" aria-hidden="true" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decide(proposal.id, "rejected")}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[3px] border border-white/15 font-mono text-[9px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <X className="size-3" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  </m.div>
                ))}
              </AnimatePresence>

              {queue.length === 0 ? (
                <div className="grid flex-1 place-items-center rounded-[4px] border border-dashed border-white/15 px-3 py-8 text-center">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                      Inbox clear
                    </p>
                    <p className="mt-2 font-sans text-[12px] text-white/75">
                      {approved + rejected > 0
                        ? `${approved} approved · ${rejected} rejected this session.`
                        : "No proposals are waiting for a decision."}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <p className="mt-3 border-t border-white/10 pt-3 font-mono text-[10px] tabular-nums text-white/60">
              {approved} approved · {rejected} rejected
            </p>
          </m.article>

          {/* Agents */}
          <m.article variants={safe(bentoCard)} className="card-surface lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <MonoLabel>Operators</MonoLabel>
                <h2 className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                  Your agents
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/15 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/70">
                <span className="size-1.5 rounded-full bg-gain" aria-hidden="true" />3 online
              </span>
            </div>

            <div className="mt-4 divide-y divide-white/10">
              {AGENTS.map((agent) => (
                <Link
                  key={agent.id}
                  href="/dashboard/agent"
                  className="group flex items-center gap-3 py-3 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-[3px] border border-white/15 font-mono text-[10px] text-white/80">
                    {agent.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-white">{agent.name}</p>
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                      {agent.role}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[12px] tabular-nums text-white">{agent.tasksToday}</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                      tasks
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <Bot className="size-3.5 text-white/60" aria-hidden="true" />
              <MonoLabel>Every 15 minutes · human approved</MonoLabel>
            </div>
          </m.article>

          {/* Activity */}
          <m.article variants={safe(bentoCard)} className="card-surface lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <MonoLabel>Recent activity</MonoLabel>
                <h2 className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                  What agents handled
                </h2>
              </div>
              <Link
                href="/runs"
                className="inline-flex items-center gap-1 rounded-[3px] border border-white/15 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                All runs
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            </div>

            <Stagger tight className="mt-3 divide-y divide-white/10">
              {ACTIVITY.map((item) => {
                const row = safe({
                  hidden: { opacity: 0.75, y: 6 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
                });
                const eventRow = safe({ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } } });
                return (
                  <m.div
                    key={item.id}
                    variants={item.id === ACTIVITY[0].id ? row : eventRow}
                    className="flex items-center gap-3 py-3"
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-[3px] border",
                        item.tone === "positive"
                          ? "border-gain/40 text-gain"
                          : item.tone === "warning"
                            ? "border-warn/40 text-warn"
                            : "border-white/15 text-white/60"
                      )}
                    >
                      {item.tone === "positive" ? (
                        <ArrowDownLeft className="size-3.5" aria-hidden="true" />
                      ) : item.tone === "warning" ? (
                        <Minus className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Bot className="size-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-white">{item.title}</p>
                      <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                        {item.meta}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "font-mono text-[12px] tabular-nums",
                          item.tone === "positive"
                            ? "text-gain"
                            : item.tone === "warning"
                              ? "text-warn"
                              : "text-white"
                        )}
                      >
                        {item.amount}
                      </p>
                      <p className="font-mono text-[10px] tabular-nums text-white/55">
                        {item.time}
                      </p>
                    </div>
                  </m.div>
                );
              })}
            </Stagger>
          </m.article>
        </div>

        <m.div variants={safe(bentoCard)} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <MonoLabel>13-week horizon · {weeks.length} weeks · INR paise</MonoLabel>
          <Link
            href="/risk"
            className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/70 underline-offset-4 hover:text-white hover:underline"
          >
            Buyer risk desk
          </Link>
        </m.div>
      </Stagger>
    </Page>
  );
}
