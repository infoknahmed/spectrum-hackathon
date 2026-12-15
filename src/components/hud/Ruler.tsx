"use client";

import { m, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

type RulerProps = {
  orientation?: "horizontal" | "vertical";
  /** Gap between ticks in px. */
  tickGap?: number;
  majorEvery?: number;
  count?: number;
  /** 0 → 1 progress, drawn as a fill over the rail (transform only). */
  progress?: MotionValue<number>;
  className?: string;
};

/** Vertical hairline ruler with ticks. */
export function Ruler({
  orientation = "vertical",
  tickGap = 12,
  majorEvery = 5,
  count = 48,
  progress,
  className,
}: RulerProps) {
  const horizontal = orientation === "horizontal";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative",
        horizontal ? "flex w-full flex-row items-center" : "flex h-full flex-col items-center",
        className
      )}
      style={{ gap: tickGap }}
    >
      {Array.from({ length: count }, (_, index) => {
        const major = index % majorEvery === 0;
        return (
          <span
            key={index}
            className={cn(
              "shrink-0 bg-white/25",
              horizontal ? "tick-draw-x" : "tick-draw-y",
              horizontal
                ? cn("w-px", major ? "h-3" : "h-1.5")
                : cn("h-px", major ? "w-3" : "w-1.5")
            )}
            style={{ animationDelay: `${index * 15}ms` }}
          />
        );
      })}

      {progress ? (
        <m.div
          className={cn(
            "pointer-events-none absolute bg-white/40",
            horizontal
              ? "bottom-0 left-0 h-px w-full origin-left"
              : "left-0 top-0 h-full w-px origin-top"
          )}
          style={horizontal ? { scaleX: progress } : { scaleY: progress }}
        />
      ) : null}
    </div>
  );
}