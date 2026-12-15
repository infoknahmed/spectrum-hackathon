# OpsPilot — Motion & Layout System (Phase 0 plan)

Stance: **quiet instrument**. Hairline borders, mono micro-labels, light serif display,
black pill CTA, tick ruler, restrained easing. Choreography only on non-data surfaces.
No scroll-scrubbing, parallax, pixel dissolve, media full-bleeds or text-on-image on any
screen that shows money.

## 1. Recon — what exists today

| Route | File | Notes |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | server redirect → `/dashboard` |
| `/login` | `src/app/login/page.tsx` | client, single card, emulates login, no auth logic |
| `/register` | `src/app/register/page.tsx` | client, orange split marketing panel |
| `/dashboard` | `src/app/dashboard/page.tsx` → `dashboard-view.tsx` | cash forecast + bento, TanStack Query |
| `/dashboard/agent` | `src/app/dashboard/agent/page.tsx` | streamed golden-cache run, approval inbox |
| `/risk` | `src/app/(workspace)/risk/page.tsx` | buyer credit table |
| `/workflows` | `src/app/(workspace)/workflows/page.tsx` | 3 static workflow cards |
| `/runs` | `src/app/(workspace)/runs/page.tsx` | static run list |
| `/settings` | `src/app/(workspace)/settings/page.tsx` | static profile form |
| `/agents` | `src/app/(workspace)/agents/page.tsx` | server redirect → `/dashboard/agent` |

Shells: `src/app/dashboard/layout.tsx` and `src/app/(workspace)/layout.tsx` both render
`AppShell` (`components/layout/app-shell.tsx`: TopNav + CommandPalette).
Shared UI: `components/ui/*` (shadcn **Base UI** style, not Radix), `components/providers.tsx`
(TanStack Query), `lib/api.ts` (golden-cache facade), `lib/golden-cache/*` (data layer, untouched),
`lib/format.ts` (paise helpers, some call sites multiplied by 100).

Stack actually installed: Next **16.5.1**, React 19.3, TypeScript strict, Tailwind **4.3**,
`motion` **15.0.1** (imported as `motion/react`), `lucide-react`, TanStack Query v5, Base UI.
`next.config.ts` uses `cacheComponents` + `partialPrefetching`, so per-request work must stay
inside Suspense/`use client` boundaries as it already does.

## 2. Dependencies

**No new dependencies added.** `motion` (framer) and `lucide-react` are already installed;
geist/newsreader fonts come through `next/font/google`; `Intl` is built in.

Justifications for the two libraries already present (kept, not added):
- `motion` 15 — `LazyMotion` + `m` keeps the initial bundle small; `domAnimation` for auth,
  `domMax` in the app shell because `layoutId` (shared elements) needs layout projection.
- `lucide-react` — existing icon language, tree-shaken per icon.

## 3. Spec → file map

### Tokens / fonts / recipes
| Spec item | File |
| --- | --- |
| `--color-ink-*`, `--color-sky-*`, `--color-hair`, `--color-gain/loss/warn`, `--ease-expo/standard` | `src/app/globals.css` (`@theme`) |
| Newsreader → `--font-display`, Geist → `--font-sans`, Geist Mono → `--font-mono` | `src/app/layout.tsx`, `globals.css` |
| Page / card / label / chip / pill / hairline / glass / grain recipes | `globals.css` (`.card-surface`, `.mono-label`, `.grain`), `components/hud/*` |
| CSS reduced-motion fallback | `globals.css` |

### Motion core
| Spec item | File |
| --- | --- |
| `LazyMotion(domAnimation)` + `MotionConfig reducedMotion="user"` at root | `components/providers.tsx`, `components/motion/MotionProvider.tsx` |
| `LazyMotion(domMax)` for the authenticated shell (layoutId) | `components/layout/app-shell.tsx` |
| All variants + `layoutSpring` + `lineDraw`/`areaFade`/`rowEnter`/modals | `components/motion/variants.ts` |
| `Reveal` (whileInView once, amount .25) | `components/motion/Reveal.tsx` |
| `Stagger` | `components/motion/Stagger.tsx` |
| `CountUp` (MotionValue, 0.7s, tabular, aria-label, no-JS final, reduced ↓ instant) | `components/motion/CountUp.tsx` |
| `useMotionSafe` (`{ reduce, safe }`) | `components/motion/useMotionSafe.ts` |
| pageEnter transition | `src/app/dashboard/template.tsx`, `src/app/(workspace)/template.tsx` |

### HUD
`components/hud/`: `HairlineGrid.tsx` (opacity prop, hairlineDraw), `Crosshair.tsx` (9px, sparkle),
`TickRail.tsx` (orientation/tickGap=12/majorEvery=5/progress), `SectionTag.tsx`, `MonoLabel.tsx`,
`Chip.tsx`, `PillButton.tsx` (black pill + arrow box), `DotGridGlyph.tsx`, `Page.tsx` (page recipe +
horizon glow band).

### Stage
`components/stage/AuthStage.tsx` (split stage `lg:grid-cols-[minmax(420px,0.9fr)_1.1fr]`),
`components/stage/ArtPanel.tsx` (poster image, optional muted video, 3 FloatingCloud layers,
reduced-motion pause, visibilitychange pause).

## 4. Screens

| Screen | Motion applied |
| --- | --- |
| `/login`, `/register` | `AuthStage`, HairlineGrid .2 + crosshairs, mount stagger (tag → H1 → body → fields `staggerTight` → pill) under ~900ms total, ArtPanel fadeIn .8s + clouds. No scroll-scrub, no pixel dissolve, no form text on imagery. |
| `/dashboard` | Root `Stagger` with `bentoCard` children in order KPI strip → chart → approval queue → agents → activity. Chart `lineDraw` + `areaFade` once, hover tooltip ≤100ms. KPIs `CountUp` 0.7s. Approval queue `AnimatePresence mode="popLayout"` + `rowEnter` + `layout="position"`. Activity `staggerTight`. Horizon glow + HairlineGrid 5%. |
| `/dashboard/agent` | Spine hairline `hairlineDrawY` + vertical `TickRail`; events `rowEnter`; streaming caret blink (steps); `timeline-active-marker` `layoutId`; negotiation modal (`negotiation-${id}` shared background wrapper) with `modalPanel`/`modalScrim`. |
| `/risk` | Sticky header (ink-950/95 + hairline), mono column labels, rows h-11, first-12 `staggerTight` (translate only, opacity ≥ .75), sort with `layout="position"` + `layoutSpring`, `risk-row-hover` sliding bar, solid risk chip + LOW/MED/HIGH text. |
| `/workflows`, `/runs` | Section tag + mono labels, `TickRail` status spine, row-action hover reveal (opacity + 4px y, 120ms), `tab-underline-${groupId}`. |
| `/settings` | Type + hairline only, `tab-underline-settings`; no entrance motion besides pageEnter. |
| Shell | HairlineGrid 5%, DotGridGlyph command trigger, `nav-active-pill` layoutId, black pill CTA. |

### layoutId registry (exhaustive)
`nav-active-pill` (top nav active background), `tab-underline-settings`, `tab-underline-runs`,
`tab-underline-workflows`, `risk-row-hover`, `timeline-active-marker`,
`negotiation-${id}` (card → modal background/border wrapper only).

## 5. Deliberate deviations / notes

1. **Next 16, not 15.** The repo is on Next 16.5.1 with `cacheComponents`; guidance in
   `node_modules/next/dist/docs` was followed. No config changes were made.
2. **Base UI, not Radix.** `components/ui/dialog.tsx` is Base UI and has no `forceMount`.
   The negotiation modal uses `components/ui/modal.tsx`: portal + `AnimatePresence`, Esc close,
   Tab focus trap, focus restore, `aria-modal` — the Radix defaults the spec asks for.
3. **Paise semantics.** Golden-cache amounts are integer paise. Every renderer now formats
   `Intl.NumberFormat("en-IN")` on `paise / 100` (`src/lib/money.ts`); the old `formatPaise(x * 100)`
   call sites (a silent ×100) are gone. Figures therefore read ~100× smaller than the old screens
   — that is the correct paise rendering, not a data-layer change (`lib/golden-cache` untouched).
4. **pageEnter vs. the money rule.** `pageEnter` (opacity 0→1, 200ms) is the one page-level fade the
   spec mandates; everything *inside* a page keeps money at opacity ≥ .75 and pointer events live
   throughout, so the approval queue is usable immediately.
5. **Risk table is a ARIA grid, not `<table>`.** `layoutId` shared hover highlight needs a
   positioned row element; rows expose `role="row"/"cell"/"columnheader"` so semantics survive.
6. **No scroll-driven animation anywhere.** `ScrollStage` / `PixelDissolve` / landing-page parallax
   are Tier 3 and explicitly out of scope — not built.
7. **Live activity insertion** is not simulated (no backend, Golden Cache untouched); the
   `rowEnter` path is wired so a future live item animates in.

8. **Decorative draws are CSS keyframes, not Motion transforms.** Verified in a headless
   Chrome run with `--force-prefers-reduced-motion`: under `reducedMotion="user"` Motion does
   not write transform values, so the server-rendered `transform: scaleY(0)` on hairline grid
   lines, tick rails, crosshairs and the agent spine survived hydration and those elements
   stayed invisible. The same choreography (0.9s `--ease-standard` lines, 0.25s ticks, 0.5s
   sparkle) now runs as `hairline-draw-x/y`, `tick-draw-x/y` and `sparkle-in` keyframes in
   `globals.css`; the reduced-motion block collapses them to the drawn frame. The Motion
   variants `hairlineDrawX/Y` and `railTick` remain exported in `variants.ts` for
   motion-driven surfaces.
9. **Page-level `y` offsets under a hard load with reduced motion.** `fadeUp` / `bentoCard` /
   `pageEnter` keep the spec's `y` values. With reduced motion on a cold page load the
   server-rendered initial transform is not overwritten (Motion skips transforms), leaving a
   constant 8–16px offset — no movement, and fully readable. Client-side navigations mount
   without that offset. `useMotionSafe` neutralises transform keys for every element whose
   entrance runs through it, and money rows use an opacity-only mount.

## 6. Verification loop (Phase 4)

`pnpm exec tsc --noEmit` → `pnpm lint` → `pnpm build`, all re-run after fixes. Then
`next start` and `curl` every route (200/redirect), then a reduced-motion pass with
`prefers-reduced-motion: reduce` (no transform/layout motion, CountUp final, chart pre-drawn).

### Results (production build, `next start` on :3123)

- `pnpm exec tsc --noEmit` → exit 0, no output.
- `pnpm lint` → exit 0, no output.
- `pnpm build` → exit 0, 15 static routes generated, no warnings.
- Routes: `/` 307 → `/dashboard` (pre-existing redirect), then 200 following it; `/login` 200,
  `/register` 200, `/dashboard` 200, `/dashboard/agent` 200, `/risk` 200, `/workflows` 200,
  `/runs` 200, `/settings` 200.
- Reduced motion (headless Chrome, `--force-prefers-reduced-motion`, 9s virtual time, DOM dump):
  `/login`, `/dashboard`, `/risk` show 0 `scaleY(0)`, 0 `scaleX(0)` and 0 inline `opacity:0`
  leftovers, and money is already at its final value (`₹65,000`, `₹1,85,000`, `₹18,000`, …).
- JS: first-load payload for `/dashboard` measured at **281.1 KB gzipped across 16 chunks**
  (React 19, Next runtime, TanStack Query + devtools, motion core, lucide). Motion feature
  bundles are loaded lazily by `LazyMotion` (`domAnimation` at the root, `domMax` only inside
  the authenticated shell). A per-library attribution of the ≤25 KB motion budget was **not**
  measured: that needs a bundle analyzer, which would be a new dependency.
- Lighthouse (performance delta on `/dashboard`) was **not** run — no Lighthouse/Chrome CI
  harness is installed in this repo, so the “no more than 3 points” check is unverified.
