import { cn } from "@/lib/utils";

type SectionTagProps = {
  children: React.ReactNode;
  className?: string;
};

/** Mono micro-label with a leading hairline. */
export function SectionTag({ children, className }: SectionTagProps) {
  return (
    <p
      className={cn(
        "flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/60 before:h-px before:w-4 before:bg-white/40 before:content-['']",
        className
      )}
    >
      {children}
    </p>
  );
}
