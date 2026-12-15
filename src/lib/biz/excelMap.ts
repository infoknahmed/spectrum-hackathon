/**
 * Spreadsheet column mapping and analysis.
 *
 * - Auto-map CSV/Excel header columns to canonical fields by fuzzy matching.
 * - Each mapping gets a confidence score (0..1).
 * - Manual override lets the user pick a column per field.
 * - validateRows checks each row and collects errors.
 * - analyse(rows) returns totals, top items, slow movers, top customers.
 *
 * Everything is plain data — no React, no DOM.
 */

/**
 * A single parsed CSV row: array of string cells aligned to the header columns.
 */
export type Row = readonly string[];

/**
 * A parsed sheet: header cells + rows.
 */
export type Sheet = {
  header: readonly string[];
  rows: readonly Row[];
};

/**
 * Canonical field we want to extract from the sheet.
 */
export type Field =
  | "date"
  | "invoiceNo"
  | "customer"
  | "item"
  | "qty"
  | "rate"
  | "amount"
  | "tax";

/**
 * A column mapping candidate with a confidence score.
 */
export type ColumnCandidate = {
  field: Field;
  columnIndex: number;
  header: string;
  confidence: number;
};

/**
 * Token set for fuzzy header matching. Lowercase, stripped of punctuation.
 */
function tokens(header: string): string[] {
  return header
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Fuzzy match a header to a canonical field. Returns a confidence 0..1.
 *
 * Strategy:
 *   - Exact (case-insensitive) token match -> high confidence.
 *   - Known aliases per field -> high confidence.
 *   - Substring / token overlap -> moderate confidence.
 *   - Length / shape cues (e.g. "qty" short, "rate" present) -> small bump.
 */
const ALIASES: Record<Field, string[]> = {
  date: ["date", "invoice date", "inv date", "bill date", "dated", "posting date", "txn date"],
  invoiceNo: ["invoice no", "invoice no.", "invoice number", "inv no", "inv #", "invoice", "inv", "bill no", "document no", "doc no"],
  customer: ["customer", "client", "buyer", "party", "name", "customer name", "bill to", "sold to"],
  item: ["item", "description", "product", "sku", "item name", "product name", "desc", "prod"],
  qty: ["qty", "quantity", "qty in units", "units", "qty (units)", "no. of units", "nos", "number of units"],
  rate: ["rate", "unit rate", "rate per unit", "price", "unit price", "mrp", "sale rate"],
  amount: ["amount", "total", "line amount", "net amount", "invoice amount", "billed amount", "amount (inr)", "total amount"],
  tax: ["tax", "gst", "cgst", "sgst", "igst", "tax amount", "gst amount", "taxable", "taxable value"],
};

function matchField(header: string, field: Field): number {
  const h = header.trim();
  if (h.length === 0) return 0;
  const hTokens = tokens(h);
  const aliases = ALIASES[field] || [];
  const aliasTokens: string[][] = aliases.map((a) => tokens(a));

  // Exact alias match (full header normalized) -> 0.95+.
  const normalized = h.toLowerCase();
  for (const alias of aliases) {
    if (normalized === alias) return 0.95;
  }

  // All header tokens appear in one alias token set (order-insensitive) -> high.
  for (const aliasSet of aliasTokens) {
    if (aliasSet.length > 0 && hTokens.every((t) => aliasSet.includes(t)) && hTokens.length >= aliasSet.length) {
      return Math.min(0.9, 0.6 + 0.05 * hTokens.length);
    }
  }

  // A distinctive single token match (e.g. "gst", "qty", "tax") -> moderate.
  function tokenToField(t: string): Field | undefined {
    switch (t) {
      case "gst":
      case "cgst":
      case "sgst":
      case "igst":
      case "tax":
        return "tax";
      case "qty":
      case "quantity":
      case "units":
        return "qty";
      case "rate":
      case "price":
        return "rate";
      case "amount":
      case "total":
        return "amount";
      case "customer":
      case "client":
      case "buyer":
        return "customer";
      case "item":
      case "product":
      case "description":
      case "desc":
      case "sku":
        return "item";
      case "invoice":
      case "inv":
      case "bill":
        return "invoiceNo";
      case "date":
        return "date";
      default:
        return undefined;
    }
  }
  for (const t of hTokens) {
    const mapped = tokenToField(t);
    if (mapped !== undefined && String(mapped) === String(field)) {
      // One distinctive token: confidence depends on how specific it is.
      // "gst"/"tax"/"cgst" are very specific -> 0.7. "amount"/"total" less so -> 0.55.
      if (mapped === "tax") return 0.72;
      if (mapped === "qty" || mapped === "rate") return 0.6;
      if (mapped === "amount") return 0.55;
      return 0.5;
    }
  }

  // Partial overlap: some alias tokens appear in the header -> low.
  let overlap = 0;
  for (const aliasSet of aliasTokens) {
    if (aliasSet.length === 0) continue;
    const hits = hTokens.filter((t) => aliasSet.includes(t)).length;
    if (hits > 0) overlap = Math.max(overlap, hits / aliasSet.length);
  }
  if (overlap > 0) {
    return Math.min(0.45, 0.2 + 0.25 * overlap);
  }

  return 0;
}

/**
 * Auto-map columns by scanning the header and scoring each column against each field.
 *
 * Returns one ColumnCandidate per field with the highest-confidence column.
 * Ties are broken by column order (leftmost wins for equal confidence).
 * A field is mapped only if its best confidence >= 0.35; otherwise the field is left unmapped (columnIndex = -1).
 */
export function autoMap(header: readonly string[]): ColumnCandidate[] {
  if (header.length === 0) return [];

  const byField: Record<Field, { columnIndex: number; confidence: number; header: string }> = {
    date: { columnIndex: -1, confidence: 0, header: "" },
    invoiceNo: { columnIndex: -1, confidence: 0, header: "" },
    customer: { columnIndex: -1, confidence: 0, header: "" },
    item: { columnIndex: -1, confidence: 0, header: "" },
    qty: { columnIndex: -1, confidence: 0, header: "" },
    rate: { columnIndex: -1, confidence: 0, header: "" },
    amount: { columnIndex: -1, confidence: 0, header: "" },
    tax: { columnIndex: -1, confidence: 0, header: "" },
  };

  for (let i = 0; i < header.length; i++) {
    const h = header[i];
    if (typeof h !== "string") continue;
    for (const field of Object.keys(byField) as Field[]) {
      const score = matchField(h, field);
      if (score > byField[field].confidence) {
        byField[field] = { columnIndex: i, confidence: score, header: h };
      }
    }
  }

  // Assign selected candidates; keep only those with confidence >= 0.35.
  return (Object.keys(byField) as Field[]).map((field) => {
    const best = byField[field];
    if (best.columnIndex < 0 || best.confidence < 0.35) {
      return { field, columnIndex: -1, header: "", confidence: best.confidence };
    }
    return { field, columnIndex: best.columnIndex, header: best.header, confidence: best.confidence };
  });
}

/**
 * User override: replace the auto mapping for a field with a chosen column index.
 */
export function applyOverride(
  mapping: readonly ColumnCandidate[],
  field: Field,
  columnIndex: number
): ColumnCandidate[] {
  if (columnIndex < 0 || columnIndex >= mapping.length) {
    throw new Error("applyOverride: columnIndex out of range");
  }
  const header = mapping[0] ? mapping[0].header : ""; // not used; we take header from the sheet
  return mapping.map((m) =>
    m.field === field ? { ...m, columnIndex, header: "", confidence: 1 } : m
  );
}

/**
 * Validation error on a row.
 */
export type ValidationError = {
  rowIndex: number; // 1-based (1 = first data row)
  field: Field | "row";
  message: string;
  /** Column index (0-based) if field-level. */
  columnIndex?: number;
};

/**
 * Validate a single data row against the mapped columns.
 *
 * Returns errors for missing required fields and obviously malformed numeric cells.
 */
export function validateRow(
  rowIndex: number,
  row: Row,
  mapping: readonly ColumnCandidate[]
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Required fields: we treat date, invoiceNo, customer, item, qty, rate, amount as required
  // for an import to proceed; tax is optional.
  const required: Field[] = ["date", "invoiceNo", "customer", "item", "qty", "rate", "amount"];

  for (const field of required) {
    const col = mapping.find((m) => m.field === field);
    if (!col || col.columnIndex < 0) {
      errors.push({ rowIndex, field, message: `Missing mapped column for "${field}"` });
      continue;
    }
    const cell = row[col.columnIndex];
    if (cell == null || String(cell).trim().length === 0) {
      errors.push({ rowIndex, field, message: `Empty value for "${field}"`, columnIndex: col.columnIndex });
    }
  }

  // Numeric sanity for qty, rate, amount, tax (when mapped).
  const numericFields: Field[] = ["qty", "rate", "amount", "tax"];
  for (const field of numericFields) {
    const col = mapping.find((m) => m.field === field);
    if (!col || col.columnIndex < 0) continue;
    const cell = row[col.columnIndex];
    if (cell == null) continue;
    const raw = String(cell).trim();
    if (raw.length === 0) continue;
    // Allow digits, decimal point, comma (as thousands separator), optional minus.
    const cleaned = raw.replace(/,/g, "").replace(/[^-\d.]/g, "");
    if (cleaned === "" || isNaN(Number(cleaned))) {
      errors.push({ rowIndex, field, message: `"${raw}" is not a valid number`, columnIndex: col.columnIndex });
    }
  }

  return errors;
}

/**
 * Validate the whole sheet. Returns all errors, indexed by row.
 */
export function validateRows(sheet: Sheet, mapping: readonly ColumnCandidate[]): ValidationError[] {
  const errors: ValidationError[] = [];
  for (let i = 0; i < sheet.rows.length; i++) {
    errors.push(...validateRow(i + 1, sheet.rows[i], mapping));
  }
  return errors;
}

/**
 * Parse a numeric string (with comma thousands separators and an optional decimal) to a float,
 * then convert to integer paise when the field is "amount"/"tax" and the value is in rupees.
 *
 * For "rate" and "qty" we return the raw number. For "amount"/"tax" we assume the cell
 * is in rupees and convert to paise (multiply by 100, rounded). This matches the demo
 * where uploaded CSVs carry rupee amounts.
 */
export function parseNumericCell(field: Field, raw: string): number {
  if (raw == null) return 0;
  const cleaned = String(raw).trim().replace(/,/g, "").replace(/[^-\d.]/g, "");
  if (cleaned === "" || isNaN(Number(cleaned))) return 0;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return 0;

  if (field === "amount" || field === "tax") {
    // Treat as rupees → paise, rounded to integer paise.
    return Math.round(value * 100);
  }
  // qty and rate: return as-is (qty in units or whatever unit the sheet uses; the builder
  // will convert to milli-units at the invoice-creation step). Keep as number for analysis.
  return value;
}

/**
 * Analysis result for an imported sheet (only from rows that pass validation).
 */
export type Analysis = {
  /** Total row count and count of valid rows. */
  totalRows: number;
  validRows: number;
  invalidRows: number;
  /** Total billed amount in paise across valid rows. */
  totalAmountPaise: number;
  /** Total taxable value in paise across valid rows (when tax field mapped and present). */
  totalTaxablePaise: number;
  /** Total tax in paise across valid rows. */
  totalTaxPaise: number;
  /** Top items by total amount (item -> { amountPaise, count }). */
  topItems: Array<{ item: string; amountPaise: number; count: number }>;
  /** Slow movers: items with the lowest total amount (bottom 5 by amount). */
  slowMovers: Array<{ item: string; amountPaise: number; count: number }>;
  /** Top customers by total amount (customer -> { amountPaise, count }). */
  topCustomers: Array<{ customer: string; amountPaise: number; count: number }>;
  /** A short plain-sentence summary built from the above. */
  summary: string;
};

/**
 * Analyse a validated sheet. Invalid rows are skipped; only valid rows contribute.
 *
 * Returns structured totals, top items, slow movers, top customers, and a plain-sentence summary.
 */
export function analyse(sheet: Sheet, mapping: readonly ColumnCandidate[], errors: readonly ValidationError[]): Analysis {
  const invalidRowIndices = new Set(errors.map((e) => e.rowIndex));
  const validRows: Row[] = [];
  for (let i = 0; i < sheet.rows.length; i++) {
    if (!invalidRowIndices.has(i + 1)) {
      validRows.push(sheet.rows[i]);
    }
  }

  const dateCol = mapping.find((m) => m.field === "date")?.columnIndex;
  const invoiceNoCol = mapping.find((m) => m.field === "invoiceNo")?.columnIndex;
  const customerCol = mapping.find((m) => m.field === "customer")?.columnIndex;
  const itemCol = mapping.find((m) => m.field === "item")?.columnIndex;
  const qtyCol = mapping.find((m) => m.field === "qty")?.columnIndex;
  const rateCol = mapping.find((m) => m.field === "rate")?.columnIndex;
  const amountCol = mapping.find((m) => m.field === "amount")?.columnIndex;
  const taxCol = mapping.find((m) => m.field === "tax")?.columnIndex;

  let totalAmountPaise = 0;
  let totalTaxablePaise = 0;
  let totalTaxPaise = 0;

  const itemTotals = new Map<string, { amountPaise: number; count: number }>();
  const customerTotals = new Map<string, { amountPaise: number; count: number }>();

  for (const row of validRows) {
    const amountRaw = amountCol !== undefined && amountCol >= 0 ? row[amountCol] : "";
    const amountPaise = parseNumericCell("amount", amountRaw);
    totalAmountPaise += amountPaise;

    const taxRaw = taxCol !== undefined && taxCol >= 0 ? row[taxCol] : "";
    const taxPaise = parseNumericCell("tax", taxRaw);
    totalTaxPaise += taxPaise;

    // taxable approx = amount - tax when both present; else amount.
    const taxable = amountPaise - taxPaise;
    totalTaxablePaise += taxable;

    const itemKey = itemCol !== undefined && itemCol >= 0 ? String(row[itemCol] ?? "").trim() : "";
    if (itemKey) {
      const entry = itemTotals.get(itemKey) ?? { amountPaise: 0, count: 0 };
      entry.amountPaise += amountPaise;
      entry.count += 1;
      itemTotals.set(itemKey, entry);
    }

    const customerKey = customerCol !== undefined && customerCol >= 0 ? String(row[customerCol] ?? "").trim() : "";
    if (customerKey) {
      const entry = customerTotals.get(customerKey) ?? { amountPaise: 0, count: 0 };
      entry.amountPaise += amountPaise;
      entry.count += 1;
      customerTotals.set(customerKey, entry);
    }
  }

  const topItems = [...itemTotals.entries()]
    .map(([item, v]) => ({ item, ...v }))
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .slice(0, 5);

  const slowMovers = [...itemTotals.entries()]
    .map(([item, v]) => ({ item, ...v }))
    .sort((a, b) => a.amountPaise - b.amountPaise)
    .slice(0, 5);

  const topCustomers = [...customerTotals.entries()]
    .map(([customer, v]) => ({ customer, ...v }))
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .slice(0, 5);

  const totalRows = sheet.rows.length;
  const validCount = validRows.length;
  const invalidCount = totalRows - validCount;

  const summary = buildSummary({
    totalRows,
    validCount,
    invalidCount,
    totalAmountPaise,
    totalTaxablePaise,
    totalTaxPaise,
    topItems,
    slowMovers,
    topCustomers,
  });

  return {
    totalRows,
    validRows: validCount,
    invalidRows: invalidCount,
    totalAmountPaise,
    totalTaxablePaise,
    totalTaxPaise,
    topItems,
    slowMovers,
    topCustomers,
    summary,
  };
}

/**
 * Build a plain-sentence analysis summary.
 */
function buildSummary(a: {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  totalAmountPaise: number;
  totalTaxablePaise: number;
  totalTaxPaise: number;
  topItems: Array<{ item: string; amountPaise: number; count: number }>;
  slowMovers: Array<{ item: string; amountPaise: number; count: number }>;
  topCustomers: Array<{ customer: string; amountPaise: number; count: number }>;
}): string {
  const INR = (paise: number) => {
    const rupees = paise / 100;
    return `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  };

  const lines: string[] = [];
  lines.push(`Read ${a.totalRows} rows; ${a.validCount} valid, ${a.invalidCount} with errors.`);
  if (a.validCount === 0) {
    lines.push("No valid rows to analyse.");
    return lines.join(" ");
  }
  lines.push(`Total billed: ${INR(a.totalAmountPaise)} across ${a.validCount} invoices.`);
  if (a.totalTaxPaise > 0) {
    lines.push(`Total tax: ${INR(a.totalTaxPaise)} (${INR(a.totalTaxablePaise)} taxable).`);
  }
  if (a.topItems.length > 0) {
    const top = a.topItems[0];
    lines.push(`Top item: ${top.item} at ${INR(top.amountPaise)} (${top.count} invoices).`);
  }
  if (a.slowMovers.length > 0) {
    const slow = a.slowMovers[0];
    lines.push(`Slowest mover: ${slow.item} at ${INR(slow.amountPaise)} (${slow.count} invoices).`);
  }
  if (a.topCustomers.length > 0) {
    const topC = a.topCustomers[0];
    lines.push(`Top customer: ${topC.customer} at ${INR(topC.amountPaise)} (${topC.count} invoices).`);
  }
  return lines.join(" ");
}
