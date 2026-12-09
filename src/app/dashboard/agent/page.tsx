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
    <div className="grid h-full min-h-0 grid-cols-[16rem_minmax(0,1fr)_20rem] gap-4 p-4">
      {/* Left Panel: Agent Roster */}
      <div className="flex min-h-0 flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-md">
        <h2 className="text-xl font-bold text-foreground">Agent Roster</h2>
        <div className="space-y-3">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="flex items-center gap-3 rounded-xl border border-border/30 p-3 transition-colors hover:bg-card/80"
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
      <div className="flex min-h-0 flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-md">
        <h2 className="text-xl font-bold text-foreground">Reasoning Timeline</h2>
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
                  event.type === "thought" && "border-l-2 border-emerald-500",
                  event.type === "tool_call" && "border-l-2 border-blue-500",
                  event.type === "tool_result" && "border-l-2 border-green-500",
                  event.type === "proposal_created" && "border-l-2 border-amber-500",
                  event.type === "run_completed" && "border-l-2 border-purple-500"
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
      <div className="flex min-h-0 flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-md">
        <h2 className="text-xl font-bold text-foreground">Approval Inbox</h2>
        <div className="flex-1 space-y-3 overflow-y-auto">
          {proposals.map((proposal) => (
            <div
              key={proposal.id}
              className="rounded-xl border border-border/30 p-4 transition-all hover:border-emerald-500/50"
            >
              <div className="mb-2 flex items-start justify-between">
                <h3 className="font-medium text-foreground">{proposal.title}</h3>
                <span
                  className="rounded px-2 py-1 text-sm"
                  style={{
                    background:
                      proposal.riskLevel === "high"
                        ? "#d1fae5"
                        : proposal.riskLevel === "medium"
                          ? "#fef3c7"
                          : "#dcfce7",
                    color:
                      proposal.riskLevel === "high"
                        ? "#065f46"
                        : proposal.riskLevel === "medium"
                          ? "#92400e"
                          : "#166534",
                  }}
                >
                  {proposal.riskLevel}
                </span>
              </div>
              <p className="text-sm text-muted-foreground/80">{proposal.summary}</p>
              <div className="mt-3 flex gap-2">
                <button
                  className="flex-1 rounded-md bg-emerald-600 px-3 py-1.5 text-white transition-colors hover:bg-emerald-500"
                  onClick={() => handleApprove(proposal.id)}
                >
                  Approve
                </button>
                <button
                  className="flex-1 rounded-md bg-destructive/10 px-3 py-1.5 text-destructive transition-colors hover:bg-destructive/20"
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
