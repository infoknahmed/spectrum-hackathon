"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { EASE_EXPO } from "./variants";
import { useMotionSafe } from "./useMotionSafe";

type CountUpProps = {
  /** Integer target, in whatever unit `format` expects (paise for money). */
  value: number;
  /** Stable formatter (module scope, not an inline arrow) so the tween is not restarted. */
  format: (value: number) => string;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
};

/**
 * Counts 0 → value once per mount. Server output (and the no-JS path) is the
 * final string; the number is written straight to the DOM so React does not
 * re-render 60 times. Animated digits are `tabular-nums` and the container is
 * width-reserved, so the value never nudges the layout.
 */
export function CountUp({
  value,
  format,
  prefix = "",
  suffix = "",
  className,
  duration = 0.7,
}: CountUpProps) {
  const slotRef = useRef<HTMLSpanElement>(null);
  const { reduce } = useMotionSafe();
  const finalText = format(value);

  useEffect(() => {
    const node = slotRef.current;
    if (!node) return;

    if (reduce) {
      node.textContent = finalText;
      return;
    }

    const controls = animate(0, value, {
      duration,
      ease: EASE_EXPO,
      onUpdate: (latest) => {
        node.textContent = format(Math.round(latest));
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, format, duration, reduce, finalText]);

  return (
    <span
      aria-label={`${prefix}${finalText}${suffix}`}
      className={cn(
        "[font-variant-numeric:tabular-nums_slashed-zero] inline-flex items-baseline",
        className
      )}
      style={{ minWidth: `${Math.max(finalText.length, 1)}ch` }}
    >
      {prefix ? <span aria-hidden="true">{prefix}</span> : null}
      <span ref={slotRef} aria-hidden="true">
        {finalText}
      </span>
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
    </span>
  );
}
