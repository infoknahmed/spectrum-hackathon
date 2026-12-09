"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Bot,
  ScrollText,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type SidebarItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href: string;
};

const menuItems: SidebarItem[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { key: "agents", label: "Agents", icon: Bot, href: "/dashboard/agent" },
  { key: "logs", label: "Logs", icon: ScrollText, href: "/dashboard" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-border bg-background text-foreground shadow-sm md:flex">
      <div className="flex items-center gap-2 px-4 pt-6 pb-4">
        <Wallet className="h-5 w-5 text-emerald-500" />
        <h2 className="text-lg font-bold tracking-wider">CashFlow OS</h2>
      </div>

      <nav className="flex flex-col space-y-1 px-2">
        {menuItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                isActive && "bg-accent text-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-6 py-4">
        <span className="text-xs text-muted-foreground">Freebuff</span>
      </div>
    </aside>
  );
}
