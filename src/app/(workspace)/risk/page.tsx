"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { getBuyersRisk } from "@/lib/api";
import type { BuyerRisk, RiskTrend } from "@/lib/golden-cache";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/motion/CountUp";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, layoutSpring } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";

type Band = "low" | "med" | "high";
type SortKey = "risk" | "outstanding" | "overdue";
type Filter = "all" | Band;

const BAND_LABEL: Record<Band, string> = { low: "LOW", med: "MED", high: "HIGH" };

const BAND_CLASS: Record<Band, string> = {
  low: "bg-gain text-ink-950",
  med: "bg-warn text-ink-950",
  high: "bg-loss text-ink-950",
};

function bandOf(score: number): Band {
  if (score < 30) return "low";
  if (score <= 70) return "med";
  return "high";
}

const COLS =
  "grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,0.7fr)] items-center gap-3 px-4";

const formatScore = (value: number) => String(value);

function TrendCell({ trend }: { trend: RiskTrend }) {
  const config = {
    improving: { Icon: TrendingUp, className: "text-gain", label: "Improving" },
    stable: { Icon: Minus, className: "text-white/60", label: "Stable" },
    worsening: { Icon: TrendingDown, className: "text-loss", label: "Worsening" },
  }[trend];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em]",
        config.className
      )}
    >
      <config.Icon className="size-3" aria-hidden="true" />
      {config.label}
    </span>
  );
}

function RiskSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-16 rounded-xl border border-white/10 bg-white/[0.03]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-24 rounded-xl border border-white/10 bg-white/[0.03]" />
        ))}
      </div>
      <div className="h-[30rem] rounded-xl border border-white/10 bg-white/[0.03]" />
    </div>
  );
}

export default function RiskPage() {
  const { safe } = useMotionSafe();
  const [sortKey, setSortKey] = useState<SortKey>("risk");
  const [filter, setFilter] = useState<Filter>("all");
  const [hovered, setHovered] = useState<string | null>(null);

  const { data: buyers, isLoading } = useQuery<BuyerRisk[]>({
    queryKey: ["buyers-risk"],
    queryFn: ({ signal }) => getBuyersRisk(signal),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

  const rows = useMemo(() => {
    if (!buyers) return [];
    const filtered =
      filter === "all" ? buyers : buyers.filter((buyer) => bandOf(buyer.risk_score) === filter);

    return [...filtered].sort((a, b) => {
      if (sortKey === "risk") return b.risk_score - a.risk_score;
      if (sortKey === "overdue") return b.overdue_paise - a.overdue_paise;
      return b.outstanding_paise - a.outstanding_paise;
    });
  }, [buyers, filter, sortKey]);

  if (isLoading || !buyers) return <RiskSkeleton />;

  const totalOutstanding = buyers.reduce((sum, buyer) => sum + buyer.outstanding_paise, 0);
  const highRisk = buyers.filter((buyer) => buyer.risk_score > 70);
  const atRiskValue = highRisk.reduce((sum, buyer) => sum + buyer.outstanding_paise, 0);
  const averageScore = Math.round(
    buyers.reduce((sum, buyer) => sum + buyer.risk_score, 0) / buyers.length
  );

  // Money rows never move or dim below 0.75: the mount step is opacity-only.
  const mountRow = safe({
    hidden: { opacity: 0.75 },
    show: { opacity: 1, transition: { duration: 0.25 } },
  });
  return (
    <Stagger className="space-y-4">
      <m.div
        variants={safe(bentoCard)}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <SectionTag>Credit intelligence</SectionTag>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
            Buyer risk desk.
          </h1>
          <p className="mt-2 max-w-xl font-sans text-sm leading-6 text-white/75">
            Every buyer scored 0–100 from payment history, exposure and credit utilisation.
          </p>
        </div>
        <HudPill>{buyers.length} buyers scored · golden cache</HudPill>
      </m.div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <m.article variants={safe(bentoCard)} className="card-surface">
          <MonoLabel>Receivables at risk</MonoLabel>
          <CountUp
            value={atRiskValue}
            format={formatPaise}
            className="mt-3 block font-sans text-2xl font-medium tracking-tight"
          />
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            {highRisk.length} buyers above the 70 line
          </p>
        </m.article>

        <m.article variants={safe(bentoCard)} className="card-surface">
          <MonoLabel>Average risk score</MonoLabel>
          <CountUp
            value={averageScore}
            format={formatScore}
            suffix="/100"
            className="mt-3 block font-sans text-2xl font-medium tracking-tight"
          />
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            Weighted across {buyers.length} active buyers
          </p>
        </m.article>

        <m.article variants={safe(bentoCard)} className="card-surface">
          <MonoLabel>Total outstanding</MonoLabel>
          <CountUp
            value={totalOutstanding}
            format={formatPaise}
            className="mt-3 block font-sans text-2xl font-medium tracking-tight"
          />
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            Across all open invoices
          </p>
        </m.article>
      </div>

      <m.article variants={safe(bentoCard)} className="card-surface p-0!">
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
          <div>
            <MonoLabel>Buyer credit scores</MonoLabel>
            <p className="mt-2 font-sans text-sm text-white/75">
              Green below 30 · amber 30–70 · red above 70
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex gap-1 rounded-[3px] border border-white/10 p-0.5"
              role="group"
              aria-label="Filter by risk band"
            >
              {(["all", "low", "med", "high"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  aria-pressed={filter === option}
                  className={cn(
                    "rounded-[2px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors",
                    filter === option ? "bg-white/15 text-white" : "text-white/60 hover:text-white"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
                Sort
              </span>
              <select
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value as SortKey)}
                className="h-7 rounded-[3px] border border-white/15 bg-ink-950 px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                aria-label="Sort buyers"
              >
                <option value="risk">Risk</option>
                <option value="outstanding">Outstanding</option>
                <option value="overdue">Overdue</option>
              </select>
            </label>
          </div>
        </div>

        <div
          role="table"
          aria-label="Buyer credit scores"
          className="max-h-[34rem] overflow-y-auto border-t border-hair"
        >
          <div role="rowgroup" className="sticky top-0 z-10 bg-ink-950/95 backdrop-blur-sm">
            <div
              role="row"
              className={cn(COLS, "h-9 border-b border-hair")}
            >
              {[
                { key: "buyer", label: "Buyer", align: "text-left" },
                { key: "outstanding", label: "Outstanding", align: "text-right" },
                { key: "overdue", label: "Overdue", align: "text-right" },
                { key: "risk", label: "Risk", align: "text-center" },
                { key: "band", label: "Band", align: "text-left" },
                { key: "trend", label: "Trend", align: "text-right" },
              ].map((column) => (
                <span
                  key={column.key}
                  role="columnheader"
                  className={cn(
                    "font-mono text-[10px] uppercase tracking-[0.2em] text-white/60",
                    column.align
                  )}
                >
                  {column.label}
                </span>
              ))}
            </div>
          </div>

          <Stagger tight className="relative" role="rowgroup">
            {rows.map((buyer, index) => {
              const band = bandOf(buyer.risk_score);
              const utilisation = Math.round(
                (buyer.outstanding_paise / buyer.credit_limit_paise) * 100
              );

              return (
                <m.div
                  key={buyer.id}
                  role="row"
                  layout="position"
                  transition={layoutSpring}
                  variants={index < 12 ? mountRow : undefined}
                  onPointerEnter={() => setHovered(buyer.id)}
                  onPointerLeave={() => setHovered(null)}
                  className={cn(COLS, "relative h-11 border-b border-white/[0.06]", index % 2 === 0 ? "hover:bg-white/5" : undefined)}
                >
                  <AnimatePresence>
                    {hovered === buyer.id ? (
                      <m.div
                        layoutId="risk-row-hover"
                        transition={layoutSpring}
                        className="pointer-events-none absolute inset-0 bg-white/[0.05]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </AnimatePresence>

                  <div role="cell" className="relative flex min-w-0 items-center gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-[2px] border border-white/15 font-mono text-[9px] text-white/75">
                      {buyer.name
                        .split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] text-white">{buyer.name}</p>
                      <p className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-white/55">
                        {buyer.segment} · {buyer.city} · {utilisation}% of limit
                      </p>
                    </div>
                  </div>

                  <div role="cell" className="relative text-right font-mono text-[13px] tabular-nums text-white">
                    {formatPaise(buyer.outstanding_paise)}
                  </div>

                  <div role="cell" className="relative text-right">
                    {buyer.overdue_paise > 0 ? (
                      <>
                        <p className="font-mono text-[13px] tabular-nums text-white">
                          {formatPaise(buyer.overdue_paise)}
                        </p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-loss">
                          {buyer.days_overdue}d late
                        </p>
                      </>
                    ) : (
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-gain">
                        Current
                      </span>
                    )}
                  </div>

                  <div role="cell" className="relative text-center">
                    <span className="font-mono text-[13px] tabular-nums text-white">
                      {buyer.risk_score}
                    </span>
                  </div>

                  <div role="cell" className="relative">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em]",
                        BAND_CLASS[band]
                      )}
                    >
                      {BAND_LABEL[band]}
                    </span>
                  </div>

                  <div role="cell" className="relative text-right">
                    <TrendCell trend={buyer.trend} />
                  </div>
                </m.div>
              );
            })}
          </Stagger>

          {rows.length === 0 ? (
            <p className="px-4 py-10 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
              No buyers in this band
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 border-t border-hair px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            {rows.length} of {buyers.length} buyers shown
          </p>
          <Link
            href="/dashboard/agent"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 transition-colors hover:text-white"
          >
            Ask the collections agent to act
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </m.article>
    </Stagger>
  );
}
