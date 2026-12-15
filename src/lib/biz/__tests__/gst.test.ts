import { describe, it } from "node:test";
import assert from "node:assert";
import {
  lineTaxable,
  lineGst,
  invoiceTotals,
  computeInvoice,
} from "../gst.ts";

describe("gst.ts — lineTaxable", () => {
  it("qty * rate - discount, rounded half-up to paise", () => {
    assert.strictEqual(lineTaxable(1000, 1000, 0), 1000);
    assert.strictEqual(lineTaxable(112000, 35000, 0), 3_920_000);
    assert.strictEqual(lineTaxable(112000, 35000, 10000), 3_910_000);
  });

  it("round half-up on fractional paise", () => {
    assert.strictEqual(lineTaxable(1000, 1001, 0), 1001);
    assert.strictEqual(lineTaxable(1500, 667, 0), 1001);
  });

  it("rejects negative inputs", () => {
    assert.throws(() => lineTaxable(-1, 1000, 0));
    assert.throws(() => lineTaxable(1000, -1, 0));
  });
});

describe("gst.ts — lineGst", () => {
  const RATE_18 = 1800;

  it("intra-state: CGST == SGST == half rate on taxable", () => {
    const taxable = 100000;
    const gst = lineGst("intra", RATE_18, taxable);
    assert.strictEqual(gst.cgst, 9000);
    assert.strictEqual(gst.sgst, 9000);
    assert.strictEqual(gst.igst, 0);
    assert.strictEqual(gst.cgst, gst.sgst);
  });

  it("inter-state: IGST at full rate", () => {
    const taxable = 100000;
    const gst = lineGst("inter", RATE_18, taxable);
    assert.strictEqual(gst.igst, 18000);
    assert.strictEqual(gst.cgst, 0);
    assert.strictEqual(gst.sgst, 0);
  });

  it("odd paise: round half-up for tax", () => {
    const gst = lineGst("intra", RATE_18, 100001);
    assert.strictEqual(gst.cgst, 9000);
    assert.strictEqual(gst.sgst, 9000);
    const gstInter = lineGst("inter", RATE_18, 100001);
    assert.strictEqual(gstInter.igst, 18000);
  });

  it("rejects negative taxable", () => {
    assert.throws(() => lineGst("intra", RATE_18, -1));
  });

  it("rejects negative rate bp", () => {
    assert.throws(() => lineGst("intra", -1, 1000));
  });
});

describe("gst.ts — invoiceTotals", () => {
  it("sums taxable + tax, round-off to nearest rupee, grand total", () => {
    const lines = [
      { taxable: 100000, cgst: 9000, sgst: 9000, igst: 0 },
      { taxable: 50000, cgst: 4500, sgst: 4500, igst: 0 },
    ];
    const t = invoiceTotals(lines);
    assert.strictEqual(t.taxableTotal, 150000);
    assert.strictEqual(t.cgstTotal, 13500);
    assert.strictEqual(t.sgstTotal, 13500);
    assert.strictEqual(t.igstTotal, 0);
    assert.strictEqual(t.taxTotal, 27000);
    assert.strictEqual(t.roundOff, 0);
    assert.strictEqual(t.grandTotal, 177000);
  });

  it("round-off when raw grand is not a whole rupee", () => {
    const lines = [{ taxable: 100001, cgst: 9000, sgst: 9000, igst: 0 }];
    const t = invoiceTotals(lines);
    assert.strictEqual(t.roundOff, -1);
    assert.strictEqual(t.grandTotal, 118000);
  });

  it("explicit round-off override", () => {
    const lines = [{ taxable: 100000, cgst: 9000, sgst: 9000, igst: 0 }];
    const t = invoiceTotals(lines, 50);
    assert.strictEqual(t.roundOff, 50);
    assert.strictEqual(t.grandTotal, 118050);
  });
});

describe("gst.ts — computeInvoice", () => {
  const RATE_18 = 1800;

  it("fills in CGST/SGST for intra lines and IGST for inter lines", () => {
    const lines = [
      { kind: "intra" as const, rateBp: RATE_18, taxable: 100000 },
      { kind: "inter" as const, rateBp: RATE_18, taxable: 50000 },
    ];
    const result = computeInvoice(lines);
    assert.strictEqual(result.lines[0].kind, "intra");
    assert.strictEqual(result.lines[0].cgst, 9000);
    assert.strictEqual(result.lines[0].sgst, 9000);
    assert.strictEqual(result.lines[1].kind, "inter");
    assert.strictEqual(result.lines[1].igst, 9000);
    assert.strictEqual(result.lines[1].cgst, 0);
    assert.strictEqual(result.lines[1].sgst, 0);
  });

  it("reuses provided CGST/SGST/IGST when already filled", () => {
    const lines = [
      { kind: "intra" as const, rateBp: RATE_18, taxable: 100000, cgst: 8000, sgst: 8000, igst: 0 },
    ];
    const result = computeInvoice(lines);
    assert.strictEqual(result.lines[0].cgst, 8000);
    assert.strictEqual(result.lines[0].sgst, 8000);
  });

  it("totals reflect processed lines", () => {
    const lines = [
      { kind: "intra" as const, rateBp: RATE_18, taxable: 100000 },
    ];
    const result = computeInvoice(lines);
    assert.strictEqual(result.totals.taxableTotal, 100000);
    assert.strictEqual(result.totals.taxTotal, 18000);
    assert.strictEqual(result.totals.grandTotal, 118000);
  });
});
