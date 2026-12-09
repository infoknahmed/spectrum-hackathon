"use client";

import { useQuery } from "@tanstack/react-query";
import { Pulse, AlertCircle, XCircle, Globe } from "lucide-react";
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
  const {
    data,
    error,
    isLoading,
  } = useQuery<AiHealthStatus, Error>({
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

  const statusClassMap = {
    ok: "bg-green-500/20 text-green-400",
    degraded: "bg-amber-500/20 text-amber-400",
    down: "bg-red-500/20 text-red-400",
  };

  const dotClassMap = {
    ok: "animate-pulse bg-green-500",
    degraded: "bg-amber-500",
    down: "bg-red-500",
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full animate-pulse bg-muted/50" />
        <span className="text-muted-foreground">Checking AI status...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3">
        <XCircle className="text-red-400 w-3 h-3" />
        <span className="text-red-400">AI service unavailable</span>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const statusClass = statusClassMap[data.status];
  const dotClass = dotClassMap[data.status];

  return (
    <div className={cn(
      "flex items-center gap-2 rounded-full border px-4 py-2 bg-background/50 backdrop-blur-sm",
      statusClass,
      className
    )}>
      <div className={cn("w-3 h-3 rounded-full", dotClass)} />
      <span className="text-sm font-medium text-foreground">
        {data.provider} | {data.latency}ms
      </span>
    </div>
  );
}