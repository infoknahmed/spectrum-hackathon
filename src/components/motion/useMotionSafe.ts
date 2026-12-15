"use client";

import { useReducedMotion, type TargetAndTransition, type Variants } from "motion/react";

const opacityOnly: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0 } },
};

const containerOpacityOnly: Variants = {
  hidden: {},
  show: { transition: {} },
};

/** Neutral value for every transform key the design system animates. */
const NEUTRAL_TRANSFORM: Record<string, number> = {
  x: 0,
  y: 0,
  z: 0,
  translateX: 0,
  translateY: 0,
  translateZ: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  scaleZ: 1,
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  rotateZ: 0,
  skew: 0,
  skewX: 0,
  skewY: 0,
};

function isContainer(variants: Variants): boolean {
  const show = variants.show;
  return typeof show === "object" && show !== null && "transition" in show;
}

/**
 * A reduced-motion `show` state must still carry the neutral value of every
 * transform its `hidden` state started from. Without them the server-rendered
 * `transform: scaleY(0)` would never be overwritten (Motion skips transforms
 * under reduced motion), leaving drawn lines and ticks invisible. MotionConfig
 * applies these neutral values instantly, so nothing visibly moves.
 */
function neutralFor(hidden: TargetAndTransition | undefined): Record<string, number> {
  if (!hidden || typeof hidden !== "object") return {};
  const neutral: Record<string, number> = {};
  for (const key of Object.keys(hidden)) {
    if (key in NEUTRAL_TRANSFORM) neutral[key] = NEUTRAL_TRANSFORM[key];
  }
  return neutral;
}

/**
 * `{ reduce, safe }` — `safe(variants)` swaps in an opacity-only show/hidden
 * when the user asked for reduced motion.
 */
export function useMotionSafe() {
  const reduce = useReducedMotion() ?? false;

  function safe(variants: Variants): Variants {
    if (!reduce) return variants;
    if (isContainer(variants)) return containerOpacityOnly;

    return {
      hidden: opacityOnly.hidden,
      show: {
        ...opacityOnly.show,
        ...neutralFor(variants.hidden as TargetAndTransition | undefined),
        transition: { duration: 0 },
      },
    };
  }

  return { reduce, safe };
}
