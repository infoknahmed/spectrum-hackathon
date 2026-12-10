"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bot,
  CornerDownLeft,
  LayoutDashboard,
  PlayCircle,
  Search,
  Settings,
  Sparkles,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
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
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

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
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={cn("fixed inset-0 z-50", className)}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <button
            type="button"
            aria-label="Close command palette"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative mx-auto mt-[10vh] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-900/95 text-zinc-100 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-4">
              <Search className="size-4 shrink-0 text-zinc-500" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelected(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search pages, agents, actions..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                aria-label="Search commands"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close command palette"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-zinc-300">No results for “{query}”</p>
                  <p className="mt-1 text-xs text-zinc-500">Try “agents”, “runs” or “settings”.</p>
                </div>
              ) : (
                <>
                  <p className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                    Navigate
                  </p>
                  {filtered.map((command, index) => (
                    <button
                      key={command.value}
                      type="button"
                      onMouseEnter={() => setSelected(index)}
                      onClick={() => runCommand(command)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
                        index === selected
                          ? "bg-white/[0.07] text-white"
                          : "text-zinc-300 hover:bg-white/[0.04]"
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-xl border",
                          index === selected
                            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                            : "border-white/[0.06] bg-white/[0.03] text-zinc-400"
                        )}
                      >
                        <command.icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{command.label}</span>
                        <span className="block truncate text-[11px] text-zinc-500">
                          {command.hint}
                        </span>
                      </span>
                      {index === selected && (
                        <CornerDownLeft className="size-3.5 shrink-0 text-zinc-500" />
                      )}
                    </button>
                  ))}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5 text-[10px] text-zinc-500">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans">
                    ↑
                  </kbd>
                  <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans">
                    ↓
                  </kbd>
                  navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans">
                    ↵
                  </kbd>
                  open
                </span>
              </div>
              <span className="flex items-center gap-1 text-emerald-400/80">
                <Sparkles className="size-3" />
                OpsPilot command bar
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
