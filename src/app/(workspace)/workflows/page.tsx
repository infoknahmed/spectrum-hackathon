import Link from "next/link";
import { ArrowUpRight, Clock3, PlayCircle, Plus, Workflow, Zap } from "lucide-react";

const WORKFLOWS = [
  {
    name: "Morning cash brief",
    description: "Refreshes the 13-week forecast and posts a summary before the day starts.",
    trigger: "Weekdays · 8:00 AM",
    runs: 128,
    success: "99.2%",
    tone: "from-emerald-400/20 to-cyan-400/5",
    icon: "text-emerald-300",
  },
  {
    name: "Overdue collections sweep",
    description: "Ranks overdue invoices and drafts a polite reminder for the top accounts.",
    trigger: "Every 6 hours",
    runs: 342,
    success: "97.8%",
    tone: "from-amber-400/20 to-orange-400/5",
    icon: "text-amber-300",
  },
  {
    name: "Stockout guard",
    description: "Checks inventory velocity, requests supplier quotes and prepares reorders.",
    trigger: "Daily · 6:00 PM",
    runs: 64,
    success: "98.6%",
    tone: "from-indigo-400/20 to-violet-400/5",
    icon: "text-indigo-300",
  },
];

export default function WorkflowsPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 px-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-400/80">
            Automations
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-[32px]">
            Workflows
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Recurring jobs your agents run without supervision.
          </p>
        </div>
        <Link
          href="/dashboard/agent"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black transition-colors hover:bg-zinc-200"
        >
          <Plus className="size-4" />
          New workflow
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
        {WORKFLOWS.map((workflow) => (
          <article key={workflow.name} className="bento-card md:col-span-4">
            <div className="flex items-start justify-between">
              <span
                className={`grid size-11 place-items-center rounded-2xl bg-gradient-to-br ${workflow.tone} ${workflow.icon}`}
              >
                <Workflow className="size-5" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                Active
              </span>
            </div>
            <h2 className="mt-4 text-[15px] font-semibold tracking-tight text-white">
              {workflow.name}
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-500">
              {workflow.description}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5 text-[11px] text-zinc-400">
              <Clock3 className="size-3.5 text-zinc-500" />
              {workflow.trigger}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Runs</p>
                <p className="num mt-1 text-lg font-semibold text-white">{workflow.runs}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">Success</p>
                <p className="num mt-1 text-lg font-semibold text-emerald-400">{workflow.success}</p>
              </div>
            </div>
          </article>
        ))}

        <article className="col-span-1 flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-r from-lime-200 to-lime-100 p-6 text-zinc-900 md:col-span-12">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 place-items-center rounded-full bg-black text-lime-300">
              <Zap className="size-5 fill-lime-300" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-semibold tracking-tight">
                Design the next one in plain English
              </h2>
              <p className="mt-1 text-[12px] text-zinc-900/60">
                Tell an agent what to watch and it will assemble the workflow, triggers and approvals.
              </p>
            </div>
            <Link
              href="/dashboard/agent"
              className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[12px] font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              Open agent console
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </article>

        <div className="col-span-1 flex items-center gap-3 px-1 text-[11px] text-zinc-500 md:col-span-12">
          <PlayCircle className="size-3.5" />
          Runs are logged for 30 days and can be replayed from the Runs page.
        </div>
      </div>
    </div>
  );
}
