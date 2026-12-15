"use client";

import { m } from "motion/react";
import { useState } from "react";
import { areaFade, lineDraw } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { TickRail } from "@/components/hud/TickRail";
import { formatPaise, formatPaiseCompact } from "@/lib/money";
import type { CashWeek } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

type CashForecastChartProps = {
  weeks: CashWeek[];
};

const TOP = 6;
const HEIGHT = 88;
const GRID_STEPS = [0, 1, 2, 3, 4];

/**
 * 13-week closing balance. The line draws once on mount (`lineDraw`), the area
 * fades in behind it, and later scenario swaps re-render without re-animating.
 */
export function CashForecastChart({ weeks }: CashForecastChartProps) {
  const { safe } = useMotionSafe();
  const [hovered, setHovered] = useState<number | null>(null);

  const balances = weeks.map((week) => week.closing_balance_paise);
  const max = Math.max(...balances, 0);
  const min = Math.min(...balances, 0);
  const span = max - min || 1;

  const toY = (value: number) => TOP + ((max - value) / span) * HEIGHT;
  const zeroY = toY(0);

  const points = balances.map((value, index) => ({
    x: weeks.length > 1 ? (index / (weeks.length - 1)) * 100 : 0,
    y: toY(value),
    value,
    week: weeks[index],
  }));

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(3)} ${point.y.toFixed(3)}`)
    .join(" ");
  const areaPath = `${linePath} L 100 ${zeroY.toFixed(3)} L 0 ${zeroY.toFixed(3)} Z`;
  const gridValues = GRID_STEPS.map((step) => max - (span * step) / 4);

  const active = hovered !== null ? points[hovered] : null;

  return (
    <div className="mt-5">
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3">
        <div className="relative h-48 sm:h-56" aria-hidden="true">
          {gridValues.map((value, index) => (
            <span
              key={`label-${index}`}
              className="absolute right-0 -translate-y-1/2 font-mono text-[10px] tabular-nums text-white/60"
              style={{ top: `${TOP + (HEIGHT / 4) * index}%` }}
            >
              {formatPaiseCompact(value)}
            </span>
          ))}
        </div>

        <div>
          <div
            className="relative h-48 sm:h-56"
            onPointerLeave={() => setHovered(null)}
            role="img"
            aria-label="Thirteen week cash forecast, closing balance by week"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="forecast-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7fa4d5" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#7fa4d5" stopOpacity="0" />
                </linearGradient>
              </defs>

              {GRID_STEPS.map((step) => (
                <line
                  key={`grid-${step}`}
                  x1="0"
                  x2="100"
                  y1={TOP + (HEIGHT / 4) * step}
                  y2={TOP + (HEIGHT / 4) * step}
                  stroke="rgb(255 255 255 / 0.07)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}

              <line
                x1="0"
                x2="100"
                y1={zeroY}
                y2={zeroY}
                stroke="rgb(255 255 255 / 0.22)"
                strokeWidth="1"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />

              {weeks.map((week, index) => {
                const x = weeks.length > 1 ? (index / (weeks.length - 1)) * 100 : 0;
                const outflowHeight = (week.outflow_paise / span) * HEIGHT * 10;
                const inflowHeight = (week.inflow_paise / span) * HEIGHT * 10;
                return (
                  <g key={week.week_number}>
                    {week.outflow_paise > 0 ? (
                      <rect
                        x={x - 0.7}
                        y={zeroY}
                        width="1.4"
                        height={Math.min(outflowHeight, 100 - zeroY)}
                        fill="rgb(255 255 255 / 0.06)"
                      />
                    ) : null}
                    {week.inflow_paise > 0 ? (
                      <rect
                        x={x - 0.7}
                        y={Math.max(zeroY - inflowHeight, 0)}
                        width="1.4"
                        height={Math.min(inflowHeight, zeroY)}
                        fill="rgb(255 255 255 / 0.12)"
                      />
                    ) : null}
                  </g>
                );
              })}

              <m.path
                variants={safe(areaFade)}
                initial="hidden"
                animate="show"
                d={areaPath}
                fill="url(#forecast-area)"
              />
              <m.path
                variants={safe(lineDraw)}
                initial="hidden"
                animate="show"
                d={linePath}
                fill="none"
                stroke="#7fa4d5"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />

              {points.map((point) => (
                <circle
                  key={`dot-${point.week.week_number}`}
                  cx={point.x}
                  cy={point.y}
                  r="0.9"
                  fill="#0f1626"
                  stroke="#7fa4d5"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {/* Hover targets, one per week. Tooltip is solid, never translucent. */}
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
              {points.map((point, index) => (
                <button
                  key={`hit-${point.week.week_number}`}
                  type="button"
                  className="h-full w-full cursor-crosshair bg-transparent focus-visible:outline-1 focus-visible:outline-sky-light"
                  aria-label={`Week ${point.week.week_number}: ${formatPaise(point.value)} closing balance`}
                  onPointerEnter={() => setHovered(index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                />
              ))}
            </div>

            {active ? (
              <div
                className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-[4px] border border-white/15 bg-ink-900 p-2.5 transition-opacity duration-100"
                style={{
                  left: `${Math.min(Math.max(active.x, 6), 94)}%`,
                  transform: "translateX(-50%)",
                }}
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/60">
                  Week {active.week.week_number}
                </p>
                <p className="mt-1 font-mono text-[13px] tabular-nums text-white">
                  {formatPaise(active.value)}
                </p>
                <p className="mt-0.5 font-mono text-[9px] tabular-nums text-white/60">
                  in {formatPaise(active.week.inflow_paise)} · out{" "}
                  {formatPaise(active.week.outflow_paise)}
                </p>
              </div>
            ) : null}
          </div>

          <div className="mt-2 flex justify-between">
            {weeks.map((week) => (
              <span
                key={`x-${week.week_number}`}
                className={cn(
                  "font-mono text-[10px] tabular-nums text-white/60",
                  week.week_number % 2 === 0 && "hidden sm:inline"
                )}
              >
                W{week.week_number}
              </span>
            ))}
          </div>

          <div className="mt-3">
            <TickRail count={weeks.length * 4} majorEvery={4} tickGap={6} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
        <span className="flex items-center gap-1.5">
          <span className="h-px w-4 bg-sky-haze" /> Closing balance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-px bg-white/40" /> Inflow
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-px bg-white/20" /> Outflow
        </span>
      </div>
    </div>
  );
}
