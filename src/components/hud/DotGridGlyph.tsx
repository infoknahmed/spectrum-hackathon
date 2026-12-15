import { cn } from "@/lib/utils";

type DotGridGlyphProps = {
  className?: string;
};

/** 2×2 of 3px dots — the command-palette mark. */
export function DotGridGlyph({ className }: DotGridGlyphProps) {
  return (
    <span aria-hidden="true" className={cn("grid grid-cols-2 gap-[3px]", className)}>
      <span className="size-[3px] rounded-full bg-current" />
      <span className="size-[3px] rounded-full bg-current" />
      <span className="size-[3px] rounded-full bg-current" />
      <span className="size-[3px] rounded-full bg-current" />
    </span>
  );
}
