"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Bot,
  ScrollText,
  Settings,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";

type Command = {
  value: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  onSelect?: () => void;
};

export function CommandPalette({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  // Keyboard shortcut: Ctrl+K or Cmd+K toggles, Escape closes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const commands: Command[] = useMemo(
    () => [
      {
        value: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/dashboard",
        onSelect: () => setOpen(false),
      },
      {
        value: "agents",
        label: "Agents",
        icon: Bot,
        href: "/dashboard/agent",
        onSelect: () => setOpen(false),
      },
      {
        value: "logs",
        label: "Logs",
        icon: ScrollText,
        href: "/dashboard",
        onSelect: () => setOpen(false),
      },
      {
        value: "settings",
        label: "Settings",
        icon: Settings,
        href: "/settings",
        onSelect: () => setOpen(false),
      },
    ],
    []
  );

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  if (!open) return null;

  const handleSelect = (command: Command) => {
    command.onSelect?.();
    if (command.href) router.push(command.href);
    setOpen(false);
    setQuery("");
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${className ?? ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => setOpen(false)}
      />

      <div className="relative z-50 mx-auto mt-24 w-full max-w-md rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xl font-bold">Command Palette</span>
          <button
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Select a command or start typing..."
            className="w-full rounded-md border border-input bg-transparent py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="mt-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              No commands found. Try pressing Ctrl+K again.
            </p>
          ) : (
            filtered.map((command) => (
              <button
                key={command.value}
                onClick={() => handleSelect(command)}
                className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              >
                <command.icon className="h-4 w-4 shrink-0" />
                <span className="font-medium">{command.label}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
