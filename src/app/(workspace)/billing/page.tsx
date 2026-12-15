"use client";

import Link from "next/link";
import { m } from "motion/react";
import { Plus, FileText } from "lucide-react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Page } from "@/components/hud/Page";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { formatINR } from "@/lib/biz/money";
import { useBiz } from "@/lib/biz/state";
import { cn } from "@/lib/utils";

export default function BillingPage() {
  const { safe } = useMotionSafe();
  const { state } = useBiz();
  const issuedInvoices = state.invoices.filter((inv) => inv.status === "issued" || inv.status === "paid");

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div
          variants={safe(bentoCard)}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <SectionTag>Sales</SectionTag>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
              Billing.
            </h1>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              Issue tax invoices, watch the GST split and send a UPI link for the balance.
            </p>
          </div>
          <HudButton href="/billing?new=1">New invoice</HudButton>
        </m.div>

        <m.div variants={safe(bentoCard)} className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="size-3.5 text-white/50" aria-hidden="true" />
            <MonoLabel>{issuedInvoices.length} issued invoices</MonoLabel>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {issuedInvoices.length > 0 ? (
              <HudPill>
                {formatINR(issuedInvoices.reduce((s, inv) => s + inv.totals.grandTotalPaise, 0))}
              </HudPill>
            ) : (
              <HudPill>₹0.00</HudPill>
            )}
          </div>
        </m.div>

        {issuedInvoices.length === 0 ? (
          <m.div
            variants={safe(eventIn)}
            initial="hidden"
            animate="show"
            className="card-surface"
          >
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <div className="grid size-10 rounded-full border border-white/10 bg-white/[0.02]">
                <FileText className="size-5 text-white/40" aria-hidden="true" />
              </div>
              <p className="font-sans text-sm text-white/75">
                No invoices issued yet.
              </p>
              <Link
                href="/billing?new=1"
                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 transition-colors hover:text-white"
              >
                <Plus className="size-3" aria-hidden="true" />
                Create the first invoice
              </Link>
            </div>
          </m.div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {issuedInvoices.map((invoice, i) => (
              <m.article
                key={invoice.id}
                variants={safe(eventIn)}
                initial="hidden"
                animate="show"
                className="card-surface"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <MonoLabel>{invoice.invoiceNo}</MonoLabel>
                    <p className="mt-1 truncate text-[13px] font-medium text-white">
                      {invoice.customerName}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                      {invoice.date}
                    </p>
                  </div>
                  <HudPill className={cn(invoice.status === "paid" ? "bg-gain/20 ring-1 ring-inset ring-white/10" : "")}>
                    {invoice.status}
                  </HudPill>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-[13px] tabular-nums text-white">
                    {formatINR(invoice.totals.grandTotalPaise)}
                  </span>
                  {invoice.paidPaise > 0 ? (
                    <span className="font-mono text-[11px] tabular-nums text-gain">
                      {formatINR(invoice.paidPaise)} paid
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] tabular-nums text-loss">
                      {formatINR(invoice.totals.grandTotalPaise - invoice.paidPaise)} due
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    {invoice.lines.length} line{invoice.lines.length === 1 ? "" : "s"}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    · {invoice.supplyKind === "intra" ? "Intra-state" : "Inter-state"}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    · {invoice.totals.cgstPaise + invoice.totals.sgstPaise > 0 ? `${invoice.totals.cgstPaise / 100 + invoice.totals.sgstPaise / 100 | 0} CGST+SGST` : `${invoice.totals.igstPaise / 100 | 0} IGST`}
                  </span>
                </div>

                <Link
                  href={`/billing/${invoice.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 self-start font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 opacity-0 translate-y-1 transition-[opacity,transform] duration-[120ms] group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:translate-y-0 hover:text-white"
                >
                  View · print · UPI
                  <Plus className="size-3" aria-hidden="true" />
                </Link>
              </m.article>
            ))}
          </div>
        )}
      </Stagger>
    </Page>
  );
}
