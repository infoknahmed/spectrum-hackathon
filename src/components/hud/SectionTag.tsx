import { MonoLabel } from "./MonoLabel";

type SectionTagProps = {
  children: React.ReactNode;
  className?: string;
};

/** Mono micro-label with a leading hairline (wraps MonoLabel with dash prefix). */
export function SectionTag({ children, className }: SectionTagProps) {
  return (
    <MonoLabel className={className}>
      {children}
    </MonoLabel>
  );
}