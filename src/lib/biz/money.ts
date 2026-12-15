/**
 * Money helpers for the Business OS.
 *
 * - Every money value is an integer number of paise.
 * - Rates are basis points (1 bp = 0.01%). Quantities are integer milli-units.
 * - Money is never a float.
 * - 1 Rupee = 100 Paise (paise = rupees × 100).
 *
 * rupeesString returns "R.PP" — exactly two decimals — using integer division
 * and zero-padded modulus. It never divides by 100 as a float.
 */

/** 1 Rupee = 100 Paise (paise = rupees × 100). */
export const PAISE_PER_RUPEE = 100;

/**
 * Integer division truncation toward zero, the same semantics used by paise→rupees
 * when we want the rupee part and the leftover paise part separately.
 */
export function divModPositive(dividend: number, divisor: number): [number, number] {
  if (!Number.isFinite(dividend) || !Number.isFinite(divisor) || divisor <= 0) {
    throw new Error("divModPositive requires finite dividend and a positive divisor");
  }
  const div = Math.trunc(dividend / divisor);
  const rem = Math.trunc(dividend - div * divisor);
  return [div, rem < 0 ? rem + Math.abs(divisor) : rem];
}

/**
 * Format an integer paise amount as "₹R.PP" with exactly two decimals,
 * using integer division and zero-padded modulus. No float division by 100.
 *
 * Examples:
 *   rupeesString(0)        -> "₹0.00"
 *   rupeesString(100)      -> "₹1.00"
 *   rupeesString(12345)    -> "₹123.45"
 *   rupeesString(1234567)  -> "₹12345.67"
 */
export function rupeesString(paise: number): string {
  if (!Number.isInteger(paise)) {
    throw new Error("rupeesString expects integer paise");
  }
  const nonnegative = Math.max(0, paise);
  const [rupees, sub] = divModPositive(nonnegative, PAISE_PER_RUPEE);
  return `₹${rupees}.${String(sub).padStart(2, "0")}`;
}

/**
 * INR formatter using Intl.NumberFormat("en-IN") applied to the rupee value.
 * Used at render time only. Never changes paise→rupee conversion logic.
 */
const INR_RUP = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/**
 * Format an integer paise amount as INR with no decimals, e.g. "₹65,000".
 * Integer-only: rupees = Math.trunc(paise / 100), then format.
 */
export function formatINR(paise: number): string {
  if (!Number.isInteger(paise)) {
    throw new Error("formatINR expects integer paise");
  }
  const rupees = Math.trunc(paise / PAISE_PER_RUPEE);
  return `₹${INR_RUP.format(rupees)}`;
}

/**
 * Basis point helpers. Rates are stored as basis points (10000 bp = 100%).
 */
export const BP_PER_PERCENT = 100;
export const BP_PER_WHOLE = 10_000;

/**
 * Convert basis points to a fraction (0..1) for multiplication with paise.
 * This is the only place a rate is turned into a multiplier; the result is
 * immediately rounded back to integer paise by the caller.
 */
export function rateFraction(bp: number): number {
  return bp / BP_PER_WHOLE;
}

/**
 * Round a paise amount to the nearest rupee (half-up). Returns integer paise
 * that is a multiple of 100.
 */
export function roundToRupee(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  // half-up: add 50 paise before truncating
  if (paise >= 0) {
    return Math.trunc(paise / PAISE_PER_RUPEE + 0.5) * PAISE_PER_RUPEE;
  }
  // negative: half-up away from zero (more negative) → subtract 50 then trunc
  return -Math.trunc((-paise) / PAISE_PER_RUPEE + 0.5) * PAISE_PER_RUPEE;
}

/**
 * Round half-up to the nearest paise (used when a computation produces a
 * fractional paise, e.g. a discount clipped to paise).
 */
export function roundHalfUpPaise(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.trunc(value + 0.5);
}

/** Simple thumbline for a paise value in Indian grouping, no decimals. */
export function indianThumbline(paise: number): string {
  return formatINR(paise);
}
