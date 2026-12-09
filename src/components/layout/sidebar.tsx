"use client";

import { useState, useEffect } from "react";
import { Menu, X, ChevronDown, LogOut, Settings, Shield, Folder, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type SidebarItem = {
  key: string;
  label: string;
  icon: React.ComponentType;
  href?: string;
};

const menuItems: SidebarItem[] = [
  { key: "dashboard", label: "Dashboard", icon: ChevronDown, href: "/" },
  { key: "agents", label: "Agents", icon: Users, href: "/agents" },
  { key: "logs", label: "Logs", icon: Folder, href: "/logs" },
  { key: "settings", label: "Settings", icon: Settings, href: "/settings" },
];

export const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setCollapsed(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full bg-sidebar text-sidebar-foreground shadow-2xl z-50",
        collapsed ? "width-16" : "width-64",
        "transition-colors"
      )}
    >
      <div className="flex items-center justify-between padding px-6 pt-8">
        <motion.h2
          className="text-lg font-bold tracking-wider"
          initial="initial"
          animate="animate"
          variants={{
            initial: { opacity: 0, x: -20 },
            animate: { opacity: 1, x: 0, transition: { duration: 0.3 } },
          }}
        >
          {collapsed ? "" : "Dashboard"}
        </motion.h2>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-md hover:bg-accent/10"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <X size="20" /> : <Menu size="20" />}
        </button>
      </div>

      <motion.nav
        className="flex flex-col space-y-1 px-2 pt-2 h-full"
        style={{
          width: collapsed ? "16rem" : "64rem",
          transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
        animateIn={{opacity: 1, x: 0}}
        animateOut={{opacity: 0, x: -20}}
        transition={{duration: 0.3}}
      >
        {menuItems.map((item) => (
          <motion.div
            key={item.key}
            className="group flex items-center rounded-md px-3 py-2 text-sm font-medium"
          >
            <item.icon
              className={cn(
                "w-4 h-4 shrink-0 mr-2",
                collapsed ? "order-first block" : "hidden"
              )}
            />
            <span
              className={cn(
                "flex-1",
                collapsed ? "opacity-0" : "transition-opacity"
              )}
            >
              {item.label}
            </span>
          </motion.div>
        ))}
      </motion.nav>

      {/* Bottom section - visible only when expanded */}
      {collapsed ? null : (
        <div className="pt-6">
          <div className="flex items-center justify-between px-6">
            <span className="text-xs text-muted-foreground">Freebuff</span>
          </div>
        </div>
      )}
    </aside>
  );
};