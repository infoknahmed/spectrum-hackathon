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

export default function LoginPage() {
  const router = useRouter();
  const { safe } = useMotionSafe();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.includes("@") || password.length < 8) {
      setError("Enter a valid work email and a password of at least 8 characters.");
      return;
    }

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
                <SectionTag>OPSPILOT - CASH PROTECTION</SectionTag>
                <h1 className="mt-3 font-display text-[clamp(2.5rem,4.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#f5f1e6]">
                  Back to the instrument.
                </h1>
                <p className="mt-2 font-sans text-sm leading-6 text-white/75">
                  Your agents kept the forecast warm while you were away. Enter to review the week ahead.
                </p>
              </div>
            </section>

            <aside className="relative bg-zinc-950/80 backdrop-blur-xl border-l border-white/10 p-8">
              <div>
                <SectionTag>Sign in</SectionTag>
                <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
                  Back to the instrument.
                </h1>
                <p className="mt-2 font-sans text-sm leading-6 text-white/75">
                  Your agents kept the forecast warm while you were away. Enter to review the week ahead.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5" noValidate>
                <Stagger tight className="space-y-4">
                  <m.div variants={item}>
                    <label htmlFor="email" className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                      Work email
                    </label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="you@company.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={FIELD_CLASS}
                      aria-invalid={error ? true : undefined}
                    />
                  </m.div>

                  <m.div variants={item}>
                    <label htmlFor="password" className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                      Password
                    </label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={FIELD_CLASS}
                      aria-invalid={error ? true : undefined}
                    />
                  </m.div>
                </Stagger>

                {error ? (
                  <p role="alert" className="flex items-center gap-2 font-mono text-[11px] text-loss">
                    <span className="grid size-4 place-items-center rounded-[2px] border border-loss/60">!</span>
                    {error}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <HudPill>Proof point 1</HudPill>
                  <HudPill>Proof point 2</HudPill>
                  <HudPill>Proof point 3</HudPill>
                </div>

                <label className="flex items-center gap-2 font-sans text-[12px] text-white/70">
                  <input
                    type="checkbox"
                    name="remember"
                    className="size-3.5 rounded-[2px] border border-white/30 bg-transparent accent-sky-light"
                  />
                  Remember this device
                </label>

                <Link
                  href="/register"
                  className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60 underline-offset-4 hover:text-white hover:underline"
                >
                  Need a workspace?
                </Link>

                <m.div variants={item} className="flex items-center gap-4">
                  <HudButton type="submit" disabled={pending}>
                    {pending ? "Signing in" : "Sign in"}
                  </HudButton>
                  <MonoLabel>{pending ? "Verifying" : "SSO ready"}</MonoLabel>
                </m.div>
              </form>
            </aside>

            <m.div variants={item}>
              <p className="font-sans text-[12px] leading-5 text-white/60">
                Demo workspace · no credentials leave this browser.
                {" "}
                <Link href="/register" className="text-white/85 underline-offset-4 hover:underline">
                  Create a workspace
                </Link>.
              </p>
            </m.div>
          </div>
        </Stagger>
      </AuthStage>
    </Page>
  );
}