import { cn } from "@/lib/utils";

type MonoLabelProps = {
  children: React.ReactNode;
  className?: string;
};

/** Card label with dash-prefixed eyebrow. */
export function MonoLabel({ children, className }: MonoLabelProps) {
  return (
    <span
      className={cn(
        "font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400 before:mr-2 before:inline-block before:h-px before:w-3 before:bg-zinc-500 before:align-middle",
        className
      )}
    >
      {children}
    </span>
  );
}