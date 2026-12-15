/**
 * Forecast impact computation.
 *
 * Given:
 *   - existing 13-week forecast (weeks: { week_number, inflow_paise, outflow_paise, closing_balance_paise })
 *   - invoices: expected collections, each weighted by the buyer's risk score (0..100).
 *     An invoice with risk 100 contributes 100% of its amount; risk 0 contributes 0%.
 *   - pos: purchase orders (outflow) placed in a supplier-terms week (i.e. the week the PO
 *     payment is due in supplier terms). Each PO carries a due-week and a paise amount.
 *
 * Returns:
 *   - updated weeks (13 weeks) reflecting adjusted inflow (from invoices) and adjusted outflow
 *     (from POs scheduled in their due week)
 *   - cashOutWeekBefore: first negative week in the baseline
 *   - cashOutWeekAfter: first negative week after the impact
 *
 * The existing chart tween stays intact: only the cash-out week movement is the animated change.
 */

/**
 * A predicted collection (inflow) from an invoice or expected receipt.
 */
export type PredictedInflow = {
  /** Week number (1..13) the collection is expected in. */
  weekNumber: number;
  /** Paise expected, before risk weighting. */
  grossPaise: number;
  /** Buyer risk score 0..100. The contribution is weighted by risk/100. */
  buyerRiskScore: number;
};

/**
 * A purchase order outflow (payment due to a supplier).
 */
export type PredictedOutflow = {
  /** Week number (1..13) the payment is due in (supplier-terms week). */
  weekNumber: number;
  /** Paise due in that week. */
  paise: number;
};

/**
 * A single forecast week.
 */
export type CashWeek = {
  week_number: number;
  inflow_paise: number;
  outflow_paise: number;
  closing_balance_paise: number;
};

/**
 * Baseline forecast (13 weeks) plus the cash-out week.
 */
export type ForecastBaseline = {
  weeks: CashWeek[];
  /** Optional pre-computed cash-out week; the function recomputes it from weeks if absent. */
  cashOutWeek?: number | null;
};

/**
 * Apply predicted inflows and outflows to the baseline weeks and return the updated weeks
 * plus the before/after cash-out week.
 *
 * Rules:
 *   - Inflows are weighted by buyer risk score: effective = grossPaise * (riskScore / 100),
 *     rounded to the nearest paise. Risk 0 contributes nothing; risk 100 contributes fully.
 *   - Inflows are added to the predicted week's inflow_paise.
 *   - POs add to the predicted week's outflow_paise.
 *   - The closing balance is re-derived week by week from the adjusted inflow/outflow,
 *     starting from the baseline opening balance (week 1 closing_balance_paise before adjustments
 *     minus its inflow plus its outflow, to preserve the baseline opening position).
 *   - Weeks outside 1..13 are ignored (dropped).
 *
 * The baseline's own per-week inflow/outflow are preserved; only the adjustments are layered on.
 */
export function forecastImpact(
  baseline: ForecastBaseline,
  inflows: readonly PredictedInflow[],
  outflows: readonly PredictedOutflow[]
): {
  weeks: CashWeek[];
  cashOutWeekBefore: number | null;
  cashOutWeekAfter: number | null;
} {
  const weeks = baseline.weeks;
  if (weeks.length === 0) {
    return { weeks: [], cashOutWeekBefore: null, cashOutWeekAfter: null };
  }

  // Baseline cash-out week.
  const cashOutWeekBefore = weeks.find((w) => w.closing_balance_paise < 0)?.week_number ?? null;

  // Build a working copy of weeks with adjusted inflow/outflow.
  // Per-week adjustment accumulators.
  const inflowAdd = new Map<number, number>();
  const outflowAdd = new Map<number, number>();

  for (const inf of inflows) {
    if (!Number.isInteger(inf.weekNumber) || inf.weekNumber < 1 || inf.weekNumber > 13) continue;
    if (!Number.isInteger(inf.grossPaise) || inf.grossPaise < 0) continue;
    if (!Number.isFinite(inf.buyerRiskScore)) continue;
    const clampedRisk = Math.max(0, Math.min(100, inf.buyerRiskScore));
    // effective = grossPaise * (riskScore / 100), rounded half-up to paise
    const effective = Math.round((inf.grossPaise * clampedRisk) / 100);
    if (effective <= 0) continue;
    inflowAdd.set(inf.weekNumber, (inflowAdd.get(inf.weekNumber) || 0) + effective);
  }

  for (const out of outflows) {
    if (!Number.isInteger(out.weekNumber) || out.weekNumber < 1 || out.weekNumber > 13) continue;
    if (!Number.isInteger(out.paise) || out.paise < 0) continue;
    outflowAdd.set(out.weekNumber, (outflowAdd.get(out.weekNumber) || 0) + out.paise);
  }

  // Re-derive closing balance from week 1's opening position.
  // Week 1 opening = baseline week 1 closing_balance_paise - baseline week 1 inflow_paise + baseline week 1 outflow_paise
  const week1 = weeks[0];
  const openingBalance = week1.closing_balance_paise - week1.inflow_paise + week1.outflow_paise;

  let balance = openingBalance;
  const updatedWeeks: CashWeek[] = [];

  for (let i = 0; i < weeks.length; i++) {
    const w = weeks[i];
    const inflowDelta = inflowAdd.get(w.week_number) ?? 0;
    const outflowDelta = outflowAdd.get(w.week_number) ?? 0;

    const inflow = w.inflow_paise + inflowDelta;
    const outflow = w.outflow_paise + outflowDelta;
    balance = balance + inflow - outflow;

    updatedWeeks.push({
      week_number: w.week_number,
      inflow_paise: inflow,
      outflow_paise: outflow,
      closing_balance_paise: balance,
    });
  }

  const cashOutWeekAfter = updatedWeeks.find((w) => w.closing_balance_paise < 0)?.week_number ?? null;

  return {
    weeks: updatedWeeks,
    cashOutWeekBefore,
    cashOutWeekAfter,
  };
}

/**
 * Convenience: weigh an array of (weekNumber, grossPaise, buyerRiskScore) tuples into
 * the PredictedInflow[] shape expected by forecastImpact.
 */
export function weighInflows(rows: readonly { weekNumber: number; grossPaise: number; buyerRiskScore: number }[]): PredictedInflow[] {
  return rows.map((r) => ({
    weekNumber: r.weekNumber,
    grossPaise: r.grossPaise,
    buyerRiskScore: r.buyerRiskScore,
  }));
}
