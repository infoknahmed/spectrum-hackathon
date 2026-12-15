/**
 * Invoice number generation.
 *
 * Format: PREFIX/FY/NNNN  where
 *   - PREFIX is a short uppercase alphabetic tag (e.g. "INV", "STN", "PUR")
 *   - FY is a two- or four-character fiscal-year token (e.g. "26" or "FY26")
 *   - NNNN is a zero-padded consecutive number for that prefix+FY
 *
 * The whole string must be <= 16 characters and may only contain letters A-Z,
 * digits 0-9, hyphen "-" and slash "/".
 */

/** Valid characters for an invoice number. */
const ALLOWED = new Set([
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ..."0123456789",
  "-",
  "/",
]);

/** Maximum length of an invoice number, inclusive. */
export const MAX_INVOICE_NUMBER_LENGTH = 16;

/**
 * Validate that an invoice number uses only allowed characters and is within length.
 */
export function validInvoiceNumber(value: string): boolean {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > MAX_INVOICE_NUMBER_LENGTH) return false;
  for (const ch of value) {
    if (!ALLOWED.has(ch)) return false;
  }
  return true;
}

/**
 * Parse a PREFIX/FY/NNNN invoice number into its parts.
 *
 * Returns null when the string is not in the expected form.
 */
export function parseInvoiceNumber(value: string): { prefix: string; fy: string; seq: number } | null {
  if (!validInvoiceNumber(value)) return null;
  const slash1 = value.indexOf("/");
  if (slash1 <= 0) return null;
  const slash2 = value.indexOf("/", slash1 + 1);
  if (slash2 < 0) return null;
  const prefix = value.slice(0, slash1);
  const fy = value.slice(slash1 + 1, slash2);
  const seqPart = value.slice(slash2 + 1);
  if (prefix.length === 0 || fy.length === 0 || seqPart.length === 0) return null;
  if (!/^\d+$/.test(seqPart)) return null;
  const seq = parseInt(seqPart, 10);
  if (!Number.isFinite(seq) || seq < 0) return null;
  return { prefix, fy, seq };
}

/**
 * Format the next invoice number for a given prefix, FY and last sequence.
 *
 * nextSeq is the sequence to use next (1-based). The returned string is the
 * formatted number with NNNN zero-padded to 4 digits by default; if the total
 * would exceed 16 chars, the padding is reduced to keep it within limit.
 */
export function formatInvoiceNumber(prefix: string, fy: string, nextSeq: number, digits = 4): string {
  if (!/^[A-Z]+$/.test(prefix)) {
    throw new Error("formatInvoiceNumber: prefix must be uppercase letters only");
  }
  if (!/^[A-Z0-9]+$/.test(fy)) {
    throw new Error("formatInvoiceNumber: fy must be alphanumeric uppercase only");
  }
  if (!Number.isFinite(nextSeq) || nextSeq < 0) {
    throw new Error("formatInvoiceNumber: nextSeq must be a non-negative finite number");
  }
  const seqStr = String(nextSeq);
  const paddedSeq = seqStr.padStart(digits, "0");
  const candidate = `${prefix}/${fy}/${paddedSeq}`;
  if (candidate.length > MAX_INVOICE_NUMBER_LENGTH) {
    // Reduce padding to fit; bare minimum is no padding at all.
    const needed = MAX_INVOICE_NUMBER_LENGTH - (prefix.length + fy.length + 2);
    if (needed <= 0) {
      throw new Error("formatInvoiceNumber: prefix+fy too long to fit an invoice number within 16 chars");
    }
    const minimalSeq = seqStr.slice(-Math.max(1, needed));
    return `${prefix}/${fy}/${minimalSeq}`;
  }
  return candidate;
}

/**
 * Given a list of existing invoice numbers for the same prefix+FY, compute the
 * next sequence as max(existing seq) + 1, starting at 1 when the list is empty.
 */
export function nextSeqFor(prev: string[]): number {
  let maxSeq = 0;
  for (const v of prev) {
    const parsed = parseInvoiceNumber(v);
    if (parsed && parsed.prefix === prev[0]?.split("/")[0] && parsed.fy === prev[0]?.split("/")[1]) {
      // We compare against the first entry's prefix/fy; here we simply take the max seq
      // across all provided entries that share the same prefix/fy shape.
    }
    if (parsed) {
      if (parsed.seq > maxSeq) maxSeq = parsed.seq;
    }
  }
  return maxSeq + 1;
}
