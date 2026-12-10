import Link from "next/link";
import { ArrowUpRight, Bell, Crown, ShieldCheck, Sparkles, User } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <div className="px-1">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-400/80">
          Workspace
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-[32px]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage your workspace, alerts and AI providers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
        <section className="bento-card md:col-span-7">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-white/[0.06] text-zinc-300">
              <User className="size-4" />
            </span>
            <div>
              <h2 className="text-[14px] font-semibold tracking-tight text-white">Profile</h2>
              <p className="text-[11px] text-zinc-500">How you appear inside OpsPilot.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-400">Full name</span>
              <input
                defaultValue="Aarav Kapoor"
                className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors focus:border-emerald-400/40"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-400">Role</span>
              <input
                defaultValue="Owner"
                readOnly
                className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[13px] text-zinc-400 outline-none"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-medium text-zinc-400">Email</span>
              <input
                defaultValue="aarav@opspilot.app"
                type="email"
                className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors focus:border-emerald-400/40"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-400">Business</span>
              <input
                defaultValue="Kapoor Electricals"
                className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white outline-none transition-colors focus:border-emerald-400/40"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-zinc-400">Currency</span>
              <input
                defaultValue="INR · Indian Rupee"
                readOnly
                className="mt-1.5 w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[13px] text-zinc-400 outline-none"
              />
            </label>
          </div>

          <button
            type="button"
            className="mt-5 rounded-full bg-white px-4 py-2 text-[12px] font-semibold text-black transition-colors hover:bg-zinc-200"
          >
            Save changes
          </button>
        </section>

        <div className="flex flex-col gap-4 md:col-span-5 md:gap-5">
          <section className="rounded-3xl bg-gradient-to-br from-indigo-100 via-indigo-300 to-violet-500 p-6 text-zinc-900">
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-full bg-black/10">
                <Crown className="size-4" />
              </span>
              <span className="rounded-full bg-black/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide">
                Pro plan
              </span>
            </div>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-900/50">
              Current plan
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">OpsPilot Pro</p>
            <p className="mt-2 text-[12px] leading-relaxed text-zinc-900/60">
              3 agents, unlimited runs and 13-week forecasting. Renews on Jan 1.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-semibold underline-offset-4 hover:underline"
            >
              Manage billing
              <ArrowUpRight className="size-3.5" />
            </Link>
          </section>

          <section className="bento-card">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-white/[0.06] text-zinc-300">
                <Bell className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold tracking-tight text-white">Alerts</h2>
                <p className="text-[11px] text-zinc-500">Choose what reaches you.</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {[
                { label: "Approval requests", detail: "Push + email", checked: true },
                { label: "Cash runway warnings", detail: "Push", checked: true },
                { label: "Weekly digest", detail: "Email · Monday", checked: false },
              ].map((alert) => (
                <label
                  key={alert.label}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3"
                >
                  <span>
                    <span className="block text-[12px] font-medium text-zinc-200">{alert.label}</span>
                    <span className="block text-[10px] text-zinc-500">{alert.detail}</span>
                  </span>
                  <input
                    type="checkbox"
                    defaultChecked={alert.checked}
                    className="size-4 accent-emerald-400"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>

        <section className="bento-card md:col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-400">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold tracking-tight text-white">
                  AI providers
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Failover is automatic. Primary is used first.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
              <ShieldCheck className="size-3" />
              Healthy
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
              <div>
                <p className="text-[12px] font-medium text-white">OpenAI GPT-4o</p>
                <p className="text-[10px] text-zinc-500">Primary · 120ms</p>
              </div>
              <span className="size-2 rounded-full bg-emerald-400" />
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
              <div>
                <p className="text-[12px] font-medium text-white">Gemini 1.5 Pro</p>
                <p className="text-[10px] text-zinc-500">Fallback · standby</p>
              </div>
              <span className="size-2 rounded-full bg-amber-400" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
