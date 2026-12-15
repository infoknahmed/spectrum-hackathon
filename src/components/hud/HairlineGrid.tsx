import { cn } from "@/lib/utils";
import { Crosshair } from "./Crosshair";

type HairlineGridProps = {
  cols?: number;
  rows?: number;
  /** Auth screens 0.2, authenticated app 0.05. */
  opacity?: number;
  crosshairs?: boolean;
  className?: string;
};

/**
 * Static hairline grid. Lines draw in once with the `hairlineDraw` choreography,
 * implemented as CSS keyframes: under reduced motion the media query collapses
 * them to the drawn frame instead of leaving a Motion transform at scale 0.
 */
export function HairlineGrid({
  cols = 12,
  rows = 6,
  opacity = 0.05,
  crosshairs = false,
  className,
}: HairlineGridProps) {
  const verticals = Array.from({ length: Math.max(cols - 1, 0) }, (_, i) => ((i + 1) / cols) * 100);
  const horizontals = Array.from(
    { length: Math.max(rows - 1, 0) },
    (_, i) => ((i + 1) / rows) * 100
  );

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ opacity }}
    >
      {verticals.map((left, index) => (
        <span
          key={`v-${left}`}
          className="hairline-draw-y absolute top-0 h-full w-px bg-white/25"
          style={{ left: `${left}%`, animationDelay: `${index * 35}ms` }}
        />
      ))}

      {horizontals.map((top, index) => (
        <span
          key={`h-${top}`}
          className="hairline-draw-x absolute left-0 h-px w-full bg-white/20"
          style={{ top: `${top}%`, animationDelay: `${index * 35}ms` }}
        />
      ))}

      {crosshairs
        ? horizontals.flatMap((top) =>
            verticals.map((left) => (
              <span
                key={`x-${top}-${left}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ top: `${top}%`, left: `${left}%` }}
              >
                <Crosshair sparkle />
              </span>
            ))
          )
        : null}
    </div>
  );
}
