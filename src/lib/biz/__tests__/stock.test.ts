import { describe, it } from "node:test";
import assert from "node:assert";
import {
  stockOnHand,
  reorderStatus,
  draftReorder,
  type Movement,
  type Product,
  type Supplier,
} from "../stock.ts";

describe("stock.ts — stockOnHand", () => {
  const movements: Movement[] = [
    { id: "m1", productId: "p1", qtyMilli: 100000, kind: "in", at: "day 1", note: "PO receipt" },
    { id: "m2", productId: "p1", qtyMilli: -20000, kind: "out", at: "day 2", note: "sale" },
    { id: "m3", productId: "p2", qtyMilli: 50000, kind: "in", at: "day 1", note: "other product" },
    { id: "m4", productId: "p1", qtyMilli: -5000, kind: "out", at: "day 3", note: "another sale" },
    { id: "m5", productId: "p1", qtyMilli: 0, kind: "adjustment", at: "day 4", note: "no-op" },
  ];

  it("sums in/out for the product", () => {
    assert.strictEqual(stockOnHand("p1", movements), 75000);
  });

  it("ignores other products", () => {
    assert.strictEqual(stockOnHand("p2", movements), 50000);
  });

  it("ignores non-integer qtyMilli safely", () => {
    const bad: Movement[] = [{ id: "bad", productId: "p1", qtyMilli: 1.5, kind: "in", at: "x", note: "x" }];
    assert.strictEqual(stockOnHand("p1", bad), 0);
  });

  it("empty movements returns 0", () => {
    assert.strictEqual(stockOnHand("p99", []), 0);
  });
});

describe("stock.ts — reorderStatus", () => {
  it("reorder when onHand <= reorderPoint", () => {
    const product = { reorderPointMilli: 50000 };
    assert.strictEqual(reorderStatus(product, 50000), "reorder");
    assert.strictEqual(reorderStatus(product, 40000), "reorder");
    assert.strictEqual(reorderStatus(product, 0), "reorder");
  });

  it("low when within 20% buffer above reorder point", () => {
    const product = { reorderPointMilli: 100000 };
    assert.strictEqual(reorderStatus(product, 100001), "low");
    assert.strictEqual(reorderStatus(product, 120000), "low");
    assert.strictEqual(reorderStatus(product, 120001), "ok");
  });

  it("ok when well above reorder point", () => {
    const product = { reorderPointMilli: 100000 };
    assert.strictEqual(reorderStatus(product, 200000), "ok");
  });

  it("handles small reorder point with min threshold 1", () => {
    const product = { reorderPointMilli: 1000 };
    // threshold = max(1, round(1000*20/100)) = max(1, 200) = 200; buffer 20 <= 200 => low
    assert.strictEqual(reorderStatus(product, 1020), "low");
    // buffer 21 <= 200 => still low
    assert.strictEqual(reorderStatus(product, 1021), "low");
    // buffer 201 > 200 => ok
    assert.strictEqual(reorderStatus(product, 1201), "ok");
    assert.strictEqual(reorderStatus(product, 1202), "ok");
  });
});

describe("stock.ts — draftReorder", () => {
  const product: Product = {
    id: "p1",
    sku: "CU-1.5",
    name: "Copper Wire 1.5sqmm",
    reorderPointMilli: 40000,
    reorderQtyMilli: 112000,
    unitCostPaise: 35000,
    supplierId: "s1",
  };
  const supplier: Supplier = {
    id: "s1",
    name: "Bharat Electricals",
    leadDays: 4,
    contactNote: "Rohit Mehra · Key Accounts",
  };

  it("qtyMilli equals reorder_qty (reorderQtyMilli)", () => {
    const draft = draftReorder(product, supplier);
    assert.strictEqual(draft.qtyMilli, product.reorderQtyMilli);
    assert.strictEqual(draft.qtyMilli, 112000);
  });

  it("converts qtyMilli to units for display", () => {
    const draft = draftReorder(product, supplier);
    assert.strictEqual(draft.qtyUnits, 112);
  });

  it("totalCostPaise = qtyMilli/1000 * unitCostPaise rounded half-up", () => {
    const draft = draftReorder(product, supplier);
    assert.strictEqual(draft.totalCostPaise, 3_920_000);
    assert.strictEqual(draft.unitCostPaise, 35000);
  });

  it("propagates supplier fields", () => {
    const draft = draftReorder(product, supplier);
    assert.strictEqual(draft.supplierId, "s1");
    assert.strictEqual(draft.supplierName, "Bharat Electricals");
    assert.strictEqual(draft.leadDays, 4);
    assert.strictEqual(draft.contactNote, "Rohit Mehra · Key Accounts");
  });

  it("rejects non-positive reorderQtyMilli", () => {
    const bad: Product = { ...product, reorderQtyMilli: 0 };
    assert.throws(() => draftReorder(bad, supplier));
    const bad2: Product = { ...product, reorderQtyMilli: -1000 };
    assert.throws(() => draftReorder(bad2, supplier));
  });
});
