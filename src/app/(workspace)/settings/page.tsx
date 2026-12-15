"use client";

import { useState } from "react";
import { m } from "motion/react";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/hud/Chip";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { PillButton } from "@/components/hud/PillButton";
import { SectionTag } from "@/components/hud/SectionTag";
import { layoutSpring } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Input } from "@/components/ui/input";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "alerts", label: "Alerts" },
  { id: "providers", label: "AI providers" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const FIELD =
  "mt-2 h-9 w-full rounded-[3px] border-white/15 bg-white/[0.04] font-sans text-[13px] text-white placeholder:text-white/40 focus-visible:border-sky-light focus-visible:ring-2 focus-visible:ring-sky-light focus-visible:ring-offset-0";

const ALERTS = [
  { label: "Approval requests", detail: "Push + email", checked: true },
  { label: "Cash runway warnings", detail: "Push", checked: true },
  { label: "Weekly digest", detail: "Email · Monday", checked: false },
];

export default function SettingsPage() {
  const { reduce } = useMotionSafe();
  const [tab, setTab] = useState<TabId>("profile");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionTag>Workspace</SectionTag>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
            Settings.
          </h1>
          <p className="mt-2 font-sans text-sm leading-6 text-white/75">
            Manage your workspace, alerts and AI providers.
          </p>
        </div>
        <Chip>Pro plan · renews Jan 1</Chip>
      </div>

      <div className="relative flex items-center gap-5 border-b border-hair" role="tablist" aria-label="Settings sections">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative pb-2.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
                active ? "text-white" : "text-white/60 hover:text-white"
              )}
            >
              {item.label}
              {active ? (
                <m.span
                  layoutId="tab-underline-settings"
                  transition={reduce ? { duration: 0 } : layoutSpring}
                  className="absolute inset-x-0 -bottom-px h-px bg-white"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {tab === "profile" ? (
        <section className="card-surface">
          <MonoLabel>Profile</MonoLabel>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                Full name
              </span>
              <Input defaultValue="Aarav Kapoor" className={FIELD} />
            </label>
            <label className="block">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                Role
              </span>
              <Input defaultValue="Owner" readOnly className={cn(FIELD, "text-white/60")} />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                Email
              </span>
              <Input type="email" defaultValue="aarav@opspilot.app" className={FIELD} />
            </label>
            <label className="block">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                Business
              </span>
              <Input defaultValue="Kapoor Electricals" className={FIELD} />
            </label>
            <label className="block">
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/70">
                Currency
              </span>
              <Input defaultValue="INR · Indian Rupee" readOnly className={cn(FIELD, "text-white/60")} />
            </label>
          </div>
          <div className="mt-5">
            <PillButton type="button">Save changes</PillButton>
          </div>
        </section>
      ) : null}

      {tab === "alerts" ? (
        <section className="card-surface">
          <MonoLabel>Alerts</MonoLabel>
          <p className="mt-2 font-sans text-sm text-white/75">Choose what reaches you.</p>
          <div className="mt-4 space-y-2">
            {ALERTS.map((alert) => (
              <label
                key={alert.label}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-white/10 px-3.5 py-3"
              >
                <span>
                  <span className="block text-[13px] text-white">{alert.label}</span>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                    {alert.detail}
                  </span>
                </span>
                <input
                  type="checkbox"
                  defaultChecked={alert.checked}
                  className="size-4 accent-sky-light"
                />
              </label>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "providers" ? (
        <section className="card-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <MonoLabel>AI providers</MonoLabel>
              <p className="mt-2 font-sans text-sm text-white/75">
                Failover is automatic. The primary is used first.
              </p>
            </div>
            <Chip>Healthy</Chip>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { name: "OpenAI GPT-4o", detail: "Primary · 120ms", tone: "bg-gain" },
              { name: "Gemini 1.5 Pro", detail: "Fallback · standby", tone: "bg-warn" },
            ].map((provider) => (
              <div
                key={provider.name}
                className="flex items-center justify-between rounded-[4px] border border-white/10 px-4 py-3.5"
              >
                <div>
                  <p className="text-[13px] text-white">{provider.name}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                    {provider.detail}
                  </p>
                </div>
                <span className={cn("size-2 rounded-[1px]", provider.tone)} aria-hidden="true" />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
