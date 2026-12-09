"use client";

import { useState } from "react";
import { AiStatusPill } from "@/components/dashboard/ai-status-pill";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { UserCircleIcon, MenuIcon } from "lucide-react";

type TopbarProps = {
  className?: string;
};

const userDropdownItems = [
  { label: "Profile", icon: UserCircleIcon, href: "/profile" },
  { label: "Settings", icon: Settings, href: "/settings" },
  { label: "Help", icon: MenuIcon, href: "/help" },
  { label: "Sign out", icon: MenuIcon, href: "/login", variant: "destructive" },
];

export const Topbar = ({ className }: TopbarProps = {}) => {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-background/90 backdrop-blur-sm border-b border-border",
        "shadow-sm",
        className
      )}
    >
      <div className="max-w-[1800px] mx-auto px-6 h-16 flex items-center justify-between">
        {/* Left: Brand/Logo */}
        <div className="flex items-center gap-3">
          <motion.span
            className="w-8 h-8 rounded-md flex items-center justify-center"
            initial="initial"
            animate="animate"
            variants={{
              initial: { scale: 0, opacity: 0 },
              animate: { scale: 1, opacity: 1, transition: { duration: 0.5 } },
            }}
          >
            <Button
              variant="ghost"
              size="icon"
              className="p-1"
              aria-label="Menu"
            >
              <MenuIcon size="18" />
            </Button>
          </motion.span>
          <h1 className="text-xl font-boldtracking-wider">Dashboard</h1>
        </div>

        {/* Center: AI Status Pill */}
        <div className="hidden md:block">
          <AiStatusPill />
        </div>

        {/* Right: User profile */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(!open)}
            aria-label="User menu"
          >
            <UserCircleIcon size="20" />
          </Button>

          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative inline-flex"
          >
            <Button
              variant="ghost"
              size="default"
              className="hidden md:block"
            >
              Profile
            </Button>

            <motion.div
              className={cn(
                "absolute right-0 mt-2 w-56 rounded-md bg-popover px-4 py-3 shadow-lg ring-1 ring-black/5 z-50",
                "data-[state=open]:animate-in",
                "data-[state=closed]:animate-out",
                "data-[state=closed]:duration-300"
              )}
              role="menu"
              aria-orientation="vertical"
              aria-labelledby="user-menu-label"
              style={{
                transitionProperty: "max-height, opacity, visibility",
                transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
                transitionDuration: "0.2s",
              }}
            >
              <span
                id="user-menu-label"
                className="sr-only"
              >User menu</span>
              {userDropdownItems.map((item) => (
                <Button
                  key={item.label}
                  variant={item.variant || "default"}
                  size="default"
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent/10"
                  onClick={() => setOpen(false)}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Button>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </header>
  );
};