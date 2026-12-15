/**
 * Money formatting.
 *
 * Every amount in the Golden Cache is an integer number of paise. Nothing here
 * multiplies by 100: paise are converted to rupees once, then grouped by
 * Intl.NumberFormat("en-IN"). Format functions are module-scoped so they can be
 * passed to `CountUp` without restarting its tween.
 */

const groupedRupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const exactRupees = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compactRupees = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const lakhOneDecimal = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const lakhTwoDecimals = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function paiseToRupees(paise: number): number {
  return Math.round(paise / 100);
}

/** ₹65,000 */
export function formatPaise(paise: number): string {
  return `₹${groupedRupees.format(paiseToRupees(paise))}`;
}

/** ₹65,000.40 */
export function formatPaiseExact(paise: number): string {
  return `₹${exactRupees.format(paise / 100)}`;
}

/** ₹65K / ₹1.2L — for axes and dense tables. */
export function formatPaiseCompact(paise: number): string {
  return `₹${compactRupees.format(paiseToRupees(paise))}`;
}

export function paiseToLakh(paise: number): number {
  return paise / 10_000_000;
}

/** ₹0.65L — 1 lakh rupees is 10,000,000 paise. */
export function formatPaiseLakh(paise: number, digits: 1 | 2 = 2): string {
  const formatter = digits === 1 ? lakhOneDecimal : lakhTwoDecimals;
  return `₹${formatter.format(paiseToLakh(paise))}L`;
}

/** +₹4,500 / −₹4,500 — the sign is always explicit. */
export function formatSignedPaise(paise: number): string {
  const sign = paise < 0 ? "−" : "+";
  return `${sign}${formatPaise(Math.abs(paise))}`;
}
