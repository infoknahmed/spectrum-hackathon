"use client";

import { useState, useEffect, useKeyboardShortcut } from "react";
import { cmdk } from "@/components/ui/cmdk";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { XIcon } from "lucide-react";
import { SearchIcon } from "lucide-react";

type Command = {
  value: string;
  label: string;
  onSelect: () => void;
  icon?: React.ComponentType;
};

export const CommandPalette = ({
  className,
}: {
  className?: string;
}) => {
  const [open, setOpen] = useState(false);

  // Keyboard shortcut: Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const commands: Command[] = [
    { value: "d", label: "Dashboard", onSelect: () => setOpen(false) },
    { value: "a", label: "Agents", onSelect: () => setOpen(false) },
    { value: "l", label: "Logs", onSelect: () => setOpen(false) },
    { value: "s", label: "Settings", onSelect: () => setOpen(false) },
    { value: "f", label: "Find", onSelect: () => {} },
    { value: "h", label: "Help", onSelect: () => {} },
  ];

  return (
    <motion.div
      className={cn(
        "fixed top-0 left-0 right-0 bottom-0 z-50",
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/40 data-[state=closed]:animate-out data-[state=open]:animate-in",
          "data-[state=open]:duration-500",
          "data-[state=closed]:duration-300"
        )}
      />

      <motion.div
        className={cn(
          "relative z-50 w-full max-w-md mx-auto",
          "data-[state=open]:animate-in",
          "data-[state=closed]:animate-out",
          "data-[state=closed]:duration-300"
        )}
      >
        <cmdk.Root
          open={open}
          onOpenChange={setOpen}
          className="z-50"
        >
          <cmdk.Trigger
            asChild
            className="hidden"
          >
            {/* Trigger is hidden, we use the keyboard shortcut instead */}
          </cmdk.Trigger>

          <cmdk.Portal>
            <cmdk.Overlay
              className="fixed inset-0 bg-black/40"
            />
            <cmdk.Content
              className={cn(
                "relative w-full max-h-[80vh] overflow-y-auto rounded-2xl bg-popover p-6 shadow-xl transform overflow-hidden outline-none sm:max-w-sm",
                "data-[state=open]:animate-in",
                "data-[state=closed]:animate-out",
                "data-[state=closed]:duration-300"
              )}
            >
              <cmdk.Header className="flex items-center justify-between mb-4">
                <cmdk.Title className="text-xl font-bold">Command Palette</cmdk.Title>
                <cmdk.Close className="text-muted-foreground">
                  <XIcon size="16" className="transition-transform" />
                </cmdk.Close>
              </cmdk.Header>

              <cmdk.Input
                placeholder="Select a command or start typing..."
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder-text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <cmdk.Items>
                {commands.map((command) => (
                  <cmdk.Item
                    key={command.value}
                    onSelect={command.onSelect}
                  >
                    <cmdk.ItemContent>
                      <div className="flex items-center gap-3">
                        {command.icon && (
                          <command.icon className="w-4 h-4" />
                        )}
                        <span className="font-medium">{command.label}</span>
                      </div>
                    </cmdk.ItemContent>
                  </cmdk.Item>
                ))}
              </cmdk.Items>

              <cmdk.EmptyState>
                No commands found. Try pressing Ctrl+K again.
              </cmdk.EmptyState>
            </cmdk.Content>
          </cmdk.Portal>
        </cmdk.Root>
      </motion.div>
    </motion.div>
  );
};