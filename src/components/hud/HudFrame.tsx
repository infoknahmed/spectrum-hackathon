import { cn } from "@/lib/utils";
import { CrossMark } from "./CrossMark";

type HudFrameProps = {
  children: React.ReactNode;
  className?: string;
};

/** Card wrapper with a hairline border and four corner CrossMarks. */
export function HudFrame({ children, className }: HudFrameProps) {
  return (
    <div
      className={cn(
        "relative border border-white/10 bg-zinc-900/60 rounded-[6px] p-4",
        className
      )}
    >
      <CrossMark className="top-1.5 left-1.5" />
      <CrossMark className="top-1.5 right-1.5" />
      <CrossMark className="bottom-1.5 left-1.5" />
      <CrossMark className="bottom-1.5 right-1.5" />
      {children}
    </div>
  );
}
