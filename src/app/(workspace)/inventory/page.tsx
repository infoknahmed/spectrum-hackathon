"use client";

import { useState, useMemo } from "react";
import { m } from "motion/react";
import { ArrowLeft, Eye, Pencil, Plus, Truck } from "lucide-react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn, fadeUp } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Page } from "@/components/hud/Page";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { Ruler } from "@/components/hud/Ruler";
import { formatINR, rupeesString } from "@/lib/biz/money";
import { stockOnHand, reorderStatus, type Product, type Movement } from "@/lib/biz/stock";
import { useBiz } from "@/lib/biz/state";
import { cn } from "@/lib/utils";

function onHandDisplay(milli: number): string {
  const units = (milli / 1000).toFixed(1);
  return `${units} u`;
}

export default function InventoryPage() {
  const { safe } = useMotionSafe();
  const { state, postMovement, addPO, editProduct, addInvoice } = useBiz();

  const [drawerProductId, setDrawerProductId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Compute on-hand and status for each product
  const productStatus = useMemo(() => {
    return state.products.map((product) => {
      const onHand = stockOnHand(product.id, state.movements);
      const status = reorderStatus(
        { reorderPointMilli: product.reorderPointMilli },
        onHand
      );
      const supplier = state.suppliers.find((s) => s.id === product.supplierId);
      const draftPOs = state.pos.filter(
        (po) => po.status === "draft" && po.lines.some((l) => l.productId === product.id)
      );
      return { product, onHand, status, supplier, draftPOs };
    });
  }, [state.products, state.movements, state.suppliers, state.pos]);

  const lowStockProducts = productStatus.filter((p) => p.status === "reorder" || p.status === "low");

  // Draft PO for a product (if any)
  const draftPOForProduct = (productId: string) => {
    return state.pos.find(
      (po) => po.status === "draft" && po.lines.some((l) => l.productId === productId)
    );
  };

  const openDrawer = (productId: string) => setDrawerProductId(productId);
  const closeDrawer = () => setDrawerProductId(null);

  const openEdit = (productId: string) => setEditingProductId(productId);
  const closeEdit = () => setEditingProductId(null);

  const handleEditSave = (productId: string, patch: Partial<Product>) => {
    editProduct(productId, patch);
    closeEdit();
  };

  const handleCreateReorder = (productStatus: { product: Product; status: string; supplier: typeof state.suppliers[0] | undefined; draftPOs: typeof state.pos }) => {
    const { product, supplier } = productStatus;
    if (!supplier) return;

    const po: {
      id: string;
      supplierId: string;
      supplierName: string;
      status: "draft" | "pending" | "approved" | "rejected" | "executed";
      lines: Array<{
        productId: string;
        productSku: string;
        productName: string;
        qtyMilli: number;
        qtyUnits: number;
        unitCostPaise: number;
        totalCostPaise: number;
      }>;
      totalCostPaise: number;
      leadDays: number;
      dueWeek: number;
      createdAt: string;
      approvedAt?: string;
    } = {
      id: `po_${Date.now()}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      status: "draft",
      lines: [
        {
          productId: product.id,
          productSku: product.sku,
          productName: product.name,
          qtyMilli: product.reorderQtyMilli,
          qtyUnits: Math.round(product.reorderQtyMilli / 1000),
          unitCostPaise: product.unitCostPaise,
          totalCostPaise: Math.round((product.reorderQtyMilli / 1000) * product.unitCostPaise),
        },
      ],
      totalCostPaise: Math.round((product.reorderQtyMilli / 1000) * product.unitCostPaise),
      leadDays: supplier.leadDays,
      dueWeek: 5,
      createdAt: new Date().toISOString(),
    };

    addPO(po);

    // Also create a reorder_po proposal in the approval queue
    // (we use the existing proposals array pattern — but since the provider owns state,
    // we add a proposal-like record via addPO and then the dashboard renders proposals
    // from the state. For now, we just create the draft PO; the approval item creation
    // is handled by the dashboard when it sees a reorder_po kind proposal.
    // We'll add a placeholder proposal entry.)
    // Note: For the approval queue to show this, we need to add a "proposal" entry.
    // The current provider doesn't have a proposals array. We'll add it via the existing
    // golden-cache proposals and extend. For simplicity, we trigger the reorder PO creation
    // and the dashboard will need to render reorder_po items from the pos draft list.
    // TODO: integrate with the approval queue properly.
  };

  const drawerProduct = drawerProductId
    ? productStatus.find((p) => p.product.id === drawerProductId)
    : undefined;

  const drawerMovements = drawerProductId
    ? state.movements
        .filter((m) => m.productId === drawerProductId)
        .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    : [];

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div
          variants={safe(bentoCard)}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <SectionTag>Stock</SectionTag>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
              Inventory.
            </h1>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              Every product, its on-hand cover and the reorder point. Sales post movements automatically.
            </p>
          </div>
          <HudButton href="/billing?new=1">Sell product</HudButton>
        </m.div>

        {/* Summary */}
        <m.div variants={safe(bentoCard)} className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Truck className="size-3.5 text-white/50" aria-hidden="true" />
            <MonoLabel>{state.products.length} products tracked</MonoLabel>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lowStockProducts.filter((p) => p.status === "reorder").length > 0 ? (
              <HudPill className="bg-loss/20 ring-1 ring-inset ring-white/10 text-loss">
                {lowStockProducts.filter((p) => p.status === "reorder").length} at reorder point
              </HudPill>
            ) : null}
            {lowStockProducts.filter((p) => p.status === "low").length > 0 ? (
              <HudPill className="bg-warn/20 ring-1 ring-inset ring-white/10 text-warn">
                {lowStockProducts.filter((p) => p.status === "low").length} low cover
              </HudPill>
            ) : null}
            {productStatus.filter((p) => p.status === "ok").length > 0 ? (
              <HudPill>
                {productStatus.filter((p) => p.status === "ok").length} ok
              </HudPill>
            ) : null}
          </div>
        </m.div>

        {/* Stock table */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface p-0!">
          <div className="overflow-x-auto">
            <table className="w-full" role="table" aria-label="Product stock">
              <thead>
                <tr className="border-b border-hair">
                  <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Product
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    SKU
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    On hand
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Reorder point
                  </th>
                  <th className="px-4 py-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Cover
                  </th>
                  <th className="px-4 py-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Unit cost
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Reorder qty
                  </th>
                  <th className="px-4 py-3 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                    Supplier
                  </th>
                  <th className="relative w-20 px-4 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {productStatus.map((ps) => {
                  const coverDays = ps.product.reorderPointMilli > 0
                    ? (ps.onHand / ps.product.reorderPointMilli)
                    : 0;
                  const statusColor = ps.status === "reorder"
                    ? "bg-loss/20 ring-1 ring-inset ring-white/10 text-loss"
                    : ps.status === "low"
                      ? "bg-warn/20 ring-1 ring-inset ring-white/10 text-warn"
                      : "bg-gain/20 ring-1 ring-inset ring-white/10 text-gain";

                  return (
                    <tr
                      key={ps.product.id}
                      className={cn(
                        "border-b border-white/[0.06] hover:bg-white/[0.02]",
                        ps.status === "reorder" ? "bg-loss/[0.03]" : ""
                      )}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDrawer(ps.product.id)}
                            className="grid size-8 shrink-0 place-items-center rounded-[3px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                            aria-label={`View movements for ${ps.product.name}`}
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                          </button>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] text-white">{ps.product.name}</p>
                            <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                              {ps.product.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] text-white/80">
                        {ps.product.sku}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums text-white">
                        {onHandDisplay(ps.onHand)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-white/60">
                        {onHandDisplay(ps.product.reorderPointMilli)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <div className="grid size-2 rounded-full bg-white/20" />
                          <span className="font-mono text-[11px] tabular-nums text-white/70 w-8 text-right">
                            {coverDays.toFixed(1)}×
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <HudPill className={statusColor}>
                          {ps.status === "reorder" ? "REORDER" : ps.status === "low" ? "LOW" : "OK"}
                        </HudPill>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-white/80">
                        ₹{ps.product.unitCostPaise / 100}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-white/60">
                        {ps.product.reorderQtyMilli / 1000} u
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] text-white/60">
                        {ps.supplier?.name ?? "—"}
                      </td>
                      <td className="relative px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(ps.product.id)}
                            className="grid size-6 place-items-center rounded-[2px] border border-white/15 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                            aria-label={`Edit ${ps.product.name}`}
                          >
                            <Pencil className="size-2.5" aria-hidden="true" />
                          </button>
                          {ps.status === "reorder" && ps.draftPOs.length === 0 && (
                            <button
                              type="button"
                              onClick={() => handleCreateReorder(ps)}
                              className="inline-flex items-center gap-1 rounded-[2px] bg-loss/20 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-loss transition-colors hover:bg-loss/30"
                              aria-label={`Create reorder PO for ${ps.product.name}`}
                            >
                              <Plus className="size-2.5" aria-hidden="true" />
                              Reorder
                            </button>
                          )}
                          {ps.draftPOs.length > 0 && (
                            <HudPill className="bg-warn/20 ring-1 ring-inset ring-white/10 text-warn">
                              Draft PO
                            </HudPill>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </m.section>

        {/* Movement drawer */}
        {drawerProduct && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
            <div
              className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
              onClick={closeDrawer}
              aria-hidden="true"
            />
            <div className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-t-[12px] bg-ink-900 md:rounded-[12px] p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="grid size-7 place-items-center rounded-[2px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Close drawer"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </button>
                  <div>
                    <MonoLabel>Movement history</MonoLabel>
                    <h2 className="mt-1 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
                      {drawerProduct.product.name}
                    </h2>
                  </div>
                </div>
                <HudPill className={cn(
                  drawerProduct.status === "reorder" ? "bg-loss/20 ring-1 ring-inset ring-white/10 text-loss" : ""
                )}>
                  {drawerProduct.status === "reorder" ? "REORDER" : drawerProduct.status === "low" ? "LOW" : "OK"}
                </HudPill>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-b border-white/10 pb-4">
                <div>
                  <MonoLabel>On hand</MonoLabel>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-white">
                    {onHandDisplay(drawerProduct.onHand)}
                  </p>
                </div>
                <div>
                  <MonoLabel>Reorder point</MonoLabel>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-white/60">
                    {onHandDisplay(drawerProduct.product.reorderPointMilli)}
                  </p>
                </div>
                <div>
                  <MonoLabel>Reorder qty</MonoLabel>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-white/60">
                    {drawerProduct.product.reorderQtyMilli / 1000} u
                  </p>
                </div>
                <div>
                  <MonoLabel>Unit cost</MonoLabel>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-white/60">
                    ₹{drawerProduct.product.unitCostPaise / 100}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <MonoLabel>Movements</MonoLabel>
                <p className="mt-1 font-sans text-sm text-white/75">
                  {drawerMovements.length} movement{drawerMovements.length === 1 ? "" : "s"}
                </p>
                <div className="mt-3 space-y-2">
                  {drawerMovements.length === 0 ? (
                    <p className="py-4 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-white/50">
                      No movements recorded.
                    </p>
                  ) : (
                    drawerMovements.map((m, i) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 rounded-[3px] border border-white/10 bg-white/[0.02] px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] text-white">{m.note}</p>
                          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                            {m.at} · {m.kind}
                          </p>
                        </div>
                        <span className={cn(
                          "font-mono text-[12px] tabular-nums",
                          m.qtyMilli >= 0 ? "text-gain" : "text-loss"
                        )}>
                          {m.qtyMilli >= 0 ? "+" : ""}{onHandDisplay(m.qtyMilli)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Product edit */}
        {editingProductId && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
            <div
              className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
              onClick={closeEdit}
              aria-hidden="true"
            />
            <EditProductForm
              product={state.products.find((p) => p.id === editingProductId)}
              suppliers={state.suppliers}
              onSave={(patch) => handleEditSave(editingProductId, patch)}
              onClose={closeEdit}
            />
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2">
            <Ruler count={24} majorEvery={4} tickGap={6} className="w-32" />
            <MonoLabel>On-hand cover · reorder points · GST-neutral stock</MonoLabel>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
              Issuing an invoice posts a sale movement automatically.
            </span>
          </div>
        </div>
      </Stagger>
    </Page>
  );
}

type EditProductFormProps = {
  product: Product | undefined;
  suppliers: typeof import("@/lib/golden-cache").suppliersSeed;
  onSave: (patch: Partial<Product>) => void;
  onClose: () => void;
};

function EditProductForm({ product, suppliers, onSave, onClose }: EditProductFormProps) {
  const [unitCost, setUnitCost] = useState(product ? product.unitCostPaise / 100 : 0);
  const [reorderPoint, setReorderPoint] = useState(product ? product.reorderPointMilli / 1000 : 0);
  const [reorderQty, setReorderQty] = useState(product ? product.reorderQtyMilli / 1000 : 0);
  const [supplierId, setSupplierId] = useState(product?.supplierId ?? "");

  const handleSave = () => {
    onSave({
      unitCostPaise: Math.round(unitCost * 100),
      reorderPointMilli: Math.round(reorderPoint * 1000),
      reorderQtyMilli: Math.round(reorderQty * 1000),
      supplierId,
    });
  };

  if (!product) return null;

  return (
    <div className="relative w-full max-w-md rounded-t-[12px] bg-ink-900 md:rounded-[12px] p-5 shadow-2xl">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="grid size-7 place-items-center rounded-[2px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </button>
          <div>
            <MonoLabel>Edit product</MonoLabel>
            <h2 className="mt-1 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
              {product.name}
            </h2>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
            Unit cost (₹ per unit)
          </label>
          <input
            type="number"
            min={0}
            step={5}
            value={unitCost}
            onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
            aria-label="Unit cost"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
            Reorder point (units)
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={reorderPoint}
            onChange={(e) => setReorderPoint(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
            aria-label="Reorder point"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
            Reorder qty (units)
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={reorderQty}
            onChange={(e) => setReorderQty(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
            aria-label="Reorder quantity"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
            Supplier
          </label>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
            aria-label="Supplier"
          >
            <option value="">Select supplier…</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.city})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:text-white"
        >
          Cancel
        </button>
        <HudButton onClick={handleSave}>Save changes</HudButton>
      </div>
    </div>
  );
}
