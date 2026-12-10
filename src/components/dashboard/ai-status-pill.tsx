"use client";

import { useQuery } from "@tanstack/react-query";
import { XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type AiHealthStatus = {
  provider: string;
  latency: number;
  status: "ok" | "degraded" | "down";
};

interface AiStatusPillProps {
  className?: string;
}

export function AiStatusPill({ className }: AiStatusPillProps = {}) {
  const { data, error, isLoading } = useQuery<AiHealthStatus, Error>({
    queryKey: ["/api/v1/ai/health"],
    queryFn: async () => {
      const res = await fetch("/api/v1/ai/health");
      if (!res.ok) {
        throw new Error("AI health check failed");
      }
      return res.json();
    },
    staleTime: 30_000,
    gcTime: 60_000,
  });

  if (isLoading) {
    return (
      <div
        className={cn(
          "flex h-10 items-center gap-2 rounded-full border border-white/[0.06] bg-zinc-800/60 px-3",
          className
        )}
        aria-label="Checking AI status"
      >
        <span className="size-1.5 animate-pulse rounded-full bg-zinc-400" />
        <span className="hidden text-[11px] font-medium text-zinc-400 sm:inline">Checking</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        className={cn(
          "flex h-10 items-center gap-2 rounded-full border border-red-400/20 bg-red-400/10 px-3 text-red-400",
          className
        )}
        aria-label="AI service unavailable"
      >
        <XCircle className="size-3.5 shrink-0" />
        <span className="hidden text-[11px] font-medium sm:inline">AI offline</span>
      </div>
    );
  }

  const tone = {
    ok: {
      pill: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
      dot: "bg-emerald-400",
    },
    degraded: {
      pill: "border-amber-400/20 bg-amber-400/10 text-amber-300",
      dot: "bg-amber-400",
    },
    down: {
      pill: "border-red-400/20 bg-red-400/10 text-red-400",
      dot: "bg-red-400",
    },
  }[data.status];

  return (
    <div
      className={cn(
        "flex h-10 items-center gap-2 rounded-full border px-3 transition-colors",
        tone.pill,
        className
      )}
      title={`${data.provider} · ${data.latency}ms latency`}
      aria-label={`AI status: ${data.status}, ${data.provider}, ${data.latency} milliseconds`}
    >
      <span className="relative flex size-2 shrink-0">
        <span
          className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", tone.dot)}
        />
        <span className={cn("relative inline-flex size-2 rounded-full", tone.dot)} />
      </span>
      <span className="hidden text-[11px] font-medium tracking-tight sm:inline">
        AI {data.status === "ok" ? "online" : data.status}
      </span>
      <span className="num hidden text-[10px] text-zinc-400 lg:inline">{data.latency}ms</span>
    </div>
  );
}
