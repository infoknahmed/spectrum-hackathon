"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Check, X } from "lucide-react";
import { getAiHealth, type AiHealthStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

interface AiStatusPillProps {
  className?: string;
}

/** AI health. Status always carries a word and an icon, never color alone. */
export function AiStatusPill({ className }: AiStatusPillProps = {}) {
  const { data, error, isLoading } = useQuery<AiHealthStatus, Error>({
    queryKey: ["ai-health"],
    queryFn: () => getAiHealth(),
    staleTime: 60_000,
    gcTime: 300_000,
  });

  if (isLoading) {
    return (
      <div
        className={cn(
          "flex h-8 items-center gap-2 rounded-[3px] border border-white/15 px-2.5",
          className
        )}
        aria-label="Checking AI status"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
          AI · checking
        </span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        className={cn(
          "flex h-8 items-center gap-2 rounded-[3px] border border-loss/40 px-2.5 text-loss",
          className
        )}
        aria-label="AI service unavailable"
      >
        <X className="size-3 shrink-0" aria-hidden="true" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em]">AI offline</span>
      </div>
    );
  }

  const tone = {
    ok: { className: "border-gain/35 text-gain", Icon: Check, label: "AI online" },
    degraded: { className: "border-warn/35 text-warn", Icon: AlertTriangle, label: "AI degraded" },
    down: { className: "border-loss/40 text-loss", Icon: X, label: "AI down" },
  }[data.status];

  return (
    <div
      className={cn(
        "flex h-8 items-center gap-2 rounded-[3px] border px-2.5",
        tone.className,
        className
      )}
      title={`${data.provider} · ${data.model} · ${data.latency}ms cached latency`}
      aria-label={`AI status: ${data.status}, ${data.provider}, ${data.latency} milliseconds`}
    >
      <tone.Icon className="size-3 shrink-0" aria-hidden="true" />
      <span className="font-mono text-[10px] uppercase tracking-[0.16em]">{tone.label}</span>
      <span className="hidden font-mono text-[10px] tabular-nums text-white/55 lg:inline">
        {data.latency}ms
      </span>
    </div>
  );
}
