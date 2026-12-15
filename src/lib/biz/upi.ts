/**
 * UPI link construction.
 *
 * buildUpiLink returns a `upi://pay` deep-link with:
 *   pa  = VPA (the UPI ID, e.g. "bankhandle@oksbi")
 *   pn  = recipient name, percent-encoded
 *   am  = amount in rupees (exactly two decimals, e.g. "123.45")
 *   cu  = "INR"
 *   tn  = note, percent-encoded
 *
 * Rules:
 *   - paise must be a positive integer (> 0). Zero and negative amounts are rejected.
 *   - VPA must be a non-empty string matching a loose UPI-ID shape (allowed chars:
 *     letters, digits, dot, hyphen, underscore, at-sign). Rejects clearly malformed VPA.
 *   - pn and tn are percent-encoded with encodeURIComponent.
 *   - am is built from integer math: paise → [rupees, sub] via divModPositive(paise, 100),
 *     then amPlain = `${rupees}.${String(sub).padStart(2,"0")}`. No float division, no toFixed.
 */

import { divModPositive } from "./money.ts";

/** Loose validator for a UPI ID (VPA). Allows letters, digits, dot, hyphen, underscore, at-sign. */
const VPA_RE = /^[A-Za-z0-9._@-]+$/;

function isValidVpa(vpa: string): boolean {
  if (typeof vpa !== "string") return false;
  const trimmed = vpa.trim();
  if (trimmed.length === 0) return false;
  if (!VPA_RE.test(trimmed)) return false;
  // Require exactly one '@' in a plausible position (not first, not last).
  const atCount = (trimmed.match(/@/g) || []).length;
  if (atCount !== 1) return false;
  if (trimmed.startsWith("@") || trimmed.endsWith("@")) return false;
  return true;
}

/**
 * Build a UPI pay link.
 *
 * paise: integer paise, must be > 0.
 * note: optional human-readable note (percent-encoded).
 */
export function buildUpiLink({ vpa, name, paise, note }: { vpa: string; name: string; paise: number; note?: string }): string {
  if (!isValidVpa(vpa)) {
    throw new Error("buildUpiLink: malformed VPA");
  }
  if (!Number.isInteger(paise) || paise <= 0) {
    throw new Error("buildUpiLink: paise must be a positive integer");
  }
  if (typeof name !== "string" || name.trim().length === 0) {
    throw new Error("buildUpiLink: name must be a non-empty string");
  }

  const pa = encodeURIComponent(vpa.trim());
  const pn = encodeURIComponent(name.trim());
  // Integer math: paise → rupees + sub-paise (1 Rupee = 100 Paise).
  const [r, p] = divModPositive(paise, 100);
  const amPlain = `${r}.${String(p).padStart(2, "0")}`;
  const tn = note != null && note !== undefined && note !== "" ? encodeURIComponent(note) : "";

  const params = [["pa", pa], ["pn", pn], ["am", amPlain], ["cu", "INR"]];
  if (tn !== "") {
    params.push(["tn", tn]);
  }

  const query = params.map(([k, v]) => `${k}=${v}`).join("&");
  return `upi://pay?${query}`;
}

/**
 * Convenience: the plain numeric amount string (two decimals) for a paise value,
 * suitable for embedding in UPI "am" or any text display that should not carry the ₹ glyph.
 * Integer math: paise → [rupees, sub] via divModPositive(paise, 100), then `${rupees}.${padStart(2,"0")}`.
 */
export function upiAmountPlain(paise: number): string {
  if (!Number.isInteger(paise) || paise <= 0) return "0.00";
  const [r, p] = divModPositive(paise, 100);
  return `${r}.${String(p).padStart(2, "0")}`;
}
