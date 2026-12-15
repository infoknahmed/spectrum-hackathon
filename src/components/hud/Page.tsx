import { cn } from "@/lib/utils";

type PageProps = {
  children: React.ReactNode;
  className?: string;
  /** Page-top wrapper only: the horizon glow never covers data surfaces. */
  glow?: boolean;
};

/** The base page recipe. Dark-first: ink-950 paper, white ink. */
export function Page({ children, className, glow = false }: PageProps) {
  return (
    <div
      className={cn(
        "relative min-h-dvh bg-ink-950 text-white antialiased",
        glow &&
          "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-80 before:bg-[radial-gradient(120%_100%_at_50%_0%,oklch(0.47_0.13_258/0.5),transparent_70%)] before:content-['']",
        className
      )}
    >
      {children}
    </div>
  );
}
