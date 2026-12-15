import { cn } from "@/lib/utils";

type ChipProps = {
  children: React.ReactNode;
  className?: string;
};

/** Small printed chip. Status chips always carry a word, never color alone. */
export function Chip({ children, className }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] bg-white/15 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-white/85",
        className
      )}
    >
      {children}
    </span>
  );
}
