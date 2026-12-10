"use client";

import { formatCompactLakh, formatLakh } from "@/lib/format";
import type { CashWeek } from "@/lib/dashboard-data";

type CashForecastChartProps = {
  weeks: CashWeek[];
};

const TOP = 6;
const HEIGHT = 88;

export function CashForecastChart({ weeks }: CashForecastChartProps) {
  const balances = weeks.map((week) => week.closing_balance_paise);
  const allValues = [...balances, 0];
  const max = Math.max(...allValues);
  const min = Math.min(...allValues);
  const span = max - min || 1;

  const toY = (value: number) => TOP + ((max - value) / span) * HEIGHT;
  const zeroY = toY(0);
  const points = balances.map((value, index) => ({
    x: weeks.length > 1 ? (index / (weeks.length - 1)) * 100 : 0,
    y: toY(value),
    value,
    week: weeks[index],
  }));

  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${linePath} L 100 ${zeroY} L 0 ${zeroY} Z`;

  const gridValues = [0, 1, 2, 3, 4].map((step) => max - (span * step) / 4);
  const barWidth = Math.max(100 / Math.max(weeks.length, 1) / 2.4, 2.2);

  return (
    <div className="mt-5">
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-2 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
        <div className="relative h-48 text-right text-[10px] tabular-nums text-zinc-500 sm:h-56">
          {gridValues.map((value, index) => (
            <span
              key={`${value}-${index}`}
              className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
              style={{ top: `${TOP + (HEIGHT / 4) * index}%` }}
            >
              {formatCompactLakh(value)}
            </span>
          ))}
        </div>

        <div>
          <div className="relative h-48 overflow-hidden sm:h-56">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
              role="img"
              aria-label="13-week cash forecast chart"
            >
              <defs>
                <linearGradient id="cash-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
                  <stop offset="70%" stopColor="#10b981" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="cash-line" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#a3e635" />
                  <stop offset="55%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#2dd4bf" />
                </linearGradient>
              </defs>

              {gridValues.map((value, index) => (
                <line
                  key={`grid-${index}`}
                  x1="0"
                  x2="100"
                  y1={TOP + (HEIGHT / 4) * index}
                  y2={TOP + (HEIGHT / 4) * index}
                  stroke="rgba(255,255,255,0.055)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}

              {weeks.map((week, index) => {
                const x = weeks.length > 1 ? (index / (weeks.length - 1)) * 100 : 0;
                const outflowHeight = (week.outflow_paise / span) * HEIGHT;
                const inflowHeight = (week.inflow_paise / span) * HEIGHT;
                return (
                  <g key={week.week_number}>
                    {week.outflow_paise > 0 && (
                      <rect
                        x={x - barWidth / 2}
                        y={zeroY}
                        width={barWidth}
                        height={outflowHeight}
                        rx="0.6"
                        fill="rgba(248,113,113,0.16)"
                      />
                    )}
                    {week.inflow_paise > 0 && (
                      <rect
                        x={x - barWidth / 2}
                        y={zeroY - inflowHeight}
                        width={barWidth}
                        height={inflowHeight}
                        rx="0.6"
                        fill="rgba(163,230,53,0.22)"
                      />
                    )}
                  </g>
                );
              })}

              <line
                x1="0"
                x2="100"
                y1={zeroY}
                y2={zeroY}
                stroke="rgba(248,113,113,0.45)"
                strokeWidth="1"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />

              <path d={areaPath} fill="url(#cash-area)" />
              <path
                d={linePath}
                fill="none"
                stroke="url(#cash-line)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {points.map((point) => (
              <span
                key={point.week.week_number}
                title={`Week ${point.week.week_number}: ${formatLakh(point.value)} closing balance`}
                className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.85)] ring-2 ring-zinc-900/60"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              />
            ))}

            <span
              className="absolute right-0 -translate-y-full pb-1 text-[9px] font-medium uppercase tracking-wider text-red-400/80"
              style={{ top: `${zeroY}%` }}
            >
              zero
            </span>
          </div>

          <div className="mt-2 flex justify-between text-[9px] text-zinc-500 sm:text-[10px]">
            {weeks.map((week) => (
              <span
                key={week.week_number}
                className={week.week_number % 2 === 0 ? "hidden sm:block" : "block"}
              >
                W{week.week_number}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-lime-300" />
          Inflow
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-red-400/70" />
          Outflow
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-emerald-400" />
          Closing balance
        </span>
      </div>
    </div>
  );
}
