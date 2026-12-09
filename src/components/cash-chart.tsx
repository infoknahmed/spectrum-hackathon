"use client";

import * as React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";

interface CashWeek {
  week_number: number;
  inflow_paise: number;
  outflow_paise: number;
  closing_balance_paise: number;
}

interface CashChartProps {
  weeks: CashWeek[];
}

function formatPaise(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `₹${(value / 100_000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}L`;
}

export function CashChart({ weeks }: CashChartProps) {
  const data = weeks.map((week) => ({
    week: `W${week.week_number}`,
    inflow: week.inflow_paise,
    outflow: week.outflow_paise,
    closing_balance: week.closing_balance_paise,
  }));

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart
        data={data}
        margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="week" />
        <YAxis tickFormatter={formatPaise} width={64} />
        <Tooltip
          contentStyle={{ borderRadius: 8 }}
          labelStyle={{ fontWeight: 500 }}
          formatter={(value, name) => [
            formatPaise(typeof value === "number" ? value : Number(value)),
            name === "closing_balance"
              ? "Closing balance"
              : name === "inflow"
                ? "Inflow"
                : "Outflow",
          ]}
        />
        <Legend
          formatter={(value) =>
            value === "closing_balance"
              ? "Closing balance"
              : value === "inflow"
                ? "Inflow"
                : "Outflow"
          }
        />
        <ReferenceLine
          y={0}
          stroke="#ef4444"
          strokeDasharray="6 4"
          label={{
            value: "Zero Cash",
            position: "insideTopRight",
            fill: "#ef4444",
            fontSize: 12,
          }}
        />
        <Line
          type="monotone"
          dataKey="inflow"
          name="inflow"
          stroke="#ef4444"
          strokeWidth={2}
          dot={false}
          fill="none"
        />
        <Line
          type="monotone"
          dataKey="outflow"
          name="outflow"
          stroke="#f97316"
          strokeWidth={2}
          dot={false}
          fill="none"
        />
        <Line
          type="monotone"
          dataKey="closing_balance"
          name="closing_balance"
          stroke="#10b981"
          strokeWidth={3}
          dot={false}
          fill="none"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
