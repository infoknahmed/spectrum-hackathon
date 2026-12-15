"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn, fadeUp, pillIn } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Page } from "@/components/hud/Page";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { Ruler } from "@/components/hud/Ruler";
import { formatINR, rupeesString } from "@/lib/biz/money";
import { lineTaxable, lineGst, invoiceTotals, type computeInvoice } from "@/lib/biz/gst";
import { formatInvoiceNumber, nextSeqFor } from "@/lib/biz/invoiceNumber";
import { useBiz } from "@/lib/biz/state";
import { cn } from "@/lib/utils";

const BUSINESS_STATE_CODE = "MH"; // business is in Maharashtra

function rupeeDisplay(paise: number): string {
  return rupeesString(paise);
}

export default function NewInvoicePage() {
  const { safe } = useMotionSafe();
  const { state, addInvoice, postMovement, setNextInvoiceSeq } = useBiz();

  const [customerId, setCustomerId] = useState<string>(state.customers[0]?.id ?? "");
  const [lines, setLines] = useState<Array<{
    productId: string;
    productName: string;
    productSku: string;
    qtyUnits: number;
    ratePaise: number;
    discountPaise: number;
  }>>([]);
  const [showPreview, setShowPreview] = useState(false);

  const selectedCustomer = state.customers.find((c) => c.id === customerId);

  // Supply kind: intra if customer state == business state, else inter.
  const supplyKind = selectedCustomer && selectedCustomer.stateCode === BUSINESS_STATE_CODE
    ? ("intra" as const)
    : ("inter" as const);

  // Compute line gst for preview
  const computeLines = useMemo(() => {
    return lines.map((line) => {
      const qtyMilli = line.qtyUnits * 1000;
      const taxable = lineTaxable(qtyMilli, line.ratePaise, line.discountPaise);
      const gst = lineGst(supplyKind, 1800, taxable);
      return { ...line, qtyMilli, taxable, cgst: gst.cgst, sgst: gst.sgst, igst: gst.igst };
    });
  }, [lines, supplyKind]);

  const totals = useMemo(() => {
    if (computeLines.length === 0) return null;
    return invoiceTotals(computeLines.map((l) => ({
      taxable: l.taxable,
      cgst: l.cgst,
      sgst: l.sgst,
      igst: l.igst,
    })));
  }, [computeLines]);

  // Invoice number preview
  const invoiceNumbers = state.invoices
    .filter((inv) => inv.invoiceNo.startsWith("INV/"))
    .map((inv) => inv.invoiceNo);
  const nextSeq = nextSeqFor(invoiceNumbers);
  const fy = "26";
  const previewNumber = formatInvoiceNumber("INV", fy, nextSeq, 4);

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        productId: "",
        productName: "",
        productSku: "",
        qtyUnits: 1,
        ratePaise: 0,
        discountPaise: 0,
      },
    ]);
  };

  const updateLine = (i: number, patch: Partial<typeof lines[0]>) => {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  };

  const removeLine = (i: number) => {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  };

  const selectedProducts = state.products;

  const handleSave = () => {
    if (!selectedCustomer || computeLines.length === 0 || !totals) return;

    // Use the next sequence and increment it.
    const seq = nextSeq;
    const invoiceNo = formatInvoiceNumber("INV", fy, seq, 4);
    setNextInvoiceSeq(seq + 1);

    const invoice: {
      id: string;
      invoiceNo: string;
      customerId: string;
      customerName: string;
      date: string;
      supplyKind: "intra" | "inter";
      lines: Array<{
        productSku: string;
        productName: string;
        qtyMilli: number;
        qtyUnits: number;
        ratePaise: number;
        discountPaise: number;
        taxablePaise: number;
        cgst: number;
        sgst: number;
        igst: number;
      }>;
      totals: {
        taxablePaise: number;
        cgstPaise: number;
        sgstPaise: number;
        igstPaise: number;
        roundOffPaise: number;
        grandTotalPaise: number;
      };
      status: string;
      paidPaise: number;
      dueDate: string;
    } = {
      id: `inv_${Date.now()}`,
      invoiceNo,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      date: new Date().toISOString().slice(0, 10),
      supplyKind,
      lines: computeLines.map((l) => ({
        productSku: l.productSku,
        productName: l.productName,
        qtyMilli: l.qtyMilli,
        qtyUnits: l.qtyUnits,
        ratePaise: l.ratePaise,
        discountPaise: l.discountPaise,
        taxablePaise: l.taxable,
        cgst: l.cgst,
        sgst: l.sgst,
        igst: l.igst,
      })),
      totals: {
        taxablePaise: totals.taxableTotal,
        cgstPaise: totals.cgstTotal,
        sgstPaise: totals.sgstTotal,
        igstPaise: totals.igstTotal,
        roundOffPaise: totals.roundOff,
        grandTotalPaise: totals.grandTotal,
      },
      status: "issued",
      paidPaise: 0,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    };

    addInvoice(invoice);

    // Post sale movements for each line (qtyMilli out).
    for (const line of computeLines) {
      postMovement({
        id: `mov_${Date.now()}_${line.productSku}`,
        productId: line.productId,
        qtyMilli: -line.qtyMilli, // sale = out
        kind: "out",
        at: invoice.date,
        note: `Sale ${invoiceNo} — ${line.productName}`,
      });
    }

    // Navigate to the invoice view.
    window.location.href = `/billing/${invoice.id}`;
  };

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div
          variants={safe(bentoCard)}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <Link
              href="/billing"
              className="grid size-8 place-items-center rounded-[3px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Back to billing"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
            </Link>
            <div>
              <MonoLabel>New invoice</MonoLabel>
              <h1 className="mt-1 font-display text-[clamp(1.5rem,2vw,1.75rem)] leading-tight tracking-[-0.01em]">
                Issue a tax invoice
              </h1>
            </div>
          </div>
          <HudPill>{previewNumber}</HudPill>
        </m.div>

        {/* Customer select */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
          <MonoLabel>Customer</MonoLabel>
          <div className="mt-3 flex flex-col gap-2">
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="h-10 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[13px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
              aria-label="Select customer"
            >
              <option value="">Choose a customer…</option>
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.city}, {c.state} ({c.stateCode})
                </option>
              ))}
            </select>
            {selectedCustomer && (
              <div className="flex flex-wrap items-center gap-3 rounded-[3px] border border-white/10 bg-white/[0.02] px-3 py-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                  GSTIN {selectedCustomer.gstin}
                </span>
                <HudPill className={cn(
                  supplyKind === "intra" ? "bg-gain/20" : "bg-loss/20",
                  "ring-1 ring-inset ring-white/10"
                )}>
                  {supplyKind === "intra" ? "Intra-state (CGST + SGST)" : "Inter-state (IGST)"}
                </HudPill>
              </div>
            )}
          </div>
        </m.section>

        {/* Line editor */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
          <MonoLabel>Invoice lines</MonoLabel>
          <div className="mt-3 space-y-3">
            {lines.map((line, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-[3px] border border-white/10 bg-white/[0.02] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Line {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLine(i)}
                    className="grid size-6 place-items-center rounded-[2px] border border-white/15 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Remove line"
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      Product (SKU)
                    </label>
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const product = state.products.find((p) => p.id === e.target.value);
                        updateLine(i, {
                          productId: e.target.value,
                          productName: product?.name ?? "",
                          productSku: product?.sku ?? "",
                          ratePaise: product ? product.unitCostPaise : 0,
                        });
                      }}
                      className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-2 font-mono text-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                      aria-label={`Product for line ${i + 1}`}
                    >
                      <option value="">Select product…</option>
                      {selectedProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name} (HSN {p.hsn}, ₹{p.unitCostPaise / 100} / unit)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      Quantity (units)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={line.qtyUnits}
                      onChange={(e) => updateLine(i, { qtyUnits: Math.max(0, Number(e.target.value) || 0) })}
                      className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-2 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                      aria-label={`Quantity for line ${i + 1}`}
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      Rate (₹ per unit)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={line.ratePaise > 0 ? line.ratePaise / 100 : 0}
                      onChange={(e) => updateLine(i, { ratePaise: Math.round((Number(e.target.value) || 0) * 100) })}
                      className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-2 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                      aria-label={`Rate for line ${i + 1}`}
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      Discount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={line.discountPaise > 0 ? line.discountPaise / 100 : 0}
                      onChange={(e) => updateLine(i, { discountPaise: Math.round((Number(e.target.value) || 0) * 100) })}
                      className="mt-1 h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-2 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                      aria-label={`Discount for line ${i + 1}`}
                    />
                  </div>
                </div>

                {line.productName && computeLines[i] && (
                  <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-white/10 pt-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">HSN</span>
                      <span className="font-mono text-[12px] text-white/80">
                        {selectedProducts.find((p) => p.id === line.productId)?.hsn ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Taxable</span>
                      <span className="font-mono text-[12px] tabular-nums text-white">
                        {rupeeDisplay(computeLines[i].taxable)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                        {supplyKind === "intra" ? "CGST" : "IGST"}
                      </span>
                      <span className="font-mono text-[12px] tabular-nums text-white">
                        {rupeeDisplay(supplyKind === "intra" ? computeLines[i].cgst : computeLines[i].igst)}
                      </span>
                    </div>
                    {supplyKind === "intra" && (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">SGST</span>
                        <span className="font-mono text-[12px] tabular-nums text-white">
                          {rupeeDisplay(computeLines[i].sgst)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-dashed border-white/20 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60 transition-colors hover:border-white/40 hover:text-white"
            >
              <Plus className="size-3" aria-hidden="true" />
              Add line
            </button>
          </div>
        </m.section>

        {/* Totals preview */}
        {totals && (
          <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
            <MonoLabel>GST breakdown</MonoLabel>
            <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
              {computeLines.map((line, i) => (
                <div key={i} className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-[12px] text-white/75">
                    {line.productName} · {line.qtyUnits} × ₹{line.ratePaise / 100}
                  </span>
                  <span className="font-mono text-[12px] tabular-nums text-white/60 w-20 text-right">
                    {rupeeDisplay(line.taxable)}
                  </span>
                  {supplyKind === "intra" ? (
                    <>
                      <span className="font-mono text-[12px] tabular-nums text-gain w-20 text-right">
                        {rupeeDisplay(line.cgst)}
                      </span>
                      <span className="font-mono text-[12px] tabular-nums text-gain w-20 text-right">
                        {rupeeDisplay(line.sgst)}
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-[12px] tabular-nums text-loss w-20 text-right">
                      {rupeeDisplay(line.igst)}
                    </span>
                  )}
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Taxable value
                  </span>
                  <span className="font-mono text-[13px] tabular-nums text-white">
                    {rupeeDisplay(totals.taxableTotal)}
                  </span>
                  {supplyKind === "intra" ? (
                    <>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">CGST</span>
                      <span className="font-mono text-[13px] tabular-nums text-gain">
                        {rupeeDisplay(totals.cgstTotal)}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">SGST</span>
                      <span className="font-mono text-[13px] tabular-nums text-gain">
                        {rupeeDisplay(totals.sgstTotal)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">IGST</span>
                      <span className="font-mono text-[13px] tabular-nums text-loss">
                        {rupeeDisplay(totals.igstTotal)}
                      </span>
                    </>
                  )}
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Round-off</span>
                  <span className={cn(
                    "font-mono text-[13px] tabular-nums",
                    totals.roundOff >= 0 ? "text-gain" : "text-loss"
                  )}>
                    {rupeeDisplay(totals.roundOff)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Grand total</span>
                  <span className="font-mono text-[15px] tabular-nums text-white font-medium">
                    {rupeeDisplay(totals.grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </m.section>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2">
            <Ruler count={12} majorEvery={3} tickGap={6} className="w-24" />
            <MonoLabel>18% GST · FY26 · intra/inter as per customer state</MonoLabel>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/billing" className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:text-white">
              Cancel
            </Link>
            <HudButton
              onClick={handleSave}
              disabled={!selectedCustomer || computeLines.length === 0}
            >
              Save as issued
            </HudButton>
          </div>
        </div>
      </Stagger>
    </Page>
  );
}
