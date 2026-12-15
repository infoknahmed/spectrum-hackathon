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
  /** When href is an external URL, render an <a> with target + rel instead of a Next.js Link. */
  external?: boolean;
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
  external = false,
}: HudButtonProps) {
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

  const baseClassName = cn(
    "group inline-flex h-8 items-center rounded-[3px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white",
    className
  );

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        className={baseClassName}
      >
        {content}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={baseClassName}>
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
      className={baseClassName}
    >
      {content}
    </button>
  );
}