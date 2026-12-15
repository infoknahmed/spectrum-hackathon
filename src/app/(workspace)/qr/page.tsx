"use client";

import { useState, useMemo } from "react";
import { m } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, RotateCcw } from "lucide-react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn, fadeUp } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Page } from "@/components/hud/Page";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { rupeesString } from "@/lib/biz/money";
import { upiAmountPlain } from "@/lib/biz/upi";
import { buildUpiLink } from "@/lib/biz/upi";
import { cn } from "@/lib/utils";

export default function QRPage() {
  const { safe } = useMotionSafe();
  const [vpa, setVpa] = useState("aarav@oksbi");
  const [name, setName] = useState("Aarav Kapoor");
  const [amountPaise, setAmountPaise] = useState<number | "">("");
  const [note, setNote] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const link = useMemo(() => {
    if (amountPaise === "" || Number(amountPaise) <= 0) return null;
    const paise = Number(amountPaise);
    if (!Number.isInteger(paise) || paise <= 0) return null;
    try {
      return buildUpiLink({ vpa, name, paise, note });
    } catch {
      return null;
    }
  }, [vpa, name, amountPaise, note]);

  const counterAmount = useMemo(() => {
    const val = Number(counterCode);
    if (!Number.isFinite(val) || val <= 0) return null;
    const paise = Math.round(val * 100);
    if (!Number.isInteger(paise)) return null;
    return rupeesString(paise);
  }, [counterCode]);

  const counterLink = useMemo(() => {
    if (!counterAmount) return null;
    const paise = Math.round(Number(counterCode) * 100);
    try {
      return buildUpiLink({ vpa, name, paise, note: "counter" });
    } catch {
      return null;
    }
  }, [vpa, name, counterCode, note]);

  const copyLink = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyToast(text);
      setTimeout(() => setCopyToast(null), 2000);
    }).catch(() => {});
  };

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div
          variants={safe(bentoCard)}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <SectionTag>Payments</SectionTag>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
              UPI QR.
            </h1>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              Generate a UPI QR for any amount, or a static counter QR with no amount.
            </p>
          </div>
        </m.div>

        {/* Generator */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
          <MonoLabel>Generate a QR for a specific amount</MonoLabel>
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                  VPA (UPI ID)
                </label>
                <input
                  type="text"
                  value={vpa}
                  onChange={(e) => setVpa(e.target.value)}
                  placeholder="example@oksbi"
                  className="h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                  aria-label="VPA"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                  Recipient name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Kapoor"
                  className="h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                  aria-label="Recipient name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={amountPaise === "" ? "" : (Number(amountPaise) / 100).toFixed(2)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val) || val < 0) {
                      setAmountPaise("");
                      return;
                    }
                    setAmountPaise(Math.round(val * 100));
                  }}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                  aria-label="Amount in rupees"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Invoice #123"
                  className="h-9 w-full rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                  aria-label="Note"
                />
              </div>
            </div>
          </div>

          {/* Live QR preview */}
          <div className="mt-4 flex flex-col items-center gap-3">
            {link ? (
              <>
                <div className="flex shrink-0 rounded-lg border border-white/10 bg-white p-3 shadow-lg">
                  <QRCodeSVG
                    value={link}
                    size={200}
                    level="M"
                    fgColor="#1a1a2e"
                    bgColor="#ffffff"
                    includeMargin={true}
                  />
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Amount
                  </span>
                  <span className="font-mono text-[18px] tabular-nums text-white font-medium">
                    {rupeesString(Number(amountPaise))}
                  </span>
                </div>
                <div className="flex w-full max-w-md flex-col gap-1 rounded-[3px] border border-white/10 bg-ink-950/60 p-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    upi:// link
                  </span>
                  <code className="font-mono text-[11px] leading-5 text-white/80 break-all">
                    {link}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <HudButton href={link} external>
                    Open in UPI app
                  </HudButton>
                  <button
                    type="button"
                    onClick={() => copyLink(link)}
                    className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {copyToast === link ? (
                      <>
                        <Check className="size-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" aria-hidden="true" />
                        Copy link
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <div className="grid size-10 rounded-full border border-dashed border-white/20 bg-white/[0.02]">
                  <RotateCcw className="size-5 text-white/30" aria-hidden="true" />
                </div>
                <p className="font-sans text-sm text-white/75">
                  Enter a VPA, name and a positive amount to preview the QR.
                </p>
                {amountPaise === "" || Number(amountPaise) <= 0 ? (
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Amount is required and must be greater than zero.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </m.section>

        {/* Counter QR */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
          <MonoLabel>Counter QR — no amount, tap to change</MonoLabel>
          <p className="mt-1 font-sans text-sm text-white/75">
            A static QR the customer scans and enters the amount themselves.
          </p>

          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={counterCode}
                onChange={(e) => setCounterCode(e.target.value)}
                placeholder="e.g. 500"
                className="h-9 flex-1 rounded-[3px] border border-white/15 bg-ink-950 px-3 font-mono text-[12px] text-white tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                aria-label="Counter amount in rupees"
              />
              {counterLink && (
                <HudButton onClick={() => copyLink(counterLink)}>
                  Copy
                </HudButton>
              )}
            </div>

            {counterLink ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex shrink-0 rounded-lg border border-white/10 bg-white p-3 shadow-lg">
                  <QRCodeSVG
                    value={counterLink}
                    size={200}
                    level="M"
                    fgColor="#1a1a2e"
                    bgColor="#ffffff"
                    includeMargin={true}
                  />
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Static · amount entered by customer
                  </span>
                </div>
                <div className="flex w-full max-w-md flex-col gap-1 rounded-[3px] border border-white/10 bg-ink-950/60 p-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                    upi:// link
                  </span>
                  <code className="font-mono text-[11px] leading-5 text-white/80 break-all">
                    {counterLink}
                  </code>
                </div>
                <HudButton href={counterLink} external>
                  Open in UPI app
                </HudButton>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <div className="grid size-8 rounded-full border border-dashed border-white/20 bg-white/[0.02]">
                  <RotateCcw className="size-4 text-white/30" aria-hidden="true" />
                </div>
                <p className="font-sans text-sm text-white/75">
                  Enter a numeric amount above to generate the counter QR.
                </p>
              </div>
            )}
          </div>
        </m.section>

        {/* Disclosure */}
        <div className="rounded-[4px] border border-white/10 bg-white/[0.02] p-3">
          <p className="font-sans text-[12px] leading-6 text-white/75">
            <strong className="text-white">UPI QR opens your UPI app. Payment confirmation is not automatic.</strong>
            Always confirm the amount and recipient in your UPI app before sending.
          </p>
        </div>
      </Stagger>
    </Page>
  );
}
