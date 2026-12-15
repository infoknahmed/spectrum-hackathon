"use client";

import { useState } from "react";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowUpRight, CheckCircle2, Clock3, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/hud/Chip";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { TickRail } from "@/components/hud/TickRail";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, layoutSpring, rowEnter } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";

type RunStatus = "completed" | "failed";

const RUNS: {
  id: string;
  title: string;
  agent: string;
  status: RunStatus;
  started: string;
  duration: string;
  proposals: number;
  scenario: string;
}[] = [
  {
    id: "run_8f21",
    title: "Protect cash for the next 13 weeks",
    agent: "Cash Agent",
    status: "completed",
    started: "09:15",
    duration: "2m 14s",
    proposals: 2,
    scenario: "Likely",
  },
  {
    id: "run_8f1e",
    title: "Chase overdue invoices over 10 days",
    agent: "Collections Agent",
    status: "completed",
    started: "08:40",
    duration: "1m 02s",
    proposals: 1,
    scenario: "What-if",
  },
  {
    id: "run_8f0a",
    title: "Check stockouts for the next 14 days",
    agent: "Stock Agent",
    status: "completed",
    started: "Yesterday",
    duration: "3m 48s",
    proposals: 1,
    scenario: "Likely",
  },
  {
    id: "run_8ef2",
    title: "Reconcile supplier quotes",
    agent: "Stock Agent",
    status: "failed",
    started: "Yesterday",
    duration: "0m 31s",
    proposals: 0,
    scenario: "Worst",
  },
];

const STATUS = {
  completed: { label: "Completed", className: "bg-gain text-ink-950", Icon: CheckCircle2 },
  failed: { label: "Failed", className: "bg-loss text-ink-950", Icon: XCircle },
} as const;

const TABS = [
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
  { id: "failed", label: "Failed" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function RunsPage() {
  const { reduce, safe } = useMotionSafe();
  const [tab, setTab] = useState<TabId>("all");

  const visible = RUNS.filter((run) => tab === "all" || run.status === tab);

  return (
    <Stagger className="space-y-4">
      <m.div
        variants={safe(bentoCard)}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <SectionTag>Activity</SectionTag>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
            Agent runs.
          </h1>
          <p className="mt-2 font-sans text-sm leading-6 text-white/75">
            Every thought, tool call and approval in one trail.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Clock3 className="size-3.5 text-white/50" aria-hidden="true" />
          <MonoLabel>Last 30 days</MonoLabel>
        </div>
      </m.div>

      <m.div variants={safe(bentoCard)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex items-center gap-5" role="tablist" aria-label="Run status">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative pb-2 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
                  active ? "text-white" : "text-white/60 hover:text-white"
                )}
              >
                {item.label}
                {active ? (
                  <m.span
                    layoutId="tab-underline-runs"
                    transition={reduce ? { duration: 0 } : layoutSpring}
                    className="absolute inset-x-0 -bottom-px h-px bg-white"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <Chip>{visible.length} runs</Chip>
      </m.div>

      <m.div variants={safe(bentoCard)} className="card-surface p-0!">
        <div
          className="hidden grid-cols-[1.9fr_0.8fr_0.7fr_0.5fr_0.4fr] gap-4 border-b border-hair px-4 py-2.5 md:grid"
          aria-hidden="true"
        >
          {["Run", "Agent", "Status", "Duration", "Actions"].map((label) => (
            <span
              key={label}
              className={cn(
                "font-mono text-[10px] uppercase tracking-[0.2em] text-white/60",
                label === "Actions" && "text-right"
              )}
            >
              {label}
            </span>
          ))}
        </div>

        <Stagger tight className="divide-y divide-white/10">
          {visible.map((run) => {
            const status = STATUS[run.status];
            return (
              <m.div
                key={run.id}
                variants={safe(rowEnter)}
                className="group grid gap-3 px-4 py-3 md:grid-cols-[1.9fr_0.8fr_0.7fr_0.5fr_0.4fr] md:items-center md:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Spine + status pips */}
                  <div className="relative flex h-9 w-3 shrink-0 items-center justify-center">
                    <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-hair" />
                    <TickRail
                      orientation="vertical"
                      count={3}
                      majorEvery={3}
                      tickGap={4}
                      className="relative"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-white">{run.title}</p>
                    <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                      {run.id} · {run.started} · {run.scenario} · {run.proposals} proposals
                    </p>
                  </div>
                </div>

                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/75">
                  {run.agent}
                </span>

                <span
                  className={cn(
                    "inline-flex w-fit items-center gap-1.5 rounded-[3px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em]",
                    status.className
                  )}
                >
                  <status.Icon className="size-2.5" aria-hidden="true" />
                  {status.label}
                </span>

                <span className="font-mono text-[11px] tabular-nums text-white/75">
                  {run.duration}
                </span>

                <div className="md:text-right">
                  <Link
                    href="/dashboard/agent"
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60 opacity-0 translate-y-1 transition-[opacity,transform] duration-[120ms] group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:translate-y-0 hover:text-white"
                  >
                    Open
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              </m.div>
            );
          })}
        </Stagger>
      </m.div>

      <m.div variants={safe(bentoCard)} className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-gain" aria-hidden="true" />
        <MonoLabel>Runs stream live to the agent console while they execute</MonoLabel>
      </m.div>
    </Stagger>
  );
}
