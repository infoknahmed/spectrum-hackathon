"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  Bot,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  PlayCircle,
  Search,
  Settings,
  User,
  Workflow,
  Zap,
} from "lucide-react";
import { AiStatusPill } from "@/components/dashboard/ai-status-pill";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Agents", href: "/dashboard/agent", icon: Bot },
  { label: "Workflows", href: "/workflows", icon: Workflow },
  { label: "Runs", href: "/runs", icon: PlayCircle },
  { label: "Settings", href: "/settings", icon: Settings },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNav() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-3 z-40 mx-auto flex w-full items-center justify-between gap-3 rounded-full border border-white/[0.06] bg-zinc-900/80 px-3 py-2 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        {/* Brand */}
        <Link
          href="/dashboard"
          className="group flex shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
          aria-label="OpsPilot home"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-white text-black shadow-[0_4px_18px_rgba(255,255,255,0.12)] transition-transform duration-300 group-hover:rotate-6">
            <Zap className="size-[18px] fill-black" strokeWidth={2.4} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">OpsPilot</span>
        </Link>

        {/* Desktop links */}
        <nav
          className="hidden items-center rounded-full bg-zinc-800/60 p-1 md:flex"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors lg:px-5",
                  active ? "text-black" : "text-zinc-400 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-white"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 400, damping: 32 }
                    }
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("opspilot:open-command"))}
            className="group flex size-10 items-center justify-center gap-2 rounded-full bg-zinc-800/60 text-zinc-400 transition-colors hover:bg-zinc-700/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 lg:w-auto lg:px-3"
            aria-label="Search and commands (Ctrl+K)"
          >
            <Search className="size-4" />
            <span className="hidden items-center gap-1 lg:flex">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] font-medium text-zinc-500">
                Ctrl
              </kbd>
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] font-medium text-zinc-500">
                K
              </kbd>
            </span>
          </button>

          <Suspense
            fallback={
              <div className="flex h-10 items-center gap-2 rounded-full border border-white/[0.06] bg-zinc-800/60 px-3">
                <span className="size-1.5 animate-pulse rounded-full bg-zinc-500" />
                <span className="text-[11px] font-medium text-zinc-500">AI</span>
              </div>
            }
          >
            <AiStatusPill />
          </Suspense>

          <button
            type="button"
            className="relative hidden size-10 place-items-center rounded-full bg-zinc-800/60 text-zinc-400 transition-colors hover:bg-zinc-700/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:grid"
            aria-label="Notifications"
          >
            <Bell className="size-4" />
            <span className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-emerald-400 ring-2 ring-zinc-900" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-1.5 rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
            >
              <span className="rounded-full bg-gradient-to-br from-lime-300 via-emerald-400 to-cyan-400 p-[2px]">
                <span className="grid size-9 place-items-center rounded-full bg-zinc-900 text-[11px] font-semibold tracking-tight text-white">
                  AK
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "hidden size-3.5 text-zinc-500 transition-transform sm:block",
                  menuOpen && "rotate-180"
                )}
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  aria-label="Account menu"
                  initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-full z-50 mt-3 w-56 overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900/95 p-1.5 shadow-2xl backdrop-blur-xl"
                >
                  <div className="px-3 py-2.5">
                    <p className="text-sm font-medium text-white">Aarav Kapoor</p>
                    <p className="truncate text-[11px] text-zinc-500">aarav@opspilot.app</p>
                  </div>
                  <div className="my-1 h-px bg-white/[0.06]" />
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <User className="size-4" />
                    Profile
                  </Link>
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Settings className="size-4" />
                    Preferences
                  </Link>
                  <Link
                    href="/login"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-red-400 transition-colors hover:bg-red-400/10"
                  >
                    <LogOut className="size-4" />
                    Logout
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile floating tab bar */}
      <nav
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full border border-white/[0.08] bg-zinc-900/90 p-1.5 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl md:hidden"
        aria-label="Primary mobile"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-full py-2 text-[10px] font-medium transition-colors",
                active ? "bg-white text-black" : "text-zinc-500 hover:text-white"
              )}
            >
              <item.icon className="size-4" strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
