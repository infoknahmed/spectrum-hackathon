"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { modalPanel, modalScrim, SCRIM_CLASS } from "@/components/motion/variants";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** id of the element that titles the dialog. */
  labelledBy?: string;
  className?: string;
  /** Shared-element id for the background/border wrapper only. */
  layoutId?: string;
  /** Class name for the scrim (backdrop). Defaults to SCRIM_CLASS. */
  scrimClassName?: string;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Portal modal with the Radix defaults the spec relies on: Esc closes, Tab is
 * trapped, focus is restored, background scroll is locked. Animations run
 * through AnimatePresence so exit variants actually play.
 */
export function Modal({
  open,
  onClose,
  children,
  labelledBy,
  className,
  layoutId,
  scrimClassName,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusable = () =>
      panel
        ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
            (element) => element.getAttribute("aria-hidden") !== "true"
          )
        : [];

    const first = focusable()[0];
    if (first) first.focus();
    else panel?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const head = items[0];
      const tail = items[items.length - 1];
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  // Portals are client-only; the server and the first client render both
  // produce nothing, so hydration stays consistent.
  if (typeof document === "undefined") return null;

  const effectiveScrim = scrimClassName ?? SCRIM_CLASS;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50" key="modal">
          <m.div
            variants={modalScrim}
            initial="hidden"
            animate="show"
            exit="exit"
            className={cn("absolute inset-0", effectiveScrim)}
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-0 grid place-items-center p-4">
            <m.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={labelledBy}
              tabIndex={-1}
              variants={modalPanel}
              initial="hidden"
              animate="show"
              exit="exit"
              className={cn("pointer-events-auto relative outline-none", className)}
            >
              {layoutId ? (
                <m.div
                  layoutId={layoutId}
                  transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }}
                  className="absolute inset-0 rounded-xl border border-white/10 bg-ink-900/80 backdrop-blur-xl"
                />
              ) : (
                <div className="absolute inset-0 rounded-xl border border-white/10 bg-ink-900/80 backdrop-blur-xl" />
              )}
              <div className="relative">
                {layoutId ? (
                  <m.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.15, duration: 0.15 }}
                  >
                    {children}
                  </m.div>
                ) : (
                  children
                )}
              </div>
            </m.div>
          </div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
