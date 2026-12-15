"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  Bot,
  CornerDownLeft,
  LayoutDashboard,
  PlayCircle,
  Search,
  Settings,
  ShieldAlert,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { modalPanel, modalScrim, SCRIM_CLASS } from "@/components/motion/variants";
import { cn } from "@/lib/utils";

type Command = {
  value: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  href: string;
  keywords?: string;
};

const COMMANDS: Command[] = [
  {
    value: "dashboard",
    label: "Go to Dashboard",
    hint: "Overview",
    icon: LayoutDashboard,
    href: "/dashboard",
    keywords: "home overview cash",
  },
  {
    value: "agents",
    label: "Open Agent Console",
    hint: "Agents",
    icon: Bot,
    href: "/dashboard/agent",
    keywords: "run ai approval",
  },
  {
    value: "risk",
    label: "Open Buyer Risk Desk",
    hint: "Credit intelligence",
    icon: ShieldAlert,
    href: "/risk",
    keywords: "credit score overdue buyers collections",
  },
  {
    value: "workflows",
    label: "Browse Workflows",
    hint: "Automations",
    icon: Workflow,
    href: "/workflows",
    keywords: "automation triggers",
  },
  {
    value: "runs",
    label: "View Agent Runs",
    hint: "Activity",
    icon: PlayCircle,
    href: "/runs",
    keywords: "history logs timeline",
  },
  {
    value: "settings",
    label: "Open Settings",
    hint: "Workspace",
    icon: Settings,
    href: "/settings",
    keywords: "profile account team",
  },
];

export function CommandPalette({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return COMMANDS;
    return COMMANDS.filter((command) =>
      `${command.label} ${command.hint} ${command.keywords ?? ""}`.toLowerCase().includes(needle)
    );
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setSelected(0);
        setOpen((previous) => !previous);
      }
      if (event.key === "Escape") setOpen(false);
    };

    const handleOpen = () => {
      setQuery("");
      setSelected(0);
      setOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("opspilot:open-command", handleOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("opspilot:open-command", handleOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  function runCommand(command: Command) {
    setOpen(false);
    setQuery("");
    router.push(command.href);
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((index) => (filtered.length ? (index + 1) % filtered.length : 0));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelected((index) =>
        filtered.length ? (index - 1 + filtered.length) % filtered.length : 0
      );
    }
    if (event.key === "Enter" && filtered[selected]) {
      event.preventDefault();
      runCommand(filtered[selected]);
    }
    if (event.key === "Tab" && dialogRef.current) {
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("input, button")
      );
      if (focusable.length === 0) return;
      const head = focusable[0];
      const tail = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <div className={cn("fixed inset-0 z-50", className)}>
          <m.button
            type="button"
            aria-label="Close command palette"
            className={cn("absolute inset-0", SCRIM_CLASS)}
            variants={modalScrim}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={() => setOpen(false)}
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-3">
            <m.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              variants={modalPanel}
              initial="hidden"
              animate="show"
              exit="exit"
              className="pointer-events-auto mt-[10vh] w-full max-w-xl overflow-hidden rounded-[4px] border border-white/10 bg-ink-900/80 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            >
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
                <Search className="size-3.5 shrink-0 text-white/50" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelected(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search pages, agents, actions"
                  className="min-w-0 flex-1 bg-transparent font-mono text-[12px] uppercase tracking-[0.12em] text-white outline-none placeholder:text-white/40"
                  aria-label="Search commands"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid size-6 shrink-0 place-items-center rounded-[2px] border border-white/15 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Close command palette"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </div>

              <div className="max-h-[52vh] overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm text-white">No results for “{query}”</p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
                      Try agents, runs or settings
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="px-2.5 pb-1 pt-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-white/60">
                      Navigate
                    </p>
                    {filtered.map((command, index) => (
                      <button
                        key={command.value}
                        type="button"
                        onMouseEnter={() => setSelected(index)}
                        onClick={() => runCommand(command)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-[3px] px-2.5 py-2.5 text-left transition-colors",
                          index === selected
                            ? "bg-white/10 text-white"
                            : "text-white/75 hover:bg-white/[0.05]"
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-[3px] border",
                            index === selected
                              ? "border-white/25 text-white"
                              : "border-white/10 text-white/60"
                          )}
                        >
                          <command.icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px]">{command.label}</span>
                          <span className="block truncate font-mono text-[9px] uppercase tracking-[0.16em] text-white/60">
                            {command.hint}
                          </span>
                        </span>
                        {index === selected ? (
                          <CornerDownLeft className="size-3.5 shrink-0 text-white/50" aria-hidden="true" />
                        ) : null}
                      </button>
                    ))}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">
                <span>↑ ↓ navigate · ↵ open</span>
                <span>OpsPilot command bar</span>
              </div>
            </m.div>
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
