import {
  cash_forecast,
  proposals,
  type CashForecast,
  type CashWeek,
  type ForecastScenario,
  type Proposal,
} from "@/lib/golden-cache";

export type { CashForecast, CashWeek, ForecastScenario };

export type ProposalSummary = Pick<
  Proposal,
  "id" | "kind" | "title" | "summary" | "risk_level" | "status"
>;

export type AgentSummary = {
  id: string;
  name: string;
  role: string;
  status: "active" | "idle" | "running";
  initials: string;
  gradient: string;
  tasksToday: number;
};

export type ActivityItem = {
  id: string;
  title: string;
  meta: string;
  time: string;
  amount: string;
  tone: "positive" | "neutral" | "warning";
};

export const FORECAST_FALLBACKS: Record<ForecastScenario, CashForecast> = cash_forecast;

export const LIKELY_FORECAST = cash_forecast.likely;
export const WORST_FORECAST = cash_forecast.worst;
export const WHATIF_FORECAST = cash_forecast.whatif;

export const PROPOSALS: ProposalSummary[] = proposals.map(
  ({ id, kind, title, summary, risk_level, status }) => ({
    id,
    kind,
    title,
    summary,
    risk_level,
    status,
  })
);

export const AGENTS: AgentSummary[] = [
  {
    id: "cash",
    name: "Cash Agent",
    role: "Cashflow forecasting",
    status: "active",
    initials: "CA",
    gradient: "from-emerald-400 to-cyan-400",
    tasksToday: 18,
  },
  {
    id: "stock",
    name: "Stock Agent",
    role: "Inventory monitoring",
    status: "running",
    initials: "SA",
    gradient: "from-indigo-400 to-violet-500",
    tasksToday: 11,
  },
  {
    id: "collections",
    name: "Collections Agent",
    role: "Overdue reminders",
    status: "active",
    initials: "CO",
    gradient: "from-amber-300 to-orange-500",
    tasksToday: 9,
  },
];

export const ACTIVITY: ActivityItem[] = [
  {
    id: "a1",
    title: "Ashoka Traders paid invoice #104",
    meta: "Collections Agent · UPI",
    time: "2m ago",
    amount: "+1,24,500",
    tone: "positive",
  },
  {
    id: "a2",
    title: "Purchase order drafted for Copper Wire",
    meta: "Stock Agent · awaiting approval",
    time: "14m ago",
    amount: "39,20,000",
    tone: "warning",
  },
  {
    id: "a3",
    title: "13-week cash forecast refreshed",
    meta: "Cash Agent · likely scenario",
    time: "32m ago",
    amount: "6,50,000",
    tone: "neutral",
  },
  {
    id: "a4",
    title: "Reminder sent to Gupta Traders",
    meta: "Collections Agent · WhatsApp",
    time: "1h ago",
    amount: "13,00,000",
    tone: "positive",
  },
];

export const OVERDUE_CUSTOMERS = [
  { name: "Sharma Hardware", amount: 1_800_000, share: 0.38 },
  { name: "Verma Electricals", amount: 1_400_000, share: 0.29 },
  { name: "Gupta Traders", amount: 1_300_000, share: 0.27 },
];
