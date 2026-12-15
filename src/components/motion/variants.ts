import type { Transition, Variants } from "motion/react";

/** Restrained, editorial easing. Matches --ease-hud in globals.css. */
export const EASE_HUD: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** @deprecated Use `fadeUp` instead */
export const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
/** @deprecated Use `EASE_HUD` instead */
export const EASE_STANDARD: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** fadeUp: hidden y:8 → show y:0, 300ms, ease [0.22,1,0.36,1] */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_HUD } },
};

/** @deprecated Use `fadeUp` instead */
export const bentoCard: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_EXPO } },
};

/** stagger show with 0.05s stagger, 0.08s delayChildren */
export const stagger: Variants = {
  show: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.08,
    },
  },
};

/** @deprecated Use `stagger` instead */
export const staggerTight: Variants = {
  show: { transition: { staggerChildren: 0.035 } },
};

/** eventIn: hidden y:6 → show y:0, 220ms, ease [0.22,1,0.36,1] */
export const eventIn: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_HUD } },
};

/** pillIn: hidden scale:0.96 → show scale:1, 180ms */
export const pillIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.18 } },
};

/** tickIn: hidden scaleX:0 originX:0 → show scaleX:1, 250ms, ease [0.22,1,0.36,1] */
export const tickIn: Variants = {
  hidden: { scaleX: 0, originX: 0 },
  show: { scaleX: 1, transition: { duration: 0.25, ease: EASE_HUD } },
};

/** labelSwap: enter y:4, exit y:-4, duration 0.18, AnimatePresence mode="wait" */
export const labelSwap: Variants = {
  enter: { opacity: 0, y: 4, transition: { duration: 0.18 } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.18 } },
};

/** exitSlide: exit x:24, 200ms */
export const exitSlide: Variants = {
  exit: { opacity: 0, x: 24, transition: { duration: 0.2 } },
};

/** drawLine: hidden pathLength:0 → show pathLength:1, 900ms, ease [0.22,1,0.36,1] */
export const drawLine: Variants = {
  hidden: { pathLength: 0 },
  show: {
    pathLength: 1,
    transition: { duration: 0.9, ease: EASE_HUD },
  },
};

/** @deprecated Use `hairlineDrawY` / `hairlineDrawX` from globals.css keyframes instead */
export const hairlineDrawY: Variants = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { duration: 0.9, ease: EASE_STANDARD } },
};

/** @deprecated Use `hairlineDrawX` from globals.css keyframes instead */
export const hairlineDrawX: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.9, ease: EASE_STANDARD } },
};

/** bandIn: hidden opacity:0 → show opacity:1, 400ms, delay 500ms */
export const bandIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, delay: 0.5 } },
};

/** @deprecated Use `layoutSpring` from motion if needed */
export const layoutSpring: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.8,
};

/** pageEnter: hidden y:8 → show y:0, 200ms, ease standard */
export const pageEnter: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_HUD } },
};

/** @deprecated Use `fadeIn` instead */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: "easeOut" } },
};

/** @deprecated Use `modalScrim` from globals.css instead */
export const modalScrim: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

/** @deprecated Use `fadeUp` instead */
export const areaFade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.6, delay: 0.5 } },
};

/** @deprecated Use `drawLine` instead */
export const lineDraw: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { duration: 1.1, ease: EASE_EXPO },
      opacity: { duration: 0.2 },
    },
  },
};

/** @deprecated Use `modalPanel` from motion if needed */
export const modalPanel: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_STANDARD },
  },
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.15 } },
};

/** @deprecated Use SCRIM_CLASS from globals.css instead */
export const SCRIM_CLASS = "bg-ink-950/60 backdrop-blur-sm";

/** @deprecated Use `eventIn` instead */
export const rowEnter: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_STANDARD } },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2 } },
};