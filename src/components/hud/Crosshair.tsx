import { cn } from "@/lib/utils";

type CrosshairProps = {
  /** Sparkle glints scale 0.6 → 1 and fade in. */
  sparkle?: boolean;
  className?: string;
  /** Per-mark delay for the sparkle, in ms. */
  delay?: number;
};

/** A 9px four-point registration mark. */
export function Crosshair({ sparkle = false, className, delay = 0 }: CrosshairProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative block size-[9px]", sparkle && "sparkle-in", className)}
      style={sparkle ? { animationDelay: `${delay}ms` } : undefined}
    >
      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/45" />
      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/45" />
    </span>
  );
}
