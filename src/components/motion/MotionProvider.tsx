"use client";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";

/**
 * Root motion provider. `domAnimation` is the cheap bundle: the authenticated
 * shell upgrades to `domMax` locally where `layoutId` is used.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
