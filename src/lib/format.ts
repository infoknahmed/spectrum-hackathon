const PAISE_PER_RUPEE = 100;

export function paiseToLakh(paise: number): number {
  return paise / (PAISE_PER_RUPEE * 100_000);
}

/** Splits a number into its integer and two-decimal parts for muted rendering. */
export function splitNumber(value: number, fractionDigits = 2): { integer: string; fraction: string } {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toFixed(fractionDigits);
  const [integer, fraction = ""] = fixed.split(".");
  return {
    integer: Number(integer).toLocaleString("en-IN"),
    fraction,
  };
}

/** Formats integer paise as an Indian lakh figure, e.g. 6500000 -> "65.00L". */
export function formatLakh(paise: number, digits = 2): string {
  return `${paiseToLakh(paise).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}L`;
}

export function formatCompactLakh(paise: number): string {
  const lakh = paiseToLakh(paise);
  const abs = Math.abs(lakh);
  if (abs >= 100) return `₹${Math.round(lakh)}L`;
  return `₹${lakh.toFixed(abs >= 10 ? 0 : 1)}L`;
}

export function formatPaise(paise: number): string {
  const rupees = paise / PAISE_PER_RUPEE;
  return `₹${rupees.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}
