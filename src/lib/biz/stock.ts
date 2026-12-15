/**
 * Stock helpers.
 *
 * - Quantities are integer milli-units (1000 mu = 1 unit). All quantities are integers.
 * - Movements are signed paise-equivalent quantity changes in milli-units (positive = in, negative = out).
 *   We store movement quantity in milli-units as an integer for simplicity; the caller
 *   decides the unit semantics (e.g. a sale of 112 units = 112000 mu out).
 *
 * stockOnHand: sum of movement quantities (in milli-units) for a product, by movement type,
 *              returning on-hand in milli-units.
 *
 * reorderStatus: compares onHand to reorder_point (in milli-units) and returns the status.
 *
 * draftReorder: builds a draft purchase order line for a product at its reorder_qty (in mu),
 *               with the supplier's lead time and unit cost (paise per unit).
 */

/**
 * A stock movement.
 */
export type Movement = {
  id: string;
  productId: string;
  /** Signed milli-units: positive = received, negative = issued. */
  qtyMilli: number;
  /** "in" | "out" | "adjustment". */
  kind: "in" | "out" | "adjustment";
  at: string; // ISO-ish timestamp or label
  note: string;
};

/**
 * Sum movements for a product to get on-hand milli-units.
 *
 * Only "in" and "out" movements count; "adjustment" movements are applied as-is
 * (they are also signed milli-units).
 */
export function stockOnHand(productId: string, movements: readonly Movement[]): number {
  let onHand = 0;
  for (const m of movements) {
    if (m.productId !== productId) continue;
    if (typeof m.qtyMilli !== "number" || !Number.isInteger(m.qtyMilli)) continue;
    onHand += m.qtyMilli;
  }
  return onHand;
}

/**
 * Reorder status for a product.
 *
 * onHand and reorderPoint are in milli-units (integers).
 * Returns "ok" | "low" | "reorder" where:
 *   - "ok": onHand > reorderPoint
 *   - "low": onHand is at or within 20% above reorderPoint (approaching)
 *   - "reorder": onHand <= reorderPoint
 */
export function reorderStatus(product: { reorderPointMilli: number }, onHandMilli: number): "ok" | "low" | "reorder" {
  if (!Number.isInteger(onHandMilli) || !Number.isInteger(product.reorderPointMilli)) {
    throw new Error("reorderStatus: onHandMilli and reorderPointMilli must be integers");
  }
  if (onHandMilli <= product.reorderPointMilli) return "reorder";
  const buffer = onHandMilli - product.reorderPointMilli;
  // low when buffer is less than 20% of the reorder point (i.e. close to the point)
  const threshold = Math.max(1, Math.round((product.reorderPointMilli * 20) / 100));
  if (buffer <= threshold) return "low";
  return "ok";
}

/**
 * Product record used by stock and reorder logic.
 */
export type Product = {
  id: string;
  sku: string;
  name: string;
  /** Milli-units (1000 mu = 1 unit). E.g. 4 days of cover * daily usage. */
  reorderPointMilli: number;
  /** Milli-units to reorder when triggered. */
  reorderQtyMilli: number;
  unitCostPaise: number; // paise per unit (integer)
  supplierId: string;
};

/**
 * Supplier record.
 */
export type Supplier = {
  id: string;
  name: string;
  /** Estimated lead time in days from PO approval to goods receipt. */
  leadDays: number;
  /** Note/contact for the reorder. */
  contactNote: string;
};

/**
 * Draft a purchase order line for a reorder.
 *
 * qty = product.reorderQtyMilli (in milli-units), converted to units for display.
 * Returns a PO line with quantity in milli-units and unit cost in paise.
 */
export function draftReorder(product: Product, supplier: Supplier): {
  productId: string;
  productSku: string;
  productName: string;
  qtyMilli: number;
  qtyUnits: number; // for display only (rounded)
  unitCostPaise: number;
  totalCostPaise: number; // qtyMilli/1000 * unitCostPaise, rounded half-up to paise
  supplierId: string;
  supplierName: string;
  leadDays: number;
  contactNote: string;
} {
  const qtyMilli = product.reorderQtyMilli;
  if (!Number.isInteger(qtyMilli) || qtyMilli <= 0) {
    throw new Error("draftReorder: product.reorderQtyMilli must be a positive integer milli-units");
  }
  const qtyUnits = Math.round(qtyMilli / 1000);
  const totalCostPaise = Math.round((qtyMilli / 1000) * product.unitCostPaise);
  return {
    productId: product.id,
    productSku: product.sku,
    productName: product.name,
    qtyMilli,
    qtyUnits,
    unitCostPaise: product.unitCostPaise,
    totalCostPaise,
    supplierId: supplier.id,
    supplierName: supplier.name,
    leadDays: supplier.leadDays,
    contactNote: supplier.contactNote,
  };
}
