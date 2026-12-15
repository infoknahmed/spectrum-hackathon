# OpsPilot Motion Plan V2

## Rename Map (existing -> v2)

| Old Name         | New Name       | Notes                              |
|------------------|----------------|------------------------------------|
| Crosshair        | CrossMark      | 9px plus sign, four corners        |
| TickRail         | Ruler          | Vertical hairline + ticks, gap/majorEvery |
| PillButton       | HudButton      | Black mono button with arrow cell    |
| Chip             | HudPill        | Rounded pill, mono uppercase         |
| SectionTag       | MonoLabel      | Dash-prefixed eyebrow               |
| HairlineGrid     | Keep (wrap)    | No rename, reused as-is            |
| DotGridGlyph     | Keep (wrap)    | No rename, reused as-is            |
| AuthStage        | Keep (wrap)    | No rename, reused as-is            |
| ArtPanel         | Keep (wrap)    | No rename, reused as-is            |

## Delta List Per File

### `app/globals.css`
- **Change**: Update `@theme inline` tokens to v2 palette:
  - `--font-display: "Newsreader Variable", ui-serif, Georgia, serif;`
  - `--font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif;`
  - `--font-mono: "JetBrains Mono Variable", ui-monospace, monospace;`
  - `--color-hud-line: oklch(1 0 0 / 0.12);`
  - `--color-hud-line-2: oklch(1 0 0 / 0.28);`
  - `--color-hud-pill: oklch(1 0 0 / 0.10);`
  - `--ease-hud: cubic-bezier(0.22,1,0.36,1);`
  - `--duration-hud-fast: 180ms;`
  - `--duration-hud-base: 300ms;`
  - `--duration-hud-slow: 600ms;`
- **Change**: Remove `tw-animate-css` import (no longer needed; all animation via Framer Motion)
- **Change**: Update `--font-newsreader`, `--font-geist-sans`, `--font-geist-mono` references if any remain
- **Keep**: Existing reduced-motion CSS block (`@media (prefers-reduced-motion: reduce)`)
- **Keep**: All other existing CSS (layout, focus, etc.)

### `src/components/motion/variants.ts`
- **Change**: Converge to v2 variant names and values:
  - `fadeUp`: `hidden: {opacity:0, y:8}` -> `show: {opacity:1, y:0, transition:{duration:0.3, ease:[0.22,1,0.36,1]}}`
  - `stagger`: `show: {transition:{staggerChildren:0.05, delayChildren:0.08}}`
  - `eventIn`: `hidden: {opacity:0, y:6}` -> `show: {opacity:1, y:0, transition: {duration:0.22, ease:[0.22,1,0.36,1]}}`
  - `pillIn`: `hidden: {opacity:0, scale:0.96}` -> `show: {scale:1, duration:0.18}`
  - `tickIn`: `hidden: {scaleX:0, originX:0}` -> `show: {scaleX:1, transition: {duration:0.25, ease:[0.22,1,0.36,1]}}` with stagger 0.03
  - `labelSwap`: enter `{opacity:0, y:4}`, exit `{opacity:0, y:-4}`, duration 0.18, `AnimatePresence mode="wait"`
  - `exitSlide`: `exit: {opacity:0, x:24, transition: {duration:0.2}}`
  - `drawLine`: `hidden: {pathLength:0}` -> `show: {pathLength:1, transition: {duration:0.9, ease:[0.22,1,0.36,1]}}`
  - `bandIn`: `hidden: {opacity:0}` -> `show: {opacity:1, transition: {duration:0.4, delay:0.5}}`
- **Change**: Remove `EASE_EXPO` and `EASE_STANDARD` if no longer used elsewhere (keep only `--ease-hud`)
- **Keep**: `layoutSpring` if still referenced elsewhere

### `src/components/hud/Chip.tsx` → `HudPill.tsx`
- **Change**: Rename file and component from `Chip` to `HudPill`
- **Update**: Classes from `inline-flex items-center rounded-[3px] bg-white/15 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-white/85` to `inline-flex items-center rounded-[3px] bg-white/10 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-200 ring-1 ring-inset ring-white/10`
- **Keep**: Self-contained component, no props change needed

### `src/components/hud/Crosshair.tsx` → `CrossMark.tsx`
- **Change**: Rename file and component from `Crosshair` to `CrossMark`
- **Update**: Classes from `relative block size-[9px]` to `relative border border-white/10 bg-zinc-900/60 rounded-[6px]` with four `.CrossMark` inner marks (9px plus sign)
- **Keep**: Mark geometry (9px plus sign), move styling to `CrossMark` + `HudFrame` composition

### `src/components/hud/MonoLabel.tsx` → Keep (renamed conceptually)
- **Change**: Update classes to include dash prefix variant: `font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400 before:mr-2 before:inline-block before:h-px before:w-3 before:bg-zinc-500 before:align-middle`
- **Keep**: Same file, just class update for dash eyebrow

### `src/components/hud/PillButton.tsx` → `HudButton.tsx`
- **Change**: Rename file and component from `PillButton` to `HudButton`
- **Update**: Classes from `inline-flex h-9 items-center gap-3 rounded-[4px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.18em] text-white` + arrow cell to `group inline-flex h-8 items-center rounded-[3px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white` + arrow cell `ml-4 grid h-8 w-8 place-items-center border-l border-white/20 transition-colors group-hover:bg-white/10`
- **Keep**: Black mono button with arrow cell behavior

### `src/components/hud/TickRail.tsx` → `Ruler.tsx`
- **Change**: Rename file and component from `TickRail` to `Ruler`
- **Update**: Accept `gap` and `majorEvery` props (already has these), keep tick-draw logic but update visual classes to `relative w-px bg-white/15` track + `absolute left-0 h-px w-6 bg-white/30` tick (`w-3` on small cards)
- **Keep**: Progress-driven fill animation, just class updates

### `src/components/hud/SectionTag.tsx` → MonaLabel usage
- **Change**: Remove `SectionTag` component (its function absorbed by `MonoLabel` with dash prefix)
- **Delete**: File or mark as deprecated wrapper

### Other components (no rename needed)
- `HairlineGrid.tsx` → Keep as-is, wrap if needed
- `DotGridGlyph.tsx` → Keep as-is, wrap if needed
- `AuthStage.tsx` → Keep as-is, wrap if needed
- `ArtPanel.tsx` → Keep as-is, wrap if needed

### `src/components/ui/` (shadcn primitives)
- **Change**: No direct changes; v2 primitives are composed from the hud/ layer
- **Keep**: Existing shadcn components unchanged

### Skipped Spec Items (with reason)

| Screen | Skipped Item | Why Skipped |
|--------|-------------|-------------|
| All | Tier 3: `ScrollStage` / `ScrubVideo` / `BeatText` | Out of scope; Tier 3 explicitly cut |
| All | Pixel-dissolve transition (canvas/WebGL) | Would harm legibility; not in v2 scope |
| All | Parallax layers / scroll-linked hairline fades | Trust rule: no animation on money/tables after entry |
| `/dashboard` | Serif on data figures | Money must render with `Intl.NumberFormat("en-IN")` and `tabular-nums`; serif harms readability |
| `/risk` | Row fade-in on scroll | Trust rule: no scroll-linked effects on tables |
| `/settings` | Any motion beyond focus/toggle | Quiet instrument screen; only tokens and hairlines allowed |
| All | `layoutId="risk-row-${id}"` | No row detail drawer exists in current codebase; out of scope |
| All | `filter`/`blur` on money figures after entry | Trust rule explicitly prohibits this |
| All | `opacity < 1` on tables/cells after entry | Trust rule explicitly prohibits this |

### New Dependencies (exact, with justification)

| Package | Justification |
|---------|-------------|
| `@fontsource-variable/newsreader` | v2 requires self-hosted display font to replace next/font/google |
| `@fontsource-variable/inter` | v2 requires self-hosted sans font to replace next/font/google |
| `@fontsource-variable/jetbrains-mono` | v2 requires self-hosted mono font to replace next/font/google |

**Install commands (run in order):**
```bash
pnpm add @fontsource-variable/newsreader @fontsource-variable/inter @fontsource-variable/jetbrains-mono
```

### Commands Loop (Phase 5)

```bash
# Type check
pnpm exec tsc --noEmit

# Lint
pnpm lint

# Build
pnpm build

# Verify routes (run `next start` on spare port, confirm 200 on:
# /, /login, /register, /dashboard, /dashboard/agent, /risk, /workflows, /runs, /settings)
# Root "/" redirect still works

# Reduced-motion smoke check:
# On /login, /dashboard, /risk: confirm no stuck scaleY(0)/scaleX(0)/opacity:0
# Money shows final values (paise → Intl.NumberFormat en-IN unchanged)

# Repeat all three (tsc/lint/build) until all exit 0
```