"use client";

import { HairlineGrid } from "@/components/hud/HairlineGrid";
import { ArtPanel } from "./ArtPanel";

type AuthStageProps = {
  children: React.ReactNode;
  art?: React.ReactNode;
};

/**
 * Split auth stage: form on the left, art on the right. The hairline grid and
 * crosshairs live on the form side only, so no form text ever sits on imagery.
 */
export function AuthStage({ children, art }: AuthStageProps) {
  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(420px,0.9fr)_1.1fr]">
      <section className="relative flex flex-col justify-center overflow-hidden px-6 py-12 sm:px-10 lg:px-14">
        <HairlineGrid cols={6} rows={8} opacity={0.2} crosshairs />
        <div className="relative z-10 w-full max-w-[26rem]">{children}</div>
      </section>
      {art ?? <ArtPanel />}
    </main>
  );
}
