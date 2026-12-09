"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CashChart } from "@/components/cash-chart";
import { motion } from "motion/react";
import { Bot, CheckCircle2, Activity, TrendingDown, TrendingUp, Wallet } from "lucide-react";

const cashWeeks = [
  { week_number: 1, inflow_paise: 0, outflow_paise: 3500000, closing_balance_paise: 6500000 },
  { week_number: 2, inflow_paise: 0, outflow_paise: 1000000, closing_balance_paise: 5500000 },
  { week_number: 3, inflow_paise: 0, outflow_paise: 1200000, closing_balance_paise: 4300000 },
  { week_number: 4, inflow_paise: 0, outflow_paise: 800000, closing_balance_paise: 3500000 },
  { week_number: 5, inflow_paise: 0, outflow_paise: 6000000, closing_balance_paise: -2500000 },
  { week_number: 6, inflow_paise: 5300000, outflow_paise: 0, closing_balance_paise: 2800000 },
  { week_number: 7, inflow_paise: 3800000, outflow_paise: 1000000, closing_balance_paise: 5600000 },
  { week_number: 8, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 5600000 },
  { week_number: 9, inflow_paise: 800000, outflow_paise: 1500000, closing_balance_paise: 4900000 },
  { week_number: 10, inflow_paise: 0, outflow_paise: 2000000, closing_balance_paise: 2900000 },
  { week_number: 11, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 2900000 },
  { week_number: 12, inflow_paise: 0, outflow_paise: 0, closing_balance_paise: 2900000 },
  { week_number: 13, inflow_paise: 0, outflow_paise: 1500000, closing_balance_paise: 1400000 },
];

const totalInflow = cashWeeks.reduce((sum, w) => sum + w.inflow_paise, 0);
const totalOutflow = cashWeeks.reduce((sum, w) => sum + w.outflow_paise, 0);
const currentBalance = cashWeeks[0].closing_balance_paise;

function formatPaise(paise: number): string {
  return `₹${(paise / 100_000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}L`;
}

export default function DashboardPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="p-6 space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
          <p className="text-muted-foreground">Welcome to your AI Agent Command Center.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Inflow (13w)</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-500">{formatPaise(totalInflow)}</p>
            <p className="text-xs text-muted-foreground mt-1">Collections across all customers</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Outflow (13w)</CardTitle>
            <TrendingDown className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-orange-500">{formatPaise(totalOutflow)}</p>
            <p className="text-xs text-muted-foreground mt-1">Bills, reorders and expenses</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatPaise(currentBalance)}</p>
            <p className="text-xs text-muted-foreground mt-1">Cash turns negative in week 5</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle>13-Week Cash Forecast (Likely)</CardTitle>
          <p className="text-sm text-muted-foreground">
            Inflow vs outflow vs closing balance, projected from today.
          </p>
        </CardHeader>
        <CardContent>
          <CashChart weeks={cashWeeks} />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Agents</CardTitle>
            <Bot className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-500">12</p>
            <p className="text-xs text-muted-foreground mt-1">+2 from last hour</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tasks Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">1,492</p>
            <p className="text-xs text-muted-foreground mt-1">+15% from yesterday</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-500">99.9%</p>
            <p className="text-xs text-muted-foreground mt-1">All systems operational</p>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
