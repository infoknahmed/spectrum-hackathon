"use client";

import { useMemo } from "react";
import { useBiz } from "@/lib/biz/state";
import { forecastImpact, type PredictedInflow, type PredictedOutflow, type ForecastBaseline, type CashWeek } from "@/lib/biz/forecastImpact";
import { cash_forecast, customersSeed } from "@/lib/golden-cache";
import type { ForecastScenario } from "@/lib/golden-cache";

const REFERENCE_DATE = new Date("2026-03-15T00:00:00Z");

// Forecast impact consumer of biz state.

/** Map an invoice's due date to a forecast week number (1..13). */
function dueDateToWeek(dueDate: string): number {
  const d = new Date(dueDate);
  if (isNaN(d.getTime())) return -1;
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const diff = d.getTime() - REFERENCE_DATE.getTime();
  return Math.ceil(diff / msPerWeek);
}

/** Build predicted inflows from BizProvider invoices. */
function buildInflows(
  invoices: readonly { id: string; customerId: string; paidPaise: number; totals: { grandTotalPaise: number }; dueDate: string }[],
  customers: readonly { id: string; riskScore: number }[]
): PredictedInflow[] {
  const byId = new Map(customers.map((c) => [c.id, c.riskScore]));
  const rows: Array<{ weekNumber: number; grossPaise: number; buyerRiskScore: number }> = [];

  for (const inv of invoices) {
    const outstanding = inv.totals.grandTotalPaise - inv.paidPaise;
    if (outstanding <= 0) continue;
    const weekNumber = dueDateToWeek(inv.dueDate);
    if (weekNumber < 1 || weekNumber > 13) continue;
    const riskScore = byId.get(inv.customerId) ?? 50;
    rows.push({ weekNumber, grossPaise: outstanding, buyerRiskScore: riskScore });
  }

  return rows.map((r) => ({
    weekNumber: r.weekNumber,
    grossPaise: r.grossPaise,
    buyerRiskScore: r.buyerRiskScore,
  }));
}

/** Build predicted outflows from BizProvider purchase orders. */
function buildOutflows(
  pos: readonly { id: string; status: string; dueWeek: number; totalCostPaise: number }[]
): PredictedOutflow[] {
  return pos
    .filter(
      (po) =>
        po.status === "approved" &&
        Number.isInteger(po.dueWeek) &&
        po.dueWeek >= 1 &&
        po.dueWeek <= 13
    )
    .map((po) => ({ weekNumber: po.dueWeek, paise: po.totalCostPaise }));
}

export type ForecastImpactResult = {
  weeks: CashWeek[];
  cashOutWeekBefore: number | null;
  cashOutWeekAfter: number | null;
  inflows: readonly PredictedInflow[];
  outflows: readonly PredictedOutflow[];
};

export function useForecastImpact(scenario: ForecastScenario): ForecastImpactResult {
  const { state } = useBiz();

  const baseline: ForecastBaseline = useMemo(
    () => ({
      weeks: cash_forecast[scenario].weeks,
      cashOutWeek: cash_forecast[scenario].first_negative_week,
    }),
    [scenario]
  );

  const inflows = useMemo(() => buildInflows(state.invoices, customersSeed), [state.invoices]);
  const outflows = useMemo(() => buildOutflows(state.pos), [state.pos]);

  const result = useMemo(
    () => forecastImpact(baseline, inflows, outflows),
    [baseline, inflows, outflows]
  );

  return {
    weeks: result.weeks,
    cashOutWeekBefore: result.cashOutWeekBefore,
    cashOutWeekAfter: result.cashOutWeekAfter,
    inflows,
    outflows,
  };
}
