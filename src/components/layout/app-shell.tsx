import { TopNav } from "@/components/layout/top-nav";
import { CommandPalette } from "@/components/layout/command-palette";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[1440px] px-3 py-4 sm:px-6 md:py-5">
      <TopNav />
      <main className="mt-5 pb-24 md:mt-6 md:pb-8">{children}</main>
      <CommandPalette />
    </div>
  );
}
