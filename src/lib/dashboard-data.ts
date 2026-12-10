export type ForecastScenario = "likely" | "worst" | "whatif";

export type CashWeek = {
  week_number: number;
  inflow_paise: number;
  outflow_paise: number;
  closing_balance_paise: number;
};

export type CashForecast = {
  scenario: ForecastScenario;
  weeks: CashWeek[];
  first_negative_week: number | null;
  min_balance_paise: number;
  min_balance_week: number;
  beyond_horizon_inflow_paise: number;
};

export type ProposalSummary = {
  id: string;
  kind: "collection_reminder" | "purchase_order";
  title: string;
  summary: string;
  risk_level: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "executed";
};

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

export const LIKELY_FORECAST: CashForecast = {
  scenario: "likely",
  first_negative_week: 5,
  min_balance_paise: -2_500_000,
  min_balance_week: 5,
  beyond_horizon_inflow_paise: 900_000,
  weeks: [
    { week_number: 1, inflow_paise: 0, outflow_paise: 3_500_000, closing_balance_paise: 6_500_000 },
    { week_number: 2, inflow_paise: 0, outflow_paise: 1_000_000, closing_balance_paise: 5_500_000 },
    { week_number: 3, inflow_paise: 0, outflow_paise: 1_200_000, closing_balance_paise: 4_300_000 },
    { week_number: 4, inflow_paise: 0, outflow_paise: 800_000, closing_balance_paise: 3_500_000 },
    { week_number: 5, inflow_paise: 0, outflow_paise: 6_000_000, closing_balance_paise: -2_500_000 },
    { week_number: 6, inflow_paise: 5_300_000, outflow_paise: 0, closing_balance_paise: 2_800_000 },
    { week_number: 7, inflow_paise: 3_800_000, outflow_paise: 1_000_000, closing_balance_paise: 5_600_000 },
    { week_number: 8, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 5_600_000 },
    { week_number: 9, inflow_paise: 800_000, outflow_paise: 1_500_000, closing_balance_paise: 4_900_000 },
    { week_number: 10, inflow_paise: 0, outflow_paise: 2_000_000, closing_balance_paise: 2_900_000 },
    { week_number: 11, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 2_900_000 },
    { week_number: 12, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 2_900_000 },
    { week_number: 13, inflow_paise: 0, outflow_paise: 1_500_000, closing_balance_paise: 1_400_000 },
  ],
};

export const WORST_FORECAST: CashForecast = {
  scenario: "worst",
  first_negative_week: 3,
  min_balance_paise: -4_100_000,
  min_balance_week: 5,
  beyond_horizon_inflow_paise: 300_000,
  weeks: [
    { week_number: 1, inflow_paise: 0, outflow_paise: 4_000_000, closing_balance_paise: 5_300_000 },
    { week_number: 2, inflow_paise: 0, outflow_paise: 1_400_000, closing_balance_paise: 3_900_000 },
    { week_number: 3, inflow_paise: 0, outflow_paise: 4_200_000, closing_balance_paise: -300_000 },
    { week_number: 4, inflow_paise: 0, outflow_paise: 1_100_000, closing_balance_paise: -1_400_000 },
    { week_number: 5, inflow_paise: 0, outflow_paise: 2_700_000, closing_balance_paise: -4_100_000 },
    { week_number: 6, inflow_paise: 4_800_000, outflow_paise: 0, closing_balance_paise: 700_000 },
    { week_number: 7, inflow_paise: 2_200_000, outflow_paise: 1_200_000, closing_balance_paise: 1_700_000 },
    { week_number: 8, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 1_700_000 },
    { week_number: 9, inflow_paise: 600_000, outflow_paise: 1_600_000, closing_balance_paise: 700_000 },
    { week_number: 10, inflow_paise: 0, outflow_paise: 2_100_000, closing_balance_paise: -1_400_000 },
    { week_number: 11, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: -1_400_000 },
    { week_number: 12, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: -1_400_000 },
    { week_number: 13, inflow_paise: 0, outflow_paise: 1_700_000, closing_balance_paise: -3_100_000 },
  ],
};

export const WHATIF_FORECAST: CashForecast = {
  scenario: "whatif",
  first_negative_week: null,
  min_balance_paise: 1_900_000,
  min_balance_week: 13,
  beyond_horizon_inflow_paise: 900_000,
  weeks: [
    { week_number: 1, inflow_paise: 4_200_000, outflow_paise: 3_500_000, closing_balance_paise: 7_200_000 },
    { week_number: 2, inflow_paise: 1_300_000, outflow_paise: 1_000_000, closing_balance_paise: 7_500_000 },
    { week_number: 3, inflow_paise: 0, outflow_paise: 2_200_000, closing_balance_paise: 5_300_000 },
    { week_number: 4, inflow_paise: 0, outflow_paise: 800_000, closing_balance_paise: 4_500_000 },
    { week_number: 5, inflow_paise: 0, outflow_paise: 1_000_000, closing_balance_paise: 3_500_000 },
    { week_number: 6, inflow_paise: 5_300_000, outflow_paise: 0, closing_balance_paise: 8_800_000 },
    { week_number: 7, inflow_paise: 3_800_000, outflow_paise: 1_000_000, closing_balance_paise: 11_600_000 },
    { week_number: 8, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 11_600_000 },
    { week_number: 9, inflow_paise: 800_000, outflow_paise: 1_500_000, closing_balance_paise: 10_900_000 },
    { week_number: 10, inflow_paise: 0, outflow_paise: 2_000_000, closing_balance_paise: 8_900_000 },
    { week_number: 11, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 8_900_000 },
    { week_number: 12, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 8_900_000 },
    { week_number: 13, inflow_paise: 0, outflow_paise: 1_500_000, closing_balance_paise: 7_400_000 },
  ],
};

export const FORECAST_FALLBACKS: Record<ForecastScenario, CashForecast> = {
  likely: LIKELY_FORECAST,
  worst: WORST_FORECAST,
  whatif: WHATIF_FORECAST,
};

export const PROPOSALS: ProposalSummary[] = [
  {
    id: "prop_demo_0001",
    kind: "purchase_order",
    title: "Reorder Copper Wire 1.5sqmm",
    summary: "112 units from Bharat Electricals, arriving before the Dec 14 stockout.",
    risk_level: "high",
    status: "pending",
  },
  {
    id: "prop_demo_0002",
    kind: "collection_reminder",
    title: "Collect 13,00,000 from Gupta Traders",
    summary: "Invoice 103 is 15 days overdue. A polite reminder protects week-5 cash.",
    risk_level: "medium",
    status: "pending",
  },
  {
    id: "prop_demo_0003",
    kind: "collection_reminder",
    title: "Collect 18,00,000 from Sharma Hardware",
    summary: "Largest overdue balance. Two reminders already delivered.",
    risk_level: "low",
    status: "pending",
  },
];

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
