"use client";

import { LazyMotion, domMax } from "motion/react";
import { HairlineGrid } from "@/components/hud/HairlineGrid";
import { TopNav } from "@/components/layout/top-nav";
import { CommandPalette } from "@/components/layout/command-palette";

/**
 * Authenticated shell. Upgrades to `domMax` locally because shared-element
 * (`layoutId`) transitions need layout projection; the rest of the app stays on
 * the lighter `domAnimation` bundle.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domMax}>
      <div className="relative mx-auto min-h-dvh w-full max-w-[1440px] px-3 py-4 sm:px-6 md:py-5">
        <HairlineGrid cols={12} rows={10} opacity={0.05} />
        <TopNav />
        <main className="relative mt-5 pb-24 md:mt-6 md:pb-10">{children}</main>
        <CommandPalette />
      </div>
    </LazyMotion>
  );
}
