/**
 * GST computation for invoices.
 *
 * - Rates are basis points (10000 bp = 100%). A 18% GST rate is 1800 bp.
 * - Quantities are integer milli-units (1000 mu = 1 unit). Rate is paise per unit.
 * - Money is integer paise throughout.
 *
 * Intra-state (same state for supplier and place of supply):
 *   CGST = SGST = roundHalfUp(rate/2 applied to taxable), each at half the rate.
 *   CGST equals SGST exactly.
 *
 * Inter-state (different states):
 *   IGST = roundHalfUp(full rate applied to taxable).
 *
 * Per-line taxable value = qty * rate - discount, rounded half-up to the paise.
 *   qty is milli-units, rate is paise per unit → qty*rate is paise*milli-units/unit,
 *   so we divide by 1000 to get paise, then round.
 *
 * Totals: sum line taxable + IGST (or CGST+SGST). Round-off to nearest rupee at
 * the invoice level (round-off is the rounding of the grand total to a whole rupee,
 * with the difference absorbed into the tax or a round-off line as needed).
 *
 * Grand total = taxable + tax (after round-off adjustment).
 */

import { roundHalfUpPaise, roundToRupee } from "./money.ts";

/**
 * Compute the per-line taxable value in paise.
 *
 * qty: integer milli-units (1000 mu = 1 unit)
 * rate: paise per unit (integer)
 * discount: paise discount on the line (integer, already non-negative)
 */
export function lineTaxable(qtyMilli: number, ratePaisePerUnit: number, discountPaise: number): number {
  if (!Number.isInteger(qtyMilli) || !Number.isInteger(ratePaisePerUnit) || !Number.isInteger(discountPaise)) {
    throw new Error("lineTaxable: qtyMilli, ratePaisePerUnit and discountPaise must be integers");
  }
  if (qtyMilli < 0 || ratePaisePerUnit < 0 || discountPaise < 0) {
    throw new Error("lineTaxable: inputs must be non-negative");
  }
  // qtyMilli * ratePaisePerUnit gives paise*milli-units; divide by 1000 to get paise
  const gross = qtyMilli * ratePaisePerUnit;
  const taxableBeforeDiscount = gross / 1000;
  // round half-up to paise after discount
  return roundHalfUpPaise(taxableBeforeDiscount - discountPaise);
}

/**
 * Compute GST tax for a single line.
 *
 * kind: "intra" (CGST + SGST) or "inter" (IGST)
 * rateBp: GST rate in basis points (e.g. 1800 for 18%)
 * taxable: line taxable value in paise (integer)
 *
 * Returns { cgst, sgst, igst } with only the relevant fields filled.
 */
export function lineGst(kind: "intra" | "inter", rateBp: number, taxable: number): { cgst: number; sgst: number; igst: number } {
  if (!Number.isInteger(rateBp) || rateBp < 0) {
    throw new Error("lineGst: rateBp must be a non-negative integer (basis points)");
  }
  if (!Number.isInteger(taxable) || taxable < 0) {
    throw new Error("lineGst: taxable must be a non-negative integer paise");
  }
  const [cgst, sgst, igst] = [0, 0, 0];
  if (kind === "inter") {
    const igstRaw = taxable * rateBp;
    // rate is bp; taxable * rateBp / 10000 = paise of tax
    const igst = roundHalfUpPaise(igstRaw / 10_000);
    return { cgst: 0, sgst: 0, igst };
  }
  // intra: half rate for each of CGST and SGST
  const halfRateBp = rateBp / 2; // integer division? No: rateBp is bp; half-rate in bp may be fractional.
  // We compute each as roundHalfUp(taxable * (rateBp/2) / 10000).
  // To keep CGST == SGST exactly, compute once and use it for both.
  const halfTax = roundHalfUpPaise((taxable * rateBp) / 20_000);
  return { cgst: halfTax, sgst: halfTax, igst: 0 };
}

/**
 * Sum of two paise integers, guarded.
 */
function addPaise(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return 0;
  return a + b;
}

/**
 * Invoice-level totals.
 *
 * lines: array of { taxable, cgst, sgst, igst } per line (only the relevant tax filled)
 * roundOff: optional explicit round-off paise to apply (integer), otherwise auto round-off
 *            to nearest rupee.
 *
 * Returns { taxableTotal, cgstTotal, sgstTotal, igstTotal, taxTotal, roundOff, grandTotal }
 * all in integer paise.
 */
export function invoiceTotals(
  lines: Array<{ taxable: number; cgst: number; sgst: number; igst: number }>,
  roundOffOverride: number | null = null
): {
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  roundOff: number;
  grandTotal: number;
} {
  let taxableTotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  for (const line of lines) {
    taxableTotal = addPaise(taxableTotal, line.taxable);
    cgstTotal = addPaise(cgstTotal, line.cgst);
    sgstTotal = addPaise(sgstTotal, line.sgst);
    igstTotal = addPaise(igstTotal, line.igst);
  }

  const taxTotal = addPaise(addPaise(cgstTotal, sgstTotal), igstTotal);

  // Round-off to nearest rupee (integer hundred paise).
  const rawGrand = taxableTotal + taxTotal;
  const roundedGrand = roundToRupee(rawGrand);
  let roundOff = roundedGrand - rawGrand;

  if (roundOffOverride !== null && Number.isInteger(roundOffOverride)) {
    // When an explicit round-off is supplied, force it and recompute grand total accordingly.
    roundOff = roundOffOverride;
  }

  const grandTotal = rawGrand + roundOff;

  return {
    taxableTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    taxTotal,
    roundOff,
    grandTotal,
  };
}

/**
 * Build the full GST breakdown for an invoice.
 *
 * lines: { kind, rateBp, taxable, cgst, sgst, igst } — taxable pre-computed; cgst/sgst/igst
 *        are filled by lineGst when not provided. If a line already has cgst/sgst/igst, reuse them.
 * kind: invoice supply type "intra" | "inter"
 * roundOffOverride: optional integer paise round-off
 *
 * Returns the per-line gst plus invoiceTotals.
 */
export function computeInvoice(
  lines: Array<{
    kind: "intra" | "inter";
    rateBp: number;
    taxable: number;
    cgst?: number;
    sgst?: number;
    igst?: number;
  }>,
  roundOffOverride: number | null = null
): {
  lines: Array<{ kind: "intra" | "inter"; rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }>;
  totals: ReturnType<typeof invoiceTotals>;
} {
  const processed: Array<{ kind: "intra" | "inter"; rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }> = [];

  for (const line of lines) {
    if (line.cgst !== undefined && line.sgst !== undefined && line.igst !== undefined) {
      processed.push({ kind: line.kind, rateBp: line.rateBp, taxable: line.taxable, cgst: line.cgst, sgst: line.sgst, igst: line.igst });
      continue;
    }
    const gst = lineGst(line.kind, line.rateBp, line.taxable);
    processed.push({ kind: line.kind, rateBp: line.rateBp, taxable: line.taxable, cgst: gst.cgst, sgst: gst.sgst, igst: gst.igst });
  }

  const totals = invoiceTotals(processed, roundOffOverride);
  return { lines: processed, totals };
}
