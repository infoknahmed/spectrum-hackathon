import { cn } from "@/lib/utils";

type CrossMarkProps = {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
};

/** 9px four-point cross mark inside a HudFrame. */
export function CrossMark({ className, size = 9, style }: CrossMarkProps) {
  return (
    <span
      className={cn(
        "absolute before:absolute before:left-1/2 before:h-full before:w-px before:bg-white/30 after:absolute after:top-1/2 after:h-px after:w-full after:bg-white/30",
        size === 9 ? "size-[9px]" : `size-[${size}px]`,
        className
      )}
      style={style}
    />
  );
}