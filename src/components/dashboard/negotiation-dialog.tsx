"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Sparkles, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Chip } from "@/components/hud/Chip";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { getNegotiationDraft } from "@/lib/api";
import type { NegotiationDraft } from "@/lib/golden-cache";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

/** AI negotiation draft. Golden cache only — no live model call. */
export function NegotiationDialog() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: draft, isLoading } = useQuery<NegotiationDraft>({
    queryKey: ["negotiation-draft"],
    queryFn: ({ signal }) => getNegotiationDraft(signal),
    enabled: open,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-white/15 px-3 font-mono text-[10px] uppercase tracking-[0.18em] text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <Sparkles className="size-3" aria-hidden="true" />
        Negotiation draft
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="draft-dialog-title"
        className="max-h-[85dvh] w-full max-w-xl overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <MonoLabel>Prepared by the negotiation agent</MonoLabel>
            <h2
              id="draft-dialog-title"
              className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em] text-white"
            >
              AI negotiation draft
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close draft"
            className="grid size-7 shrink-0 place-items-center rounded-[2px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {isLoading || !draft ? (
          <div className="space-y-3 p-5" aria-label="Loading negotiation draft">
            <div className="h-3 w-2/3 rounded-[2px] bg-white/[0.06]" />
            <div className="h-3 w-1/2 rounded-[2px] bg-white/[0.05]" />
            <div className="h-28 w-full rounded-[4px] bg-white/[0.04]" />
            <div className="h-12 w-full rounded-[4px] bg-white/[0.04]" />
          </div>
        ) : (
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip>{draft.channel}</Chip>
              <Chip>{draft.tone}</Chip>
              <Chip>
                {draft.supplier} · {draft.recipient}
              </Chip>
            </div>

            <div>
              <MonoLabel>Subject</MonoLabel>
              <p className="mt-2 text-[13px] text-white">{draft.subject}</p>
            </div>

            <p className="whitespace-pre-line rounded-[4px] border border-white/10 bg-white/[0.02] p-4 font-sans text-[13px] leading-6 text-white/75">
              {draft.message}
            </p>

            <div>
              <MonoLabel>Terms on the table</MonoLabel>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {draft.proposed_terms.map((term) => (
                  <li
                    key={term}
                    className="flex items-start gap-2 rounded-[3px] border border-white/10 px-3 py-2 font-sans text-[12px] text-white/75"
                  >
                    <Check className="mt-0.5 size-3 shrink-0 text-gain" aria-hidden="true" />
                    {term}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 rounded-[4px] border border-white/10 bg-white/[0.02] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-sans text-[12px] text-white/75">
                Unlocks{" "}
                <span className="font-mono text-[13px] tabular-nums text-white">
                  {formatPaise(draft.estimated_cash_freed_paise)}
                </span>{" "}
                for week-5 payroll.
              </p>
              <button
                type="button"
                onClick={copyDraft}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[3px] px-3 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
                  copied
                    ? "bg-gain text-ink-950"
                    : "bg-white/15 text-white hover:bg-white/25"
                )}
              >
                {copied ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy message"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
