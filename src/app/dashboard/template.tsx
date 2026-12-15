"use client";

import { m } from "motion/react";
import { pageEnter } from "@/components/motion/variants";

/** Global page transition for the dashboard tree. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <m.div variants={pageEnter} initial="hidden" animate="show">
      {children}
    </m.div>
  );
}
