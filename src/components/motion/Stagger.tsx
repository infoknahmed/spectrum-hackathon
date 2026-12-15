"use client";

import { m } from "motion/react";
import { cn } from "@/lib/utils";
import { stagger, staggerTight } from "./variants";
import { useMotionSafe } from "./useMotionSafe";

type StaggerProps = {
  children: React.ReactNode;
  className?: string;
  /** Tighter child cadence for dense lists. */
  tight?: boolean;
  /** Play on scroll into view instead of on mount. */
  inView?: boolean;
  /** ARIA role for the wrapper (e.g. ``rowgroup``). */
  role?: string;
};

export function Stagger({
  children,
  className,
  tight = false,
  inView = false,
  role,
}: StaggerProps) {
  const { safe } = useMotionSafe();
  const variants = safe(tight ? staggerTight : stagger);

  if (inView) {
    return (
      <m.div
        role={role}
        className={cn(className)}
        variants={variants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.25 }}
      >
        {children}
      </m.div>
    );
  }

  return (
    <m.div role={role} className={cn(className)} variants={variants} initial="hidden" animate="show">
      {children}
    </m.div>
  );
}
