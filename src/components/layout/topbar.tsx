"use client";

import { useState } from "react";
import Link from "next/link";
import { AiStatusPill } from "@/components/dashboard/ai-status-pill";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  CircleUserRound,
  Menu,
  User,
  Settings,
  CircleHelp,
  LogOut,
  type LucideIcon,
} from "lucide-react";

type TopbarProps = {
  className?: string;
};

type UserMenuItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  destructive?: boolean;
};

const userDropdownItems: UserMenuItem[] = [
  { label: "Profile", icon: User, href: "/profile" },
  { label: "Settings", icon: Settings, href: "/settings" },
  { label: "Help", icon: CircleHelp, href: "/help" },
  { label: "Sign out", icon: LogOut, href: "/login", destructive: true },
];

export function Topbar({ className }: TopbarProps = {}) {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-background/90 shadow-sm backdrop-blur-sm",
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1800px] items-center justify-between px-6">
        {/* Left: Brand/Logo */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="p-1" aria-label="Menu">
            <Menu size={18} />
          </Button>
          <h1 className="text-xl font-bold tracking-wider">Dashboard</h1>
        </div>

        {/* Center: AI Status Pill */}
        <div className="hidden md:block">
          <AiStatusPill />
        </div>

        {/* Right: User profile */}
        <div className="relative flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(!open)}
            aria-label="User menu"
            aria-expanded={open}
            aria-haspopup="menu"
          >
            <CircleUserRound size={20} />
          </Button>

          {open && (
            <div
              role="menu"
              aria-label="User menu"
              className="absolute right-0 top-full z-50 mt-2 w-56 rounded-md border border-border bg-popover px-2 py-2 text-popover-foreground shadow-lg"
            >
              {userDropdownItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground",
                    item.destructive && "text-destructive hover:bg-destructive/10 hover:text-destructive"
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
