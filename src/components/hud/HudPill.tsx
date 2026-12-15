import { cn } from "@/lib/utils";

type HudPillProps = {
  children: React.ReactNode;
  className?: string;
};

/** Rounded mono uppercase pill with ring. */
export function HudPill({ children, className }: HudPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] bg-white/10 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-200 ring-1 ring-inset ring-white/10",
        className
      )}
    >
      {children}
    </span>
  );
}