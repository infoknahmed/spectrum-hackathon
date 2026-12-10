"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileText,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AGENTS,
  ACTIVITY,
  FORECAST_FALLBACKS,
  OVERDUE_CUSTOMERS,
  PROPOSALS,
  type CashForecast,
  type ForecastScenario,
} from "@/lib/dashboard-data";
import { paiseToLakh, splitNumber } from "@/lib/format";
import { CashForecastChart } from "@/components/dashboard/cash-forecast-chart";

const SCENARIOS: { value: ForecastScenario; label: string }[] = [
  { value: "likely", label: "Likely" },
  { value: "worst", label: "Worst" },
  { value: "whatif", label: "What-if" },
];

function SplitAmount({
  lakh,
  className,
  mutedClassName = "text-white/50",
  suffix = "L",
}: {
  lakh: number;
  className?: string;
  mutedClassName?: string;
  suffix?: string;
}) {
  const { integer, fraction } = splitNumber(lakh);
  return (
    <span className={cn("num", className)}>
      ₹{integer}
      <span className={mutedClassName}>.{fraction}</span>
      {suffix}
    </span>
  );
}

function DeltaPill({
  value,
  positive = true,
  dark = false,
}: {
  value: string;
  positive?: boolean;
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium",
        dark
          ? positive
            ? "bg-emerald-400/15 text-emerald-700"
            : "bg-red-500/10 text-red-700"
          : positive
            ? "bg-emerald-400/15 text-emerald-400"
            : "bg-red-400/10 text-red-400"
      )}
    >
      {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {value}
    </span>
  );
}

function HeroSparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = values.length > 1 ? (index / (values.length - 1)) * 300 : 0;
      const y = 8 + ((max - value) / span) * 74;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 300 90"
      preserveAspectRatio="none"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <polygon points={`0,90 ${points} 300,90`} fill="url(#hero-area)" />
      <polyline
        points={points}
        fill="none"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function DashboardPage() {
  const [scenario, setScenario] = useState<ForecastScenario>("likely");
  const reduceMotion = useReducedMotion();

  const { data: forecast } = useQuery<CashForecast>({
    queryKey: ["cash-forecast", scenario],
    queryFn: async () => {
      const fallback = FORECAST_FALLBACKS[scenario];
      try {
        const response = await fetch(`/api/cash/forecast?scenario=${scenario}`, {
          headers: { accept: "application/json" },
        });
        if (!response.ok) return fallback;
        const payload = (await response.json()) as Partial<CashForecast>;
        if (!Array.isArray(payload.weeks) || payload.weeks.length === 0) return fallback;
        return {
          ...fallback,
          ...payload,
          scenario,
          weeks: payload.weeks,
        } as CashForecast;
      } catch {
        return fallback;
      }
    },
    initialData: FORECAST_FALLBACKS[scenario],
    initialDataUpdatedAt: 0,
    staleTime: 60_000,
    retry: false,
  });

  const weeks = forecast.weeks;
  const currentBalance = weeks[0]?.closing_balance_paise ?? 0;
  const totalInflow = weeks.reduce((sum, week) => sum + week.inflow_paise, 0);
  const totalOutflow = weeks.reduce((sum, week) => sum + week.outflow_paise, 0);
  const pendingApprovals = PROPOSALS.filter((proposal) => proposal.status === "pending").length;
  const totalOverdue = OVERDUE_CUSTOMERS.reduce((sum, customer) => sum + customer.amount, 0);
  const negativeWeek = forecast.first_negative_week;

  const pageVariants: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduceMotion ? 0 : 0.06 } },
  };
  const gridVariants: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduceMotion ? 0 : 0.06, delayChildren: 0.05 } },
  };
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 300, damping: 24 },
    },
  };
  const hover = reduceMotion ? undefined : { y: -2, scale: 1.01 };

  return (
    <motion.div variants={pageVariants} initial="hidden" animate="show">
      {/* Page header */}
      <motion.div
        variants={itemVariants}
        className="mb-5 flex flex-col gap-4 px-1 sm:flex-row sm:items-end sm:justify-between md:mb-6"
      >
        <div>
          <p className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-400/80">
            <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
            Live workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-[32px]">
            Good morning, Aarav
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Your agents kept cash moving while you were away.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-zinc-900/60 px-3.5 py-2.5 text-[11px] text-zinc-400 sm:inline-flex">
            <Clock3 className="size-3.5 text-zinc-500" />
            Synced 2m ago
          </span>
          <Link
            href="/dashboard/agent"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          >
            <Sparkles className="size-4" />
            Run agent
          </Link>
        </div>
      </motion.div>

      <motion.div
        variants={gridVariants}
        className="grid grid-cols-2 gap-3.5 md:grid-cols-12 md:gap-5"
      >
        {/* Orange hero */}
        <motion.article
          variants={itemVariants}
          whileHover={hover}
          className="relative col-span-2 overflow-hidden rounded-3xl bg-gradient-to-br from-orange-400 via-orange-600 to-red-600 p-5 text-white shadow-[0_24px_70px_-30px_rgba(234,88,12,0.55)] md:col-span-8 md:min-h-[318px] md:p-7"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-10 size-72 rounded-full bg-red-900/25 blur-3xl" />

          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/70">
                Cash on hand · week 1
              </p>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <SplitAmount
                  lakh={paiseToLakh(currentBalance)}
                  className="text-[clamp(2.6rem,6vw,4.25rem)] font-semibold leading-[0.95]"
                  mutedClassName="text-white/50"
                />
                <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm">
                  <TrendingUp className="size-3" />
                  8.2% vs last week
                </span>
              </div>
              <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-white/65">
                13-week forecast is live. Collections are tracking ahead of plan, but week 5
                still needs attention.
              </p>
            </div>
            <span className="hidden rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm sm:inline-flex">
              INR
            </span>
          </div>

          <div className="relative mt-7 flex items-end justify-between gap-4">
            <div className="flex items-start gap-5">
              <Link
                href="/dashboard/agent"
                className="group flex flex-col items-center gap-2"
                aria-label="Start a collection run"
              >
                <span className="grid size-14 place-items-center rounded-full bg-black/25 backdrop-blur transition-colors group-hover:bg-black/40">
                  <ArrowDownLeft className="size-5" />
                </span>
                <span className="text-xs font-medium text-white/80">Collect</span>
              </Link>
              <Link
                href="/dashboard/agent"
                className="group flex flex-col items-center gap-2"
                aria-label="Draft supplier payments"
              >
                <span className="grid size-14 place-items-center rounded-full bg-black/25 backdrop-blur transition-colors group-hover:bg-black/40">
                  <Send className="size-5" />
                </span>
                <span className="text-xs font-medium text-white/80">Pay</span>
              </Link>
              <Link
                href="#forecast"
                className="group flex flex-col items-center gap-2"
                aria-label="Jump to the cash forecast"
              >
                <span className="grid size-14 place-items-center rounded-full bg-black/25 backdrop-blur transition-colors group-hover:bg-black/40">
                  <Sparkles className="size-5" />
                </span>
                <span className="text-xs font-medium text-white/80">Forecast</span>
              </Link>
            </div>

            <div className="hidden h-[86px] w-[42%] opacity-70 sm:block">
              <HeroSparkline values={weeks.map((week) => week.closing_balance_paise)} />
            </div>
          </div>
        </motion.article>

        {/* Indigo approvals tile */}
        <motion.article
          variants={itemVariants}
          whileHover={hover}
          className="col-span-2 flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-100 via-indigo-300 to-violet-500 p-5 text-zinc-900 shadow-[0_24px_70px_-34px_rgba(99,102,241,0.65)] md:col-span-4 md:p-6"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-900/55">
                Approval queue
              </p>
              <p className="mt-2 text-[13px] font-medium text-zinc-900/70">Actions prepared by AI</p>
            </div>
            <Link
              href="/dashboard/agent"
              aria-label="Open agent approval inbox"
              className="grid size-10 place-items-center rounded-full bg-black/10 transition-colors hover:bg-black/20"
            >
              <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="num text-6xl font-semibold leading-none tracking-tight">
              {String(pendingApprovals).padStart(2, "0")}
            </span>
            <span className="mb-1.5 text-[11px] font-medium text-zinc-900/60">pending</span>
          </div>

          <div className="mt-5 space-y-2">
            {PROPOSALS.slice(0, 2).map((proposal) => (
              <Link
                key={proposal.id}
                href="/dashboard/agent"
                className="block rounded-2xl bg-white/30 p-3 transition-colors hover:bg-white/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] font-semibold">{proposal.title}</span>
                  <span className="shrink-0 rounded-full bg-zinc-900/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide">
                    {proposal.risk_level}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[11px] text-zinc-900/55">{proposal.summary}</p>
              </Link>
            ))}
          </div>

          <Link
            href="/dashboard/agent"
            className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[12px] font-semibold underline-offset-4 hover:underline"
          >
            Review all proposals
            <ChevronRight className="size-3.5" />
          </Link>
        </motion.article>

        {/* Forecast chart */}
        <motion.article
          id="forecast"
          variants={itemVariants}
          whileHover={hover}
          className="bento-card col-span-2 scroll-mt-28 md:col-span-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-white">Cash forecast</h2>
              <p className="mt-1 text-[11px] text-zinc-500">
                13-week projection · {scenario === "whatif" ? "approved actions applied" : `${scenario} scenario`}
              </p>
            </div>
            <div className="flex rounded-full bg-white/[0.04] p-1">
              {SCENARIOS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setScenario(option.value)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors",
                    scenario === option.value
                      ? "bg-white text-black"
                      : "text-zinc-500 hover:text-white"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <CashForecastChart weeks={weeks} />

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Lowest balance</p>
              <SplitAmount
                lakh={paiseToLakh(forecast.min_balance_paise)}
                className={cn(
                  "mt-1 block text-lg font-semibold",
                  forecast.min_balance_paise < 0 ? "text-red-400" : "text-emerald-400"
                )}
                mutedClassName={forecast.min_balance_paise < 0 ? "text-red-400/50" : "text-emerald-400/50"}
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">First negative</p>
              <p className="mt-1 text-lg font-semibold text-white">
                {negativeWeek ? `Week ${negativeWeek}` : "None"}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Beyond horizon</p>
              <SplitAmount
                lakh={paiseToLakh(forecast.beyond_horizon_inflow_paise)}
                className="mt-1 block text-lg font-semibold text-white"
              />
            </div>
          </div>
        </motion.article>

        {/* Right stack */}
        <div className="col-span-2 flex flex-col gap-3.5 md:col-span-4 md:gap-5">
          {/* Amber overdue tile */}
          <motion.article
            variants={itemVariants}
            whileHover={hover}
            className="flex-1 overflow-hidden rounded-3xl bg-gradient-to-br from-amber-100 via-orange-200 to-amber-400 p-5 text-zinc-900 shadow-[0_24px_70px_-34px_rgba(245,158,11,0.55)] md:p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-900/55">
                  Overdue collections
                </p>
                <p className="mt-2 text-[13px] font-medium text-zinc-900/70">
                  Top 3 customers · 79% of total
                </p>
              </div>
              <span className="grid size-10 place-items-center rounded-full bg-black/10">
                <Wallet className="size-4" />
              </span>
            </div>

            <div className="mt-4">
              <SplitAmount
                lakh={paiseToLakh(totalOverdue)}
                className="text-4xl font-semibold leading-none"
                mutedClassName="text-zinc-900/45"
              />
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/10">
                <div className="h-full w-[79%] rounded-full bg-zinc-900/80" />
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {OVERDUE_CUSTOMERS.map((customer, index) => (
                <Link
                  key={customer.name}
                  href="/dashboard/agent"
                  className="block rounded-xl transition-opacity hover:opacity-70"
                >
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="flex items-center gap-2">
                      <span className="grid size-5 place-items-center rounded-full bg-zinc-900/10 text-[9px] font-semibold">
                        {index + 1}
                      </span>
                      {customer.name}
                    </span>
                    <span className="num">{paiseToLakh(customer.amount).toFixed(1)}L</span>
                  </div>
                  <div className="mt-1.5 ml-7 h-1 overflow-hidden rounded-full bg-black/10">
                    <div
                      className="h-full rounded-full bg-zinc-900/50"
                      style={{ width: `${customer.share * 100}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </motion.article>

          {/* Lime banner */}
          <motion.article
            variants={itemVariants}
            whileHover={hover}
            className="overflow-hidden rounded-3xl bg-gradient-to-r from-lime-200 to-lime-100 p-5 text-zinc-900 shadow-[0_20px_60px_-34px_rgba(163,230,53,0.6)]"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-black text-lime-300">
                <Zap className="size-5 fill-lime-300" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold tracking-tight">
                  {pendingApprovals} approvals need you
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-900/60">
                  Approve before 5 PM to protect week-5 cash.
                </p>
              </div>
              <Link
                href="/dashboard/agent"
                aria-label="Review pending approvals"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-black/10 transition-colors hover:bg-black/20"
              >
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </motion.article>
        </div>

        {/* Metric tiles */}
        <motion.article variants={itemVariants} whileHover={hover} className="bento-card col-span-1 md:col-span-3">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-400">
              <ArrowDownLeft className="size-4" />
            </span>
            <DeltaPill value="12.4%" />
          </div>
          <p className="mt-4 text-[11px] font-medium text-zinc-500">Total inflow</p>
          <SplitAmount
            lakh={paiseToLakh(totalInflow)}
            className="mt-1 block text-[26px] font-semibold text-white"
          />
          <p className="mt-1 text-[10px] text-zinc-500">13-week collections</p>
        </motion.article>

        <motion.article variants={itemVariants} whileHover={hover} className="bento-card col-span-1 md:col-span-3">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-red-400/10 text-red-400">
              <ArrowUpRight className="size-4" />
            </span>
            <DeltaPill value="3.2%" positive={false} />
          </div>
          <p className="mt-4 text-[11px] font-medium text-zinc-500">Total outflow</p>
          <SplitAmount
            lakh={paiseToLakh(totalOutflow)}
            className="mt-1 block text-[26px] font-semibold text-white"
          />
          <p className="mt-1 text-[10px] text-zinc-500">Bills &amp; purchase orders</p>
        </motion.article>

        <motion.article variants={itemVariants} whileHover={hover} className="bento-card col-span-1 md:col-span-3">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-400/10 text-indigo-300">
              <Bot className="size-4" />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] font-medium text-emerald-400">
              All healthy
            </span>
          </div>
          <p className="mt-4 text-[11px] font-medium text-zinc-500">Active agents</p>
          <p className="num mt-1 text-[26px] font-semibold tracking-tight text-white">
            {AGENTS.length}
            <span className="text-white/40">/3</span>
          </p>
          <p className="mt-1 text-[10px] text-zinc-500">Running every 15 minutes</p>
        </motion.article>

        <motion.article variants={itemVariants} whileHover={hover} className="bento-card col-span-1 md:col-span-3">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-lime-400/10 text-lime-300">
              <CheckCircle2 className="size-4" />
            </span>
            <DeltaPill value="15.2%" />
          </div>
          <p className="mt-4 text-[11px] font-medium text-zinc-500">Tasks completed</p>
          <p className="num mt-1 text-[26px] font-semibold tracking-tight text-white">
            1,492<span className="text-white/40">.80</span>
          </p>
          <p className="mt-1 text-[10px] text-zinc-500">Since yesterday</p>
        </motion.article>

        {/* White agents card */}
        <motion.article
          variants={itemVariants}
          whileHover={hover}
          className="col-span-2 overflow-hidden rounded-3xl bg-white p-5 text-zinc-900 shadow-[0_24px_80px_-40px_rgba(255,255,255,0.35)] md:col-span-5 md:p-6"
        >
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight">Your agents</h2>
              <p className="mt-1 text-[11px] text-zinc-500">Always-on operators for this workspace</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-medium text-white">
              <span className="size-1.5 animate-pulse rounded-full bg-lime-300" />
              3 online
            </span>
          </div>

          <div className="mt-4 divide-y divide-zinc-900/[0.06]">
            {AGENTS.map((agent) => (
              <Link
                key={agent.id}
                href="/dashboard/agent"
                className="group flex items-center gap-3 py-3 transition-opacity hover:opacity-70"
              >
                <span className={cn("rounded-full bg-gradient-to-br p-[2px]", agent.gradient)}>
                  <span className="grid size-9 place-items-center rounded-full bg-white text-[10px] font-semibold text-zinc-900">
                    {agent.initials}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{agent.name}</p>
                  <p className="truncate text-[11px] text-zinc-500">{agent.role}</p>
                </div>
                <div className="text-right">
                  <p className="num text-[12px] font-semibold">{agent.tasksToday}</p>
                  <p className="text-[9px] uppercase tracking-wide text-zinc-400">tasks</p>
                </div>
                <ChevronRight className="size-4 text-zinc-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>

          <Link
            href="/dashboard/agent"
            className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold underline-offset-4 hover:underline"
          >
            Open agent console
            <ArrowRight className="size-3.5" />
          </Link>
        </motion.article>

        {/* Activity */}
        <motion.article
          variants={itemVariants}
          whileHover={hover}
          className="bento-card col-span-2 md:col-span-7"
        >
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-white">Recent activity</h2>
              <p className="mt-1 text-[11px] text-zinc-500">What your agents handled today</p>
            </div>
            <Link
              href="/runs"
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-white"
            >
              View all
              <ArrowUpRight className="size-3" />
            </Link>
          </div>

          <div className="mt-3 divide-y divide-white/[0.05]">
            {ACTIVITY.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-3">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl",
                    item.tone === "positive"
                      ? "bg-emerald-400/10 text-emerald-400"
                      : item.tone === "warning"
                        ? "bg-amber-400/10 text-amber-300"
                        : "bg-white/[0.05] text-zinc-400"
                  )}
                >
                  {item.tone === "positive" ? (
                    <ArrowDownLeft className="size-4" />
                  ) : item.tone === "warning" ? (
                    <FileText className="size-4" />
                  ) : (
                    <CircleDollarSign className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-zinc-100">{item.title}</p>
                  <p className="truncate text-[10px] text-zinc-500">{item.meta}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      "num text-[12px] font-semibold",
                      item.tone === "positive"
                        ? "text-emerald-400"
                        : item.tone === "warning"
                          ? "text-amber-300"
                          : "text-zinc-300"
                    )}
                  >
                    {item.amount}
                  </p>
                  <p className="text-[10px] text-zinc-500">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.article>
      </motion.div>
    </motion.div>
  );
}
