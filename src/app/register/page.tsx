"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Zap } from "lucide-react";

const HIGHLIGHTS = [
  "13-week cash forecasting, updated hourly",
  "Agents that draft collections and reorders",
  "Human approval before anything leaves the building",
];

export default function RegisterPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-orange-400 via-orange-600 to-red-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/15 blur-3xl" />
        <Link href="/dashboard" className="relative flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-white text-black">
            <Zap className="size-[18px] fill-black" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">OpsPilot</span>
        </Link>

        <div className="relative">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">
            The operations cockpit
          </p>
          <h1 className="mt-4 max-w-md text-4xl font-semibold leading-[1.05] tracking-tight">
            Run your business like it has a finance team.
          </h1>
          <div className="mt-8 space-y-3">
            {HIGHLIGHTS.map((highlight) => (
              <div key={highlight} className="flex items-center gap-3 text-[13px] text-white/80">
                <span className="grid size-5 place-items-center rounded-full bg-black/20">
                  <Check className="size-3" />
                </span>
                {highlight}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-white/50">
          Built for traders who would rather sell than chase spreadsheets.
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-white text-black">
              <Zap className="size-[18px] fill-black" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-white">OpsPilot</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-white">Create your workspace</h2>
          <p className="mt-1.5 text-[13px] text-zinc-500">
            No credit card. Your first agent run is free.
          </p>

          {submitted ? (
            <div className="mt-8 rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-5">
              <p className="text-sm font-semibold text-emerald-300">Workspace created</p>
              <p className="mt-1 text-[12px] text-zinc-400">
                Your demo workspace is ready. Head to the dashboard to run your first agent.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-semibold text-black"
              >
                Open dashboard
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <form
              className="mt-8 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                setSubmitted(true);
              }}
            >
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Full name</span>
                <input
                  required
                  placeholder="Aarav Kapoor"
                  className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-emerald-400/40"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Work email</span>
                <input
                  required
                  type="email"
                  placeholder="you@company.com"
                  className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-emerald-400/40"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Password</span>
                <input
                  required
                  type="password"
                  placeholder="At least 8 characters"
                  className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-emerald-400/40"
                />
              </label>
              <button
                type="submit"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-[13px] font-semibold text-black transition-colors hover:bg-zinc-200"
              >
                Create workspace
                <ArrowRight className="size-4" />
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-[12px] text-zinc-500">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-emerald-400 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
