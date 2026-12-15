import { describe, it } from "node:test";
import assert from "node:assert";
import {
  forecastImpact,
  weighInflows,
  type PredictedInflow,
  type PredictedOutflow,
  type CashWeek,
  type ForecastBaseline,
} from "../forecastImpact.ts";

function wk(n: number, inflow = 0, outflow = 0, closing = 0): CashWeek {
  return { week_number: n, inflow_paise: inflow, outflow_paise: outflow, closing_balance_paise: closing };
}

describe("forecastImpact — baseline only (no adjustments)", () => {
  it("returns cash-out week from first negative closing balance", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 3_500_000, 6_500_000),
        wk(2, 0, 1_000_000, 5_500_000),
        wk(3, 0, 1_200_000, 4_300_000),
        wk(4, 0, 800_000, 3_500_000),
        wk(5, 0, 6_000_000, -2_500_000),
        wk(6, 5_300_000, 0, 2_800_000),
      ],
    };
    const result = forecastImpact(baseline, [], []);
    assert.strictEqual(result.cashOutWeekBefore, 5);
    assert.strictEqual(result.cashOutWeekAfter, 5);
    assert.strictEqual(result.weeks[4].closing_balance_paise, -2_500_000);
  });

  it("returns null cash-out when all weeks stay positive", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 1_000_000, 5_000_000),
        wk(2, 0, 1_000_000, 4_000_000),
      ],
    };
    const result = forecastImpact(baseline, [], []);
    assert.strictEqual(result.cashOutWeekBefore, null);
    assert.strictEqual(result.cashOutWeekAfter, null);
  });
});

describe("forecastImpact — weighted inflows by buyer risk", () => {
  it("risk 100 contributes 100%", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 1_000_000, 4_000_000)],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 1, grossPaise: 1_000_000, buyerRiskScore: 100 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    assert.strictEqual(result.weeks[0].inflow_paise, 1_000_000);
    assert.strictEqual(result.weeks[0].closing_balance_paise, 5_000_000);
    assert.strictEqual(result.cashOutWeekAfter, null);
  });

  it("risk 0 contributes 0", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 1_000_000, 4_000_000)],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 1, grossPaise: 1_000_000, buyerRiskScore: 0 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    assert.strictEqual(result.weeks[0].inflow_paise, 0);
    assert.strictEqual(result.weeks[0].closing_balance_paise, 4_000_000);
  });

  it("mid risk scales proportionally and rounds half-up", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 1_000_000, 4_000_000)],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 1, grossPaise: 10000, buyerRiskScore: 50 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    // opening = 4,000,000 - 0 + 1,000,000 = 5,000,000; +5000 inflow -1,000,000 outflow = 4,005,000
    assert.strictEqual(result.weeks[0].inflow_paise, 5000);
    assert.strictEqual(result.weeks[0].closing_balance_paise, 4_005_000);
  });

  it("odd paise rounds half-up after weighting", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 1_000_000, 4_000_000)],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 1, grossPaise: 10001, buyerRiskScore: 50 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    assert.strictEqual(result.weeks[0].inflow_paise, 5001);
  });

  it("drops inflows outside weeks 1..13", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 0, 1_000_000)],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 14, grossPaise: 1_000_000, buyerRiskScore: 100 },
      { weekNumber: 0, grossPaise: 1_000_000, buyerRiskScore: 100 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    assert.strictEqual(result.weeks[0].inflow_paise, 0);
  });
});

describe("forecastImpact — PO outflow in supplier-terms week", () => {
  it("adds PO outflow to the due week", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 1_000_000, 4_000_000),
        wk(2, 0, 0, 4_000_000),
      ],
    };
    const outflows: PredictedOutflow[] = [
      { weekNumber: 2, paise: 3_920_000 },
    ];
    const result = forecastImpact(baseline, [], outflows);
    assert.strictEqual(result.weeks[1].outflow_paise, 3_920_000);
    assert.strictEqual(result.weeks[1].closing_balance_paise, 80_000);
    assert.strictEqual(result.cashOutWeekAfter, null);
  });

  it("multiple POs to same week accumulate", () => {
    const baseline: ForecastBaseline = {
      weeks: [wk(1, 0, 0, 2_000_000)],
    };
    const outflows: PredictedOutflow[] = [
      { weekNumber: 1, paise: 1_000_000 },
      { weekNumber: 1, paise: 500_000 },
    ];
    const result = forecastImpact(baseline, [], outflows);
    assert.strictEqual(result.weeks[0].outflow_paise, 1_500_000);
    assert.strictEqual(result.weeks[0].closing_balance_paise, 500_000);
  });

  it("PO can push cash-out earlier", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 0, 2_000_000),
        wk(2, 0, 0, 2_000_000),
      ],
    };
    const outflows: PredictedOutflow[] = [
      { weekNumber: 1, paise: 3_000_000 },
    ];
    const result = forecastImpact(baseline, [], outflows);
    assert.strictEqual(result.weeks[0].closing_balance_paise, -1_000_000);
    assert.strictEqual(result.cashOutWeekAfter, 1);
    assert.strictEqual(result.cashOutWeekBefore, null);
  });
});

describe("forecastImpact — combined inflow + outflow", () => {
  it("reflects both at once and reports before/after cash-out", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 0, 2_000_000),
        wk(2, 0, 0, 2_000_000),
      ],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 1, grossPaise: 1_000_000, buyerRiskScore: 100 },
    ];
    const outflows: PredictedOutflow[] = [
      { weekNumber: 1, paise: 500_000 },
    ];
    const result = forecastImpact(baseline, inflows, outflows);
    assert.strictEqual(result.weeks[0].closing_balance_paise, 2_500_000);
    assert.strictEqual(result.cashOutWeekBefore, null);
    assert.strictEqual(result.cashOutWeekAfter, null);
  });

  it("removes a cash-out by adding weighted inflows", () => {
    const baseline: ForecastBaseline = {
      weeks: [
        wk(1, 0, 0, 1_000_000),
        wk(2, 0, 3_000_000, -2_000_000),
      ],
    };
    const inflows: PredictedInflow[] = [
      { weekNumber: 2, grossPaise: 4_000_000, buyerRiskScore: 100 },
    ];
    const result = forecastImpact(baseline, inflows, []);
    assert.strictEqual(result.cashOutWeekBefore, 2);
    assert.strictEqual(result.cashOutWeekAfter, null);
    assert.strictEqual(result.weeks[1].closing_balance_paise, 2_000_000);
  });
});

describe("weighInflows", () => {
  it("converts tuples to PredictedInflow[]", () => {
    const rows = [
      { weekNumber: 1, grossPaise: 1000, buyerRiskScore: 80 },
    ];
    const result = weighInflows(rows);
    assert.deepStrictEqual(result, [{ weekNumber: 1, grossPaise: 1000, buyerRiskScore: 80 }]);
  });
});
