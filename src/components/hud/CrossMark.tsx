import { cn } from "@/lib/utils";

type CrossMarkProps = {
  className?: string;
  size?: number;
};

/** 9px four-point cross mark inside a HudFrame. */
export function CrossMark({ className, size }: CrossMarkProps) {
  return (
    <span
      className={cn(
        `absolute size-[${size}px] before:absolute before:left-1/2 before:h-full before:w-px before:bg-white/30 after:absolute after:top-1/2 after:h-px after:w-full after:bg-white/30`,
        className
      )}
    />
  );
}