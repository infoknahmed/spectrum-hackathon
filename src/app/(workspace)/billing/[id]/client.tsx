"use client";

import { useMemo } from "react";
import { m } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Check, ExternalLink } from "lucide-react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { formatINR, rupeesString } from "@/lib/biz/money";
import { buildUpiLink } from "@/lib/biz/upi";
import { useBiz } from "@/lib/biz/state";
import { cn } from "@/lib/utils";

type Props = { id: string };

export function InvoiceViewClient({ id }: Props) {
  const { safe } = useMotionSafe();
  const { state } = useBiz();

  const invoice = state.invoices.find((inv) => inv.id === id);

  const duePaise = useMemo(() => {
    if (!invoice) return 0;
    return Math.max(0, invoice.totals.grandTotalPaise - invoice.paidPaise);
  }, [invoice]);

  const upiLink = useMemo(() => {
    if (!invoice || duePaise <= 0) return null;
    const vpa = "opspilot@oksbi";
    const name = invoice.customerName;
    const note = `Invoice ${invoice.invoiceNo} · ${invoice.date}`;
    return buildUpiLink({ vpa, name, paise: duePaise, note });
  }, [invoice, duePaise]);

  const upiAmount = useMemo(() => {
    if (!invoice || duePaise <= 0) return null;
    return rupeesString(duePaise);
  }, [invoice, duePaise]);

  if (!invoice) {
    return (
      <Stagger className="space-y-4">
        <m.div variants={safe(bentoCard)} className="card-surface">
          <MonoLabel>Invoice not found</MonoLabel>
          <p className="mt-3 font-sans text-sm text-white/75">
            This invoice does not exist or has been removed.
          </p>
          <HudButton href="/billing">Back to billing</HudButton>
        </m.div>
      </Stagger>
    );
  }

  const statusColor = invoice.status === "paid"
    ? "bg-gain/20 ring-1 ring-inset ring-white/10 text-gain"
    : "bg-loss/20 ring-1 ring-inset ring-white/10 text-loss";

  return (
    <Stagger className="space-y-4">
      {/* Header */}
      <m.div
        variants={safe(bentoCard)}
        className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <HudButton href="/billing">Back</HudButton>
          <div>
            <MonoLabel>Invoice</MonoLabel>
            <h1 className="mt-1 font-display text-[clamp(1.5rem,2vw,1.75rem)] leading-tight tracking-[-0.01em]">
              {invoice.invoiceNo}
            </h1>
          </div>
        </div>
        <HudPill className={statusColor}>{invoice.status}</HudPill>
      </m.div>

      {/* Invoice header details */}
      <m.section variants={safe(eventIn)} initial="hidden" animate="show" className="card-surface">
        <h2 className="mt-1 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em]">
          {invoice.customerName}
        </h2>
        <dl className="mt-2 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">Date</dt>
            <dd className="mt-1 font-mono text-[12px] text-white">{invoice.date}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">Supply type</dt>
            <dd className="mt-1 font-mono text-[12px] text-white">
              {invoice.supplyKind === "intra" ? "Intra-state (CGST + SGST)" : "Inter-state (IGST)"}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">Due date</dt>
            <dd className="mt-1 font-mono text-[12px] text-white">{invoice.dueDate}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">Total</dt>
            <dd className="mt-1 font-mono text-[12px] tabular-nums text-white font-medium">
              {formatINR(invoice.totals.grandTotalPaise)}
            </dd>
          </div>
        </dl>
      </m.section>

      {/* Lines */}
      <m.section variants={safe(eventIn)} initial="hidden" animate="show" className="card-surface">
        <MonoLabel>Lines</MonoLabel>
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          {invoice.lines.map((line, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-white">{line.productName}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                  {line.productSku} · {line.qtyUnits} × ₹{line.ratePaise / 100}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-right">
                <span className="font-mono text-[12px] tabular-nums text-white/60">
                  {formatINR(line.taxablePaise)}
                </span>
                {invoice.supplyKind === "intra" ? (
                  <>
                    <span className="font-mono text-[12px] tabular-nums text-gain">
                      {formatINR(line.cgst)}
                    </span>
                    <span className="font-mono text-[12px] tabular-nums text-gain">
                      {formatINR(line.sgst)}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[12px] tabular-nums text-loss">
                    {formatINR(line.igst)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Taxable</span>
            <span className="font-mono text-[13px] tabular-nums text-white">
              {formatINR(invoice.totals.taxablePaise)}
            </span>
          </div>
          {invoice.supplyKind === "intra" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">CGST</span>
                <span className="font-mono text-[13px] tabular-nums text-gain">
                  {formatINR(invoice.totals.cgstPaise)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">SGST</span>
                <span className="font-mono text-[13px] tabular-nums text-gain">
                  {formatINR(invoice.totals.sgstPaise)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">IGST</span>
              <span className="font-mono text-[13px] tabular-nums text-loss">
                {formatINR(invoice.totals.igstPaise)}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Round-off</span>
            <span className={cn(
              "font-mono text-[13px] tabular-nums",
              invoice.totals.roundOffPaise >= 0 ? "text-gain" : "text-loss"
            )}>
              {formatINR(invoice.totals.roundOffPaise)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Grand total</span>
            <span className="font-mono text-[15px] tabular-nums text-white font-medium">
              {formatINR(invoice.totals.grandTotalPaise)}
            </span>
          </div>
        </div>
      </m.section>

      {/* UPI QR */}
      {duePaise > 0 && upiLink && (
        <m.section
          variants={safe(eventIn)}
          initial="hidden"
          animate="show"
          className="card-surface"
        >
          <MonoLabel>Pay via UPI</MonoLabel>
          <p className="mt-1 font-sans text-sm text-white/75">
            Scan the QR with your UPI app to pay the outstanding amount.
          </p>

          <div className="mt-4 flex flex-col items-center gap-4">
            <div className="flex shrink-0 rounded-lg border border-white/10 bg-white p-3 shadow-lg">
              <QRCodeSVG
                value={upiLink}
                size={200}
                level="M"
                fgColor="#1a1a2e"
                bgColor="#ffffff"
                includeMargin={true}
              />
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">Amount</span>
              <span className="font-mono text-[18px] tabular-nums text-white font-medium">{upiAmount}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">INR</span>
            </div>

            <div className="flex w-full max-w-md flex-col gap-1 rounded-[3px] border border-white/10 bg-ink-950/60 p-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">upi:// link (for debugging)</span>
              <code className="font-mono text-[11px] leading-5 text-white/80 break-all">{upiLink}</code>
            </div>

            <HudButton href={upiLink} external ariaLabel={upiAmount ? `Open UPI link — ${upiAmount}` : "Open UPI link"}>
              <ExternalLink className="size-3" aria-hidden="true" />
              Copy & open UPI app
            </HudButton>
          </div>

          <div className="mt-4 rounded-[4px] border border-white/10 bg-white/[0.02] p-3">
            <p className="font-sans text-[12px] leading-6 text-white/75">
              <strong className="text-white">UPI QR opens your UPI app. Payment confirmation is not automatic.</strong>
              Confirm the amount in your UPI app before sending.
            </p>
          </div>
        </m.section>
      )}

      {duePaise <= 0 && (
        <m.section variants={safe(eventIn)} initial="hidden" animate="show" className="card-surface">
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <Check className="size-6 text-gain" aria-hidden="true" />
            <p className="font-sans text-sm text-white/75">This invoice is fully paid. No UPI payment needed.</p>
          </div>
        </m.section>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <div className="flex items-center gap-2">
          <MonoLabel>Invoice · {invoice.invoiceNo}</MonoLabel>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:text-white"
          >
            <span className="grid size-3 place-items-center rounded-full border border-white/15">
              <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 9V3h12v6M6 18H4c-1.1 0-2 .9-2 2v0a2 2 0 002 2h16a2 2 0 002-2v0c0-1.1-.9-2-2-2h-2" />
                <path d="M6 14h12v6H6z" />
              </svg>
            </span>
            Print
          </button>
          {invoice.status !== "paid" && duePaise > 0 && upiLink && (
            <HudButton href={upiLink} external>Pay now</HudButton>
          )}
        </div>
      </div>
    </Stagger>
  );
}
