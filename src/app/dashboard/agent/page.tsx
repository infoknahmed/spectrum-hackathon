"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { Bot, Clock, MessageCircle, RefreshCw } from "lucide-react";

type Agent = {
  id: string;
  name: string;
  status: string;
  role: string;
};

type TimelineEvent = {
  id: number;
  type: string;
  text: string;
  timestamp: string;
};

type Proposal = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  riskLevel: "high" | "medium" | "low";
  status: string;
};

export default function AgentConsolePage() {
  const agents: Agent[] = [
    { id: "cash", name: "Cash Agent", status: "active", role: "Cashflow forecasting" },
    { id: "stock", name: "Stock Agent", status: "active", role: "Inventory monitoring" },
    { id: "collections", name: "Collections Agent", status: "active", role: "Overdue reminders" },
  ];

  const timelineEvents: TimelineEvent[] = [
    {
      id: 1,
      type: "thought",
      text: "Start with the 13-week cash forecast under the likely scenario to see when cash runs out.",
      timestamp: "09:15:01",
    },
    {
      id: 2,
      type: "tool_call",
      text: "forecast_cash",
      timestamp: "09:15:02",
    },
    {
      id: 3,
      type: "tool_result",
      text: "Closing balance week 1: 6,500,000 paise",
      timestamp: "09:15:02",
    },
    {
      id: 4,
      type: "thought",
      text: "Cash goes negative in week 5. Collecting overdue invoices is the fastest lever.",
      timestamp: "09:15:03",
    },
    {
      id: 5,
      type: "tool_call",
      text: "rank_overdue",
      timestamp: "09:15:04",
    },
    {
      id: 6,
      type: "tool_result",
      text: "Top 3 overdue: Gupta Traders (1.3M), Sharma Hardware (1.8M), Verma Electricals (1.4M)",
      timestamp: "09:15:04",
    },
    {
      id: 7,
      type: "thought",
      text: "Four products are at risk. Compare supplier quotes so reorders land before the projected stockout.",
      timestamp: "09:15:08",
    },
    {
      id: 8,
      type: "tool_call",
      text: "quote_suppliers",
      timestamp: "09:15:09",
    },
    {
      id: 9,
      type: "tool_result",
      text: "Quotes received for PVC, Copper Wire, MCB, LED",
      timestamp: "09:15:10",
    },
    {
      id: 10,
      type: "proposal_created",
      text: "Proposal: Collect 1300000 paise from Gupta Traders",
      timestamp: "09:15:11",
    },
    {
      id: 11,
      type: "proposal_created",
      text: "Proposal: Reorder Copper Wire 1.5sqmm",
      timestamp: "09:15:12",
    },
    {
      id: 12,
      type: "run_completed",
      text: "Cash turns negative in week 5. Two actions prepared.",
      timestamp: "09:15:13",
    },
  ];

  const proposals: Proposal[] = [
    {
      id: "prop_demo_0001",
      kind: "purchase_order",
      title: "Reorder Copper Wire 1.5sqmm",
      summary: "112 units from Bharat Electricals for 3920000 paise, arriving in 4 days, before the 2026-12-14 stockout.",
      riskLevel: "high",
      status: "pending",
    },
    {
      id: "prop_demo_0002",
      kind: "collection_reminder",
      title: "Collect 1300000 paise from Gupta Traders",
      summary: "Invoice 103 is 15 days overdue; a polite reminder protects week-5 cash.",
      riskLevel: "medium",
      status: "pending",
    },
  ];

  function handleApprove(proposalId: string) {
    console.log(`Approved proposal: ${proposalId}`);
  }

  function handleReject(proposalId: string) {
    console.log(`Rejected proposal: ${proposalId}`);
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[16rem_minmax(0,1fr)_20rem] xl:items-start">
      {/* Left Panel: Agent Roster */}
      <div className="bento-card flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-white">Agent Roster</h2>
        <div className="space-y-3">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:bg-white/[0.04]"
            >
              <Bot className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="font-medium text-foreground">{agent.name}</p>
                <p className="text-sm text-muted-foreground">{agent.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Middle Panel: Reasoning Timeline */}
      <div className="bento-card flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-white">Reasoning Timeline</h2>
        <div className="relative flex-1 space-y-2 overflow-y-auto">
          {/* Glowing vertical timeline axis */}
          <motion.div
            className="absolute inset-y-0 left-[27px] w-px origin-top bg-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.6)]"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
          {timelineEvents.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.08 }}
              className="relative flex items-start gap-3"
            >
              <div className="z-10 mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              <div
                className={cn(
                  "min-w-0 flex-1 rounded-xl border-b border-border/20 p-3 transition-colors last:border-0 hover:bg-card/50",
                  event.type === "thought" && "border-l-2 border-emerald-400",
                  event.type === "tool_call" && "border-l-2 border-sky-400",
                  event.type === "tool_result" && "border-l-2 border-teal-400",
                  event.type === "proposal_created" && "border-l-2 border-amber-400",
                  event.type === "run_completed" && "border-l-2 border-violet-400"
                )}
              >
                <div className="mb-1 flex items-center gap-2">
                  {event.type === "thought" && <Clock className="h-4 w-4 text-muted-foreground" />}
                  {event.type === "tool_call" && <Bot className="h-4 w-4 text-muted-foreground" />}
                  {event.type === "tool_result" && <MessageCircle className="h-4 w-4 text-muted-foreground" />}
                  {event.type === "proposal_created" && <Bot className="h-4 w-4 text-muted-foreground" />}
                  {event.type === "run_completed" && <RefreshCw className="h-4 w-4 text-muted-foreground" />}
                  <span className="font-mono text-xs text-muted-foreground">{event.type}</span>
                </div>
                <p className="text-sm leading-relaxed text-foreground/90">{event.text}</p>
                <p className="text-xs text-muted-foreground">{event.timestamp}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right Panel: Approval Inbox */}
      <div className="bento-card flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-white">Approval Inbox</h2>
        <div className="flex-1 space-y-3 overflow-y-auto">
          {proposals.map((proposal) => (
            <div
              key={proposal.id}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 transition-all hover:border-emerald-400/40"
            >
              <div className="mb-2 flex items-start justify-between">
                <h3 className="font-medium text-foreground">{proposal.title}</h3>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
                    proposal.riskLevel === "high"
                      ? "bg-red-400/15 text-red-400"
                      : proposal.riskLevel === "medium"
                        ? "bg-amber-400/15 text-amber-300"
                        : "bg-emerald-400/15 text-emerald-400"
                  )}
                >
                  {proposal.riskLevel}
                </span>
              </div>
              <p className="text-sm text-muted-foreground/80">{proposal.summary}</p>
              <div className="mt-3 flex gap-2">
                <button
                  className="flex-1 rounded-full bg-emerald-400 px-3 py-2 text-[12px] font-semibold text-zinc-950 transition-colors hover:bg-emerald-300"
                  onClick={() => handleApprove(proposal.id)}
                >
                  Approve
                </button>
                <button
                  className="flex-1 rounded-full bg-red-400/10 px-3 py-2 text-[12px] font-semibold text-red-400 transition-colors hover:bg-red-400/20"
                  onClick={() => handleReject(proposal.id)}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
