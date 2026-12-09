import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Dashboard - Freebuff",
  description: "Premium SaaS Dashboard",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        inter.variable,
        "font-sans",
        "antialiased"
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Topbar />
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden">
          <motion.div
            className="flex-1 w-full"
            style={{
              transitionProperty: "opacity, transform",
              transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
              transitionDuration: "0.4s",
            }}
          >
            <motion.AnimatePresence
              exitBeforeEnter
              className="w-full h-full"
            >
              {children}
            </motion.AnimatePresence>
          </motion.div>
        </main>

        <CommandPalette />
      </body>
    </html>
  );
}