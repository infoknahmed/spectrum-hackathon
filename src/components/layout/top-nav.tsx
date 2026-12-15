"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import { Bell, ChevronDown, LogOut, Settings, User } from "lucide-react";
import { AiStatusPill } from "@/components/dashboard/ai-status-pill";
import { DotGridGlyph } from "@/components/hud/DotGridGlyph";
import { PillButton } from "@/components/hud/PillButton";
import { layoutSpring } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/dashboard" },
  { label: "Agents", href: "/dashboard/agent" },
  { label: "Risk", href: "/risk" },
  { label: "Workflows", href: "/workflows" },
  { label: "Runs", href: "/runs" },
  { label: "Billing", href: "/billing" },
  { label: "Inventory", href: "/inventory" },
  { label: "Import", href: "/import" },
  { label: "QR", href: "/qr" },
  { label: "Settings", href: "/settings" },
] as const;

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNav() {
  const pathname = usePathname();
  const { reduce } = useMotionSafe();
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
      <header className="sticky top-0 z-40 border-b border-hair bg-ink-950/90 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-[3px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="OpsPilot home"
          >
            <span className="grid size-7 place-items-center border border-white/25 font-mono text-[10px] uppercase tracking-[0.1em] text-white">
              OP
            </span>
            <span className="font-display text-[17px] leading-none tracking-[-0.01em] text-white">
              OpsPilot
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-8 items-center rounded-[3px] px-3 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors",
                    active ? "text-white" : "text-white/60 hover:text-white"
                  )}
                >
                  {active ? (
                    <m.span
                      layoutId="nav-active"
                      transition={reduce ? { duration: 0 } : layoutSpring}
                      className="absolute inset-0 rounded-[3px] bg-white/10"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("opspilot:open-command"))}
              className="group flex h-8 items-center gap-2 rounded-[3px] border border-white/15 px-2.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Search and commands (Ctrl+K)"
            >
              <DotGridGlyph />
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] lg:inline">
                Jump
              </span>
            </button>

            <Suspense
              fallback={<span className="h-8 w-20 rounded-[3px] border border-white/15" />}
            >
              <AiStatusPill className="hidden sm:flex" />
            </Suspense>

            <button
              type="button"
              className="relative hidden size-8 place-items-center rounded-[3px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:grid"
              aria-label="Notifications"
            >
              <Bell className="size-3.5" aria-hidden="true" />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-warn" />
            </button>

            <PillButton href="/dashboard/agent" className="hidden sm:inline-flex">
              Run
            </PillButton>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-1 rounded-[3px] p-0.5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <span className="grid size-7 place-items-center rounded-[3px] border border-white/25 font-mono text-[10px] uppercase text-white">
                  AK
                </span>
                <ChevronDown
                  className={cn(
                    "hidden size-3 text-white/50 transition-transform sm:block",
                    menuOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <m.div
                    role="menu"
                    aria-label="Account menu"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-full z-50 mt-2 w-52 rounded-[4px] border border-white/10 bg-ink-900/80 p-1.5 shadow-2xl backdrop-blur-xl"
                  >
                    <div className="px-2.5 py-2">
                      <p className="text-sm text-white">Aarav Kapoor</p>
                      <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
                        aarav@opspilot.app
                      </p>
                    </div>
                    <div className="my-1 h-px bg-white/10" />
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[13px] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <User className="size-3.5" aria-hidden="true" />
                      Profile
                    </Link>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[13px] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Settings className="size-3.5" aria-hidden="true" />
                      Preferences
                    </Link>
                    <Link
                      href="/login"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[13px] text-loss transition-colors hover:bg-loss/10"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      Sign out
                    </Link>
                  </m.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile tab bar */}
      <nav
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-1 rounded-[4px] border border-white/10 bg-ink-950/90 p-1.5 backdrop-blur-md md:hidden"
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
                "flex flex-1 items-center justify-center rounded-[3px] py-2 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors",
                active ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
