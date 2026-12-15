import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type PillButtonProps = {
  children: React.ReactNode;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
};

const PILL_CLASS =
  "inline-flex h-9 items-center gap-3 rounded-[4px] bg-black pl-4 pr-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white transition-colors hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60";

/** Black pill CTA with the bordered arrow box. */
export function PillButton({
  children,
  href,
  type = "button",
  onClick,
  disabled,
  className,
  ariaLabel,
}: PillButtonProps) {
  const content = (
    <>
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
      <Link href={href} aria-label={ariaLabel} className={cn(PILL_CLASS, className)}>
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
      className={cn(PILL_CLASS, className)}
    >
      {content}
    </button>
  );
}
