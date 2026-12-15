"use client";

import { Check, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Chip } from "@/components/hud/Chip";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { formatPaise } from "@/lib/money";
import type { Proposal } from "@/lib/golden-cache";
import { cn } from "@/lib/utils";

const RISK_LABEL = { low: "LOW", medium: "MED", high: "HIGH" } as const;

type ProposalNegotiationDialogProps = {
  /** Kept non-null while the panel animates out, so the shared element survives. */
  proposal: Proposal | null;
  open: boolean;
  onClose: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  decision?: "approved" | "rejected";
};

/**
 * Approval queue card → modal panel. Only the background/border wrapper carries
 * `negotiation-${id}`, so the text never scales during the shared transition.
 */
export function ProposalNegotiationDialog({
  proposal,
  open,
  onClose,
  onApprove,
  onReject,
  decision,
}: ProposalNegotiationDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="proposal-dialog-title"
      layoutId={proposal ? `approval-${proposal.id}` : undefined}
      className="w-full max-w-lg"
      scrimClassName="bg-black/60 backdrop-blur-sm"
    >
      {proposal ? (
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <MonoLabel>Agent proposal</MonoLabel>
              <h2
                id="proposal-dialog-title"
                className="mt-2 font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight tracking-[-0.01em] text-white"
              >
                {proposal.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close proposal"
              className="grid size-7 shrink-0 place-items-center rounded-[2px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 font-sans text-sm leading-6 text-white/75">{proposal.summary}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Chip>{proposal.kind.replaceAll("_", " ")}</Chip>
            <span
              className={cn(
                "inline-flex items-center rounded-[3px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em]",
                proposal.risk_level === "high"
                  ? "bg-loss text-ink-950"
                  : proposal.risk_level === "medium"
                    ? "bg-warn text-ink-950"
                    : "bg-gain text-ink-950"
              )}
            >
              {RISK_LABEL[proposal.risk_level]} risk
            </span>
            <Chip>Due {proposal.due_date}</Chip>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                Counterparty
              </dt>
              <dd className="mt-1 text-[13px] text-white">{proposal.counterparty}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                Amount
              </dt>
              <dd className="mt-1 font-mono text-[13px] tabular-nums text-white">
                {formatPaise(proposal.amount_paise)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-[4px] border border-white/10 bg-white/[0.02] p-3 font-sans text-[12px] leading-6 text-white/75">
            {proposal.rationale}
          </p>

          {decision ? (
            <p
              className={cn(
                "mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em]",
                decision === "approved" ? "text-gain" : "text-loss"
              )}
            >
              <Check className="size-3" aria-hidden="true" />
              {decision === "approved" ? "Approved this run" : "Rejected this run"}
            </p>
          ) : (
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => onApprove(proposal.id)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[4px] bg-white/15 font-mono text-[10px] uppercase tracking-[0.18em] text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Check className="size-3" aria-hidden="true" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => onReject(proposal.id)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[4px] border border-white/15 font-mono text-[10px] uppercase tracking-[0.18em] text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="size-3" aria-hidden="true" />
                Reject
              </button>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
