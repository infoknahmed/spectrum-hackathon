"use client";

import { useState } from "react";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowUpRight, Clock3, PlayCircle, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/hud/Chip";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { PillButton } from "@/components/hud/PillButton";
import { SectionTag } from "@/components/hud/SectionTag";
import { TickRail } from "@/components/hud/TickRail";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, layoutSpring } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";

type WorkflowKind = "scheduled" | "ondemand";

const WORKFLOWS: {
  name: string;
  description: string;
  trigger: string;
  runs: number;
  success: string;
  kind: WorkflowKind;
  steps: number;
}[] = [
  {
    name: "Morning cash brief",
    description: "Refreshes the 13-week forecast and posts a summary before the day starts.",
    trigger: "Weekdays · 8:00 AM",
    runs: 128,
    success: "99.2%",
    kind: "scheduled",
    steps: 5,
  },
  {
    name: "Overdue collections sweep",
    description: "Ranks overdue invoices and drafts a polite reminder for the top accounts.",
    trigger: "Every 6 hours",
    runs: 342,
    success: "97.8%",
    kind: "scheduled",
    steps: 7,
  },
  {
    name: "Stockout guard",
    description: "Checks inventory velocity, requests supplier quotes and prepares reorders.",
    trigger: "Daily · 6:00 PM",
    runs: 64,
    success: "98.6%",
    kind: "scheduled",
    steps: 6,
  },
  {
    name: "Negotiate supplier terms",
    description: "Drafts a term extension for the supplier with the largest week-5 exposure.",
    trigger: "On demand",
    runs: 21,
    success: "100%",
    kind: "ondemand",
    steps: 4,
  },
];

const TABS = [
  { id: "all", label: "All" },
  { id: "scheduled", label: "Scheduled" },
  { id: "ondemand", label: "On demand" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function WorkflowsPage() {
  const { reduce, safe } = useMotionSafe();
  const [tab, setTab] = useState<TabId>("all");

  const visible = WORKFLOWS.filter((workflow) => tab === "all" || workflow.kind === tab);

  return (
    <Stagger className="space-y-4">
      <m.div
        variants={safe(bentoCard)}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <SectionTag>Automations</SectionTag>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
            Workflows.
          </h1>
          <p className="mt-2 font-sans text-sm leading-6 text-white/75">
            Recurring jobs your agents run without supervision, every step logged.
          </p>
        </div>
        <PillButton href="/dashboard/agent">New workflow</PillButton>
      </m.div>

      <m.div variants={safe(bentoCard)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex items-center gap-5" role="tablist" aria-label="Workflow kind">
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
                    layoutId="tab-underline-workflows"
                    transition={reduce ? { duration: 0 } : layoutSpring}
                    className="absolute inset-x-0 -bottom-px h-px bg-white"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <MonoLabel>{visible.length} workflows</MonoLabel>
          <TickRail count={24} majorEvery={4} tickGap={7} className="w-32" />
        </div>
      </m.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((workflow) => (
          <m.article
            key={workflow.name}
            variants={safe(bentoCard)}
            className="card-surface group flex flex-col"
          >
            <div className="flex items-start justify-between gap-3">
              <MonoLabel>{workflow.kind === "scheduled" ? "Scheduled" : "On demand"}</MonoLabel>
              <Chip>Active</Chip>
            </div>

            <h2 className="mt-3 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
              {workflow.name}
            </h2>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              {workflow.description}
            </p>

            <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
              <Clock3 className="size-3 text-white/50" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
                {workflow.trigger}
              </span>
            </div>

            {/* Run history as a tick spine. */}
            <div className="mt-4 flex items-end justify-between gap-4">
              <div className="flex-1">
                <TickRail count={workflow.steps * 4} majorEvery={4} tickGap={5} />
                <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                  last {workflow.steps * 4} runs
                </p>
              </div>
              <div className="flex gap-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    Runs
                  </p>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-white">
                    {workflow.runs}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    Success
                  </p>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-gain">
                    {workflow.success}
                  </p>
                </div>
              </div>
            </div>

            <Link
              href="/runs"
              className="mt-4 inline-flex items-center gap-1.5 self-start font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 opacity-0 translate-y-1 transition-[opacity,transform] duration-[120ms] group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:translate-y-0 hover:text-white"
            >
              View runs
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </m.article>
        ))}
      </div>

      <m.div
        variants={safe(bentoCard)}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2">
          <PlayCircle className="size-3.5 text-white/50" aria-hidden="true" />
          <MonoLabel>Runs kept for 30 days · replayable</MonoLabel>
        </div>
        <Link
          href="/dashboard/agent"
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 transition-colors hover:text-white"
        >
          Design one in plain English
          <Plus className="size-3" aria-hidden="true" />
        </Link>
      </m.div>
    </Stagger>
  );
}
