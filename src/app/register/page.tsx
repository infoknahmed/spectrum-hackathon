"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
import { Page } from "@/components/hud/Page";
import { AuthStage } from "@/components/stage/AuthStage";
import { ArtPanel } from "@/components/stage/ArtPanel";
import { SectionTag } from "@/components/hud/SectionTag";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { HudButton } from "@/components/hud/HudButton";
import { HudPill } from "@/components/hud/HudPill";
import { HairlineGrid } from "@/components/hud/HairlineGrid";
import { Stagger } from "@/components/motion/Stagger";
import { fadeUp } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Input } from "@/components/ui/input";

const FIELD_CLASS =
  "mt-2 h-10 w-full rounded-[4px] border-white/15 bg-white/[0.04] font-sans text-sm text-white placeholder:text-white/40 focus-visible:border-sky-light focus-visible:ring-2 focus-visible:ring-sky-light focus-visible:ring-offset-0";

const HIGHLIGHTS = [
  "13-week cash forecast",
  "Agent drafts, human approval",
  "Buyer risk desk",
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const { safe } = useMotionSafe();
  const [pending, setPending] = useState(false);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    router.push("/dashboard");
  }

  const item = safe(fadeUp);

  return (
    <Page>
      <div className="grain" aria-hidden="true" />

      <AuthStage art={<ArtPanel />}>
        <Stagger className="space-y-7">
          <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_28rem]">
            <section className="relative flex flex-col justify-center overflow-hidden px-6 py-12 sm:px-10 lg:px-14">
              <HairlineGrid cols={6} rows={8} opacity={0.2} crosshairs />
              <div className="relative z-10 w-full max-w-[26rem]">
                <SectionTag>New workspace</SectionTag>
                <h1 className="mt-3 font-display text-[clamp(2.5rem,4.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#f5f1e6]">
                  Open the cockpit.
                </h1>
                <p className="mt-2 font-sans text-sm leading-6 text-white/75">
                  One workspace, three operators, thirteen weeks of cash in view. No card, no setup call.
                </p>
              </div>
            </section>

            <aside className="relative bg-zinc-950/80 backdrop-blur-xl border-l border-white/10 p-8">
              <div>
                <SectionTag>New workspace</SectionTag>
                <Link
                  href="/login"
                  className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60 underline-offset-4 hover:text-white hover:underline"
                >
                  Sign in
                </Link>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                {HIGHLIGHTS.map((highlight) => (
                  <HudPill key={highlight}>{highlight}</HudPill>
                ))}
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <Stagger tight className="space-y-4">
                  <m.div variants={item} className="space-y-3">
                    <label htmlFor="name" className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                      Full name
                    </label>
                    <Input
                      id="name"
                      required
                      placeholder="Aarav Kapoor"
                      className={FIELD_CLASS}
                      autoComplete="name"
                    />
                  </m.div>

                  <m.div variants={item} className="space-y-3">
                    <label htmlFor="register-email" className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                      Work email
                    </label>
                    <Input
                      id="register-email"
                      type="email"
                      required
                      placeholder="you@company.com"
                      className={FIELD_CLASS}
                      autoComplete="email"
                    />
                  </m.div>

                  <m.div variants={item} className="space-y-3">
                    <label htmlFor="register-password" className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                      Password
                    </label>
                    <Input
                      id="register-password"
                      type="password"
                      required
                      placeholder="At least 8 characters"
                      className={FIELD_CLASS}
                      autoComplete="new-password"
                    />
                  </m.div>
                </Stagger>

                <m.div variants={item} className="flex items-center gap-4 pt-1">
                  <HudButton type="submit" disabled={pending}>
                    {pending ? "Creating" : "Create workspace"}
                  </HudButton>
                  <MonoLabel>{pending ? "Provisioning" : "No card required"}</MonoLabel>
                </m.div>

                <div className="mt-3 font-sans text-[12px] leading-5 text-white/60">
                  By continuing you accept the demo terms. Every figure on these screens is pre-recorded.
                </div>
              </form>
            </aside>

            <m.div variants={item}>
              <p className="font-sans text-[12px] leading-5 text-white/60">
                By continuing you accept the demo terms. Every figure on these screens is pre-recorded.
                {" "}
                <Link href="/login" className="text-white/85 underline-offset-4 hover:underline">
                  Sign in
                </Link>.
              </p>
            </m.div>
          </div>
        </Stagger>
      </AuthStage>
    </Page>
  );
}