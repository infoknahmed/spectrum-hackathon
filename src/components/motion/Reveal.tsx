"use client";

import { m, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { fadeUp } from "./variants";
import { useMotionSafe } from "./useMotionSafe";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
};

/** Plays once, when a quarter of the element is in view. No scroll scrubbing. */
export function Reveal({ children, className, variants = fadeUp }: RevealProps) {
  const { safe } = useMotionSafe();

  return (
    <m.div
      className={cn(className)}
      variants={safe(variants)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
    >
      {children}
    </m.div>
  );
}
