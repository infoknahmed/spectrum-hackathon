import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock3, PlayCircle, XCircle } from "lucide-react";

const RUNS = [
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
  completed: {
    label: "Completed",
    className: "bg-emerald-400/15 text-emerald-400",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className: "bg-red-400/15 text-red-400",
    icon: XCircle,
  },
};

export default function RunsPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 px-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-400/80">
            Activity
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-[32px]">
            Agent runs
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Every thought, tool call and approval in one trail.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/[0.06] bg-zinc-900/60 px-3.5 py-2.5 text-[11px] text-zinc-400">
          <Clock3 className="size-3.5 text-zinc-500" />
          Last 30 days
        </div>
      </div>

      <div className="bento-card">
        <div className="hidden grid-cols-[1.7fr_0.7fr_0.6fr_0.6fr_0.5fr] gap-4 px-3 pb-3 text-[10px] font-medium uppercase tracking-wider text-zinc-500 md:grid">
          <span>Run</span>
          <span>Agent</span>
          <span>Status</span>
          <span>Duration</span>
          <span className="text-right">Actions</span>
        </div>

        <div className="divide-y divide-white/[0.05]">
          {RUNS.map((run) => {
            const status = STATUS[run.status as keyof typeof STATUS];
            return (
              <div
                key={run.id}
                className="grid gap-3 px-3 py-4 transition-colors hover:bg-white/[0.02] md:grid-cols-[1.7fr_0.7fr_0.6fr_0.6fr_0.5fr] md:items-center md:gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-zinc-400">
                      <PlayCircle className="size-4" />
                    </span>
                    <p className="truncate text-[13px] font-medium text-white">{run.title}</p>
                  </div>
                  <p className="mt-1.5 text-[10px] text-zinc-500">
                    {run.id} · {run.started} · {run.scenario} scenario · {run.proposals} proposals
                  </p>
                </div>
                <span className="text-[12px] text-zinc-400">{run.agent}</span>
                <span
                  className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ${status.className}`}
                >
                  <status.icon className="size-3" />
                  {status.label}
                </span>
                <span className="num text-[12px] text-zinc-400">{run.duration}</span>
                <div className="md:text-right">
                  <Link
                    href="/dashboard/agent"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 transition-colors hover:text-white"
                  >
                    Open
                    <ArrowUpRight className="size-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3 px-1 text-[11px] text-zinc-500">
        <span className="size-1.5 rounded-full bg-emerald-400" />
        Runs stream live to the agent console while they execute.
      </div>
    </div>
  );
}
