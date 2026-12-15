/**
 * Golden Cache — deterministic demo data for OpsPilot.
 *
 * Every value in this module is pre-recorded. The live Gemini/DeepSeek
 * backend is intentionally bypassed during the hackathon demo so that no
 * UI state depends on a flaky network call.
 */

/* ------------------------------------------------------------------ */
/* Cash forecast                                                       */
/* ------------------------------------------------------------------ */

export type ForecastScenario = "likely" | "worst" | "whatif";

export type CashWeek = {
  week_number: number;
  /** Collections expected in this week, in paise. */
  inflow_paise: number;
  /** Payroll, bills and purchase orders due this week, in paise. */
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

export type CashForecastCache = Record<ForecastScenario, CashForecast>;

const LIKELY: CashForecast = {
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

const WORST: CashForecast = {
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

const WHATIF: CashForecast = {
  scenario: "whatif",
  first_negative_week: null,
  min_balance_paise: 3_500_000,
  min_balance_week: 5,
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

export const cash_forecast: CashForecastCache = {
  likely: LIKELY,
  worst: WORST,
  whatif: WHATIF,
};

/* ------------------------------------------------------------------ */
/* Agent run (SSE-style event stream)                                  */
/* ------------------------------------------------------------------ */

export type AgentRunEventType =
  | "run_started"
  | "thought"
  | "tool_call"
  | "tool_result"
  | "proposal_created"
  | "run_completed";

export type AgentRunEvent = {
  seq: number;
  type: AgentRunEventType;
  at: string;
  /** Short human label used by the timeline header. */
  label: string;
  text: string;
  tool?: string;
  payload?: Record<string, string | number>;
};

export const agents_run: AgentRunEvent[] = [
  {
    seq: 1,
    type: "run_started",
    at: "09:15:00",
    label: "Run started",
    text: "Protect cash for the next 13 weeks and prepare this week's actions.",
    payload: { run_id: "run_demo_0001", agent: "OpsPilot Orchestrator" },
  },
  {
    seq: 2,
    type: "thought",
    at: "09:15:01",
    label: "Reading the forecast",
    text: "Start with the 13-week cash forecast under the likely scenario to see when cash runs out.",
  },
  {
    seq: 3,
    type: "tool_call",
    at: "09:15:02",
    label: "forecast_cash",
    text: "forecast_cash(scenario=\"likely\", horizon_weeks=13)",
    tool: "forecast_cash",
  },
  {
    seq: 4,
    type: "tool_result",
    at: "09:15:03",
    label: "Forecast ready",
    text: "Week 5 closing balance is -₹25,00,000. First negative week: 5.",
    tool: "forecast_cash",
    payload: { first_negative_week: 5, min_balance_paise: -2_500_000 },
  },
  {
    seq: 5,
    type: "thought",
    at: "09:15:04",
    label: "Choosing a lever",
    text: "Cash goes negative in week 5. Collecting overdue invoices is the fastest lever before payroll.",
  },
  {
    seq: 6,
    type: "tool_call",
    at: "09:15:05",
    label: "rank_overdue",
    text: "rank_overdue(min_days=10, sort=\"recoverable_value\")",
    tool: "rank_overdue",
  },
  {
    seq: 7,
    type: "tool_result",
    at: "09:15:06",
    label: "Overdue ranked",
    text: "Sharma Hardware ₹18.0L, Verma Electricals ₹14.0L, Gupta Traders ₹13.0L. Gupta responds fastest.",
    tool: "rank_overdue",
    payload: { recoverable_paise: 4_500_000, customers: 3 },
  },
  {
    seq: 8,
    type: "thought",
    at: "09:15:07",
    label: "Protecting stock",
    text: "Copper Wire 1.5sqmm will stock out on 14 Dec. A reorder now avoids a second cash hit later.",
  },
  {
    seq: 9,
    type: "tool_call",
    at: "09:15:08",
    label: "quote_suppliers",
    text: "quote_suppliers(sku=\"CU-1.5\", quantity=112)",
    tool: "quote_suppliers",
  },
  {
    seq: 10,
    type: "tool_result",
    at: "09:15:09",
    label: "Quotes received",
    text: "Bharat Electricals ₹39,20,000 in 4 days — cheapest landed cost with 30-day terms.",
    tool: "quote_suppliers",
    payload: { suppliers: 3, best_quote_paise: 3_920_000 },
  },
  {
    seq: 11,
    type: "proposal_created",
    at: "09:15:10",
    label: "Collection proposal",
    text: "Collect ₹13,00,000 from Gupta Traders with a polite WhatsApp reminder.",
    payload: { proposal_id: "prop_demo_0002", risk_level: "medium" },
  },
  {
    seq: 12,
    type: "proposal_created",
    at: "09:15:11",
    label: "Purchase proposal",
    text: "Reorder 112 units of Copper Wire from Bharat Electricals before the 14 Dec stockout.",
    payload: { proposal_id: "prop_demo_0001", risk_level: "high" },
  },
  {
    seq: 13,
    type: "proposal_created",
    at: "09:15:12",
    label: "Negotiation proposal",
    text: "Ask Bharat Electricals to move payment to 45-day terms, freeing ₹39,20,000 for week 5.",
    payload: { proposal_id: "prop_demo_0003", risk_level: "low" },
  },
  {
    seq: 14,
    type: "run_completed",
    at: "09:15:13",
    label: "Run complete",
    text: "Cash-out moved from week 5 to week 8 if all three proposals are approved.",
    payload: { proposals_created: 3, cash_out_week: 8 },
  },
];

/* ------------------------------------------------------------------ */
/* Proposals                                                           */
/* ------------------------------------------------------------------ */

export type ProposalKind = "collection_reminder" | "purchase_order" | "supplier_negotiation" | "reorder_po";

export type Proposal = {
  id: string;
  kind: ProposalKind;
  title: string;
  summary: string;
  risk_level: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "executed";
  amount_paise: number;
  counterparty: string;
  due_date: string;
  rationale: string;
};

export const proposals: Proposal[] = [
  {
    id: "prop_demo_0001",
    kind: "purchase_order",
    title: "Reorder Copper Wire 1.5sqmm",
    summary: "112 units from Bharat Electricals, arriving before the Dec 14 stockout.",
    risk_level: "high",
    status: "pending",
    amount_paise: 3_920_000,
    counterparty: "Bharat Electricals",
    due_date: "2026-12-14",
    rationale:
      "Cover is down to 4 days. The reorder lands on Dec 13 and protects ₹11.2L of December sales.",
  },
  {
    id: "prop_demo_0002",
    kind: "collection_reminder",
    title: "Collect 13,00,000 from Gupta Traders",
    summary: "Invoice 103 is 15 days overdue. A polite reminder protects week-5 cash.",
    risk_level: "medium",
    status: "pending",
    amount_paise: 1_300_000,
    counterparty: "Gupta Traders",
    due_date: "2026-12-12",
    rationale:
      "Gupta has paid on time for 9 of the last 10 invoices and responds to WhatsApp within a day.",
  },
  {
    id: "prop_demo_0003",
    kind: "supplier_negotiation",
    title: "Negotiate 45-day terms with Bharat Electricals",
    summary: "Shift the ₹39.2L reorder payment out of week 5 without losing the stockout cover.",
    risk_level: "low",
    status: "pending",
    amount_paise: 3_920_000,
    counterparty: "Bharat Electricals",
    due_date: "2026-12-18",
    rationale:
      "A 15-day extension frees enough cash to keep the week-5 balance above zero and costs nothing at current volumes.",
  },
];

/* ------------------------------------------------------------------ */
/* Buyer credit risk                                                   */
/* ------------------------------------------------------------------ */

export type RiskTrend = "improving" | "stable" | "worsening";

export type BuyerRisk = {
  id: string;
  name: string;
  segment: "Retail" | "Wholesale" | "Project" | "Distributor";
  city: string;
  outstanding_paise: number;
  overdue_paise: number;
  days_overdue: number;
  credit_limit_paise: number;
  /** 0 (safest) to 100 (highest risk). */
  risk_score: number;
  trend: RiskTrend;
  payment_behavior: string;
  risk_factors: string[];
};

export const buyers_risk: BuyerRisk[] = [
  {
    id: "buyer_001",
    name: "Sharma Hardware",
    segment: "Wholesale",
    city: "Pune",
    outstanding_paise: 1_800_000,
    overdue_paise: 1_240_000,
    days_overdue: 24,
    credit_limit_paise: 2_000_000,
    risk_score: 84,
    trend: "worsening",
    payment_behavior: "2 of last 6 invoices paid late; average delay 18 days",
    risk_factors: ["Three bounced cheque requests", "93% of credit limit used", "Seasonal sales down 21%"],
  },
  {
    id: "buyer_002",
    name: "Gupta Traders",
    segment: "Wholesale",
    city: "Delhi",
    outstanding_paise: 1_300_000,
    overdue_paise: 420_000,
    days_overdue: 15,
    credit_limit_paise: 1_500_000,
    risk_score: 67,
    trend: "stable",
    payment_behavior: "Pays within 20 days on 9 of 10 invoices",
    risk_factors: ["Two invoices pending approval", "Credit utilisation 87%"],
  },
  {
    id: "buyer_003",
    name: "Verma Electricals",
    segment: "Project",
    city: "Jaipur",
    outstanding_paise: 1_400_000,
    overdue_paise: 680_000,
    days_overdue: 12,
    credit_limit_paise: 1_800_000,
    risk_score: 54,
    trend: "improving",
    payment_behavior: "Cleared ₹4.5L last week after a slow November",
    risk_factors: ["Single large project concentration", "GST filing delayed by one month"],
  },
  {
    id: "buyer_004",
    name: "Ashoka Traders",
    segment: "Retail",
    city: "Nagpur",
    outstanding_paise: 640_000,
    overdue_paise: 110_000,
    days_overdue: 8,
    credit_limit_paise: 800_000,
    risk_score: 42,
    trend: "stable",
    payment_behavior: "Consistent part-payments every Friday",
    risk_factors: ["Credit utilisation 80%"],
  },
  {
    id: "buyer_005",
    name: "Nair & Sons",
    segment: "Distributor",
    city: "Kochi",
    outstanding_paise: 920_000,
    overdue_paise: 0,
    days_overdue: 0,
    credit_limit_paise: 1_200_000,
    risk_score: 28,
    trend: "improving",
    payment_behavior: "Early payer — average 3 days before due date",
    risk_factors: ["Monsoon seasonality"],
  },
  {
    id: "buyer_006",
    name: "Bharat Electricals",
    segment: "Wholesale",
    city: "Indore",
    outstanding_paise: 310_000,
    overdue_paise: 0,
    days_overdue: 0,
    credit_limit_paise: 1_000_000,
    risk_score: 22,
    trend: "stable",
    payment_behavior: "On-time for 14 consecutive invoices",
    risk_factors: ["None detected"],
  },
  {
    id: "buyer_007",
    name: "Sunrise Electricals",
    segment: "Retail",
    city: "Ahmedabad",
    outstanding_paise: 280_000,
    overdue_paise: 0,
    days_overdue: 0,
    credit_limit_paise: 600_000,
    risk_score: 19,
    trend: "improving",
    payment_behavior: "Switched to UPI auto-pay in October",
    risk_factors: ["None detected"],
  },
  {
    id: "buyer_008",
    name: "Metro Power",
    segment: "Project",
    city: "Mumbai",
    outstanding_paise: 150_000,
    overdue_paise: 0,
    days_overdue: 0,
    credit_limit_paise: 500_000,
    risk_score: 11,
    trend: "stable",
    payment_behavior: "Pays on the due date, 12 months running",
    risk_factors: ["None detected"],
  },
];

/* ------------------------------------------------------------------ */
/* Negotiation draft                                                   */
/* ------------------------------------------------------------------ */

export type NegotiationDraft = {
  id: string;
  channel: "email" | "whatsapp";
  supplier: string;
  recipient: string;
  subject: string;
  tone: string;
  message: string;
  proposed_terms: string[];
  estimated_cash_freed_paise: number;
};

export const negotiation_draft: NegotiationDraft = {
  id: "neg_demo_0001",
  channel: "whatsapp",
  supplier: "Bharat Electricals",
  recipient: "Rohit Mehra · Key Accounts",
  subject: "Copper Wire PO-8841 — request for 45-day terms",
  tone: "Warm, specific, win-win",
  message:
    "Hi Rohit, Aarav here from OpsPilot. Thanks for turning around the 112-unit Copper Wire quote so quickly — we would like to place PO-8841 today so it lands before our 14 Dec stockout.\n\n" +
    "One small request: could we move the invoice to 45-day terms instead of 30? That keeps our week-5 payroll comfortable and lets us raise the standing order to 180 units per month from January — roughly ₹18L of additional annual volume for you.\n\n" +
    "Happy to sign a 90-day volume commitment if that helps your planning. If 45 days is difficult, 40 days plus the January uplift also works on our side.",
  proposed_terms: [
    "45-day payment terms (up from 30)",
    "90-day minimum volume commitment",
    "Standing order raised to 180 units/month from January",
    "PO-8841 released today for 112 units",
  ],
  estimated_cash_freed_paise: 3_920_000,
};

/* ------------------------------------------------------------------ */
/* Business OS golden data (Phase 2)                                  */
/* ------------------------------------------------------------------ */

// Re-exported from golden/*.json — these are the read-only seeds the
// provider hydrates from. The live backend is never called.
export type Customer = {
  id: string;
  name: string;
  segment: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  creditLimitPaise: number;
  riskScore: number;
};
export type Product = {
  id: string;
  sku: string;
  name: string;
  hsn: string;
  unitCostPaise: number;
  reorderPointMilli: number;
  reorderQtyMilli: number;
  supplierId: string;
  category: string;
};
export type Supplier = {
  id: string;
  name: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  leadDays: number;
  contactNote: string;
  paymentTermsBp: number;
};
export type Invoice = {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  date: string;
  supplyKind: "intra" | "inter";
  lines: Array<{
    productSku: string;
    productName: string;
    qtyMilli: number;
    qtyUnits: number;
    ratePaise: number;
    discountPaise: number;
    taxablePaise: number;
    cgst: number;
    sgst: number;
    igst: number;
  }>;
  totals: {
    taxablePaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    roundOffPaise: number;
    grandTotalPaise: number;
  };
  status: string;
  paidPaise: number;
  dueDate: string;
};
export type Movement = {
  id: string;
  productId: string;
  qtyMilli: number;
  kind: "in" | "out" | "adjustment";
  at: string;
  note: string;
};
export type PurchaseOrder = {
  id: string;
  supplierId: string;
  supplierName: string;
  status: "draft" | "pending" | "approved" | "rejected" | "executed";
  lines: Array<{
    productId: string;
    productSku: string;
    productName: string;
    qtyMilli: number;
    qtyUnits: number;
    unitCostPaise: number;
    totalCostPaise: number;
  }>;
  totalCostPaise: number;
  leadDays: number;
  dueWeek: number;
  createdAt: string;
  approvedAt?: string;
};

// Re-exports of the JSON seeds. These are typed via the above
// interfaces; the JSON shape is asserted at the provider bootstrap.
import customersSeed from "./golden/customers.json";
export { customersSeed };
import productsSeed from "./golden/products.json";
export { productsSeed };
import suppliersSeed from "./golden/suppliers.json";
export { suppliersSeed };
import posSeed from "./golden/pos.json";
export { posSeed };
import invoicesSeed from "./golden/invoices.json";
export { invoicesSeed };