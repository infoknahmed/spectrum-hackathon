import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type HudButtonProps = {
  children: React.ReactNode;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
};

/** Black mono button with arrow cell. */
export function HudButton({
  children,
  href,
  type = "button",
  onClick,
  disabled,
  className,
  ariaLabel,
}: HudButtonProps) {
  const content = (
    < >
      <span>{children}</span>
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-[2px] border border-white/35"
      >
        <ArrowUpRight className="size-3" />
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={cn("group inline-flex h-8 items-center rounded-[3px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white", className)}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn("group inline-flex h-8 items-center rounded-[3px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white", className)}
    >
      {content}
    </button>
  );
}