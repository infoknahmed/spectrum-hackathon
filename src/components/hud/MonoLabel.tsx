import { cn } from "@/lib/utils";

type MonoLabelProps = {
  children: React.ReactNode;
  className?: string;
};

/** Card label. 10px mono caps, 60% white — never used for money. */
export function MonoLabel({ children, className }: MonoLabelProps) {
  return (
    <span
      className={cn(
        "font-mono text-[10px] uppercase tracking-[0.2em] text-white/60",
        className
      )}
    >
      {children}
    </span>
  );
}
