# OpsPilot motion and visual spec, derived from the reference recording

Source: `Screen_Recording_2026-12-15_000310.mp4`, 19.9 s, 1204x822, 30 fps. Analysis method: frame-by-frame inspection (1 fps contact sheets, 30 fps strips around every transition), frame-difference series over all 598 frames, pixel sampling at full resolution. Sizes below are given as recorded (page viewport about 925 px wide) and as a 1440 px desktop equivalent (x1.56).

## 0. What the reference actually is

A **scroll-scrubbed cinematic landing page** for a studio called "Keel". Three layers:

1. A full-viewport **pre-rendered chrome-sculpture video** (sky, statues, pears) that advances with scroll. This asset is where about 80% of the wow comes from. It cannot be recreated with CSS, and it belongs to the template: do not copy its footage or copy.
2. A pinned **HUD layer**: left rail, hairline grid with crosshair marks, tiny mono labels, a black "Apply" button.
3. **Typographic copy** that fades in and out as scroll progresses: a light serif for headlines, a small sans for body, mono for labels and buttons.

So the transferable ideas are the **HUD language, the type pairing, the scroll-linked text choreography and the ruler motif**. The sculpture footage is not transferable.

**Observed:** the recording is one 7.07 s scroll sequence that repeats three times. The loop point is a single-frame hard cut (frames 59, 270 and 483, each a one-frame difference of about 35.6, the maximum in the clip). **Not observable:** page-load animation, hover states, click behavior, cursor-follow, marquees. The recording starts mid-session and the pointer never moves. Anything I specify for those is a recommended default and is marked "(default)".

## 1. Scenes (one 7.07 s cycle, times from the 2nd cycle)

| # | Time | Scene | Layout and content |
|---|---|---|---|
| 1 | 2.00-3.00 s | **Hero** | Video: statue under concentric light rings. Headline "Keel helps you emerge." lower-left at about 38% from top; 2-line serif subcopy; mono CTA button "START A PARTNERSHIP" + arrow cell; below it a mono tag "ON CALL FOR YOU" with a 3-line sans paragraph. Text is **pinned** (its position does not change over 9 frames while the video drifts). |
| 2 | 3.00-4.30 s | **Fast scrub into pear tree** | Background plates slide upward as rigid layers (a seam is visible at frame 96, plate shifted about 100 px in about 0.1 s). Hero text fades out in place (about 50% at frame 96). A hand rises from the bottom (frames 114-124). No foreground text. |
| 3 | 4.30-5.00 s | **"We excel at what it takes."** | Headline lower-left, mono tag "UNMATCHED"-style pill, one sans line. Fades in over about 0.2 s (frames 128-134), holds about 0.3-0.4 s, fades out over about 0.2-0.3 s. Section label top-left reads "THE STANDARD". |
| 4 | 5.00-5.70 s | **Statue with pear and knife** | No copy. Label crossfades to "THE SHARE". |
| 5 | 5.70-6.60 s | **Hands holding pear halves** | Macro hero image. Hairline grid with 2 crosshair marks is visible. |
| 6 | 6.60-7.50 s | **Pixel-dissolve to sky** | Frames 198-225 (about 0.9 s): the image disintegrates into dithered square particles that drift outward and decay, leaving a chrome cloud on flat blue. Particles linger at the left and right edges for about 0.3 s. |
| 7 | 7.50-9.00 s | **Work column** | Flat blue sky; a chrome cloud rises and exits. Right-hand text column (about 30% of width) with 2 blocks per screen. Each block: mono tag pill, 2-line serif heading, 2-line sans body. The column scrolls upward with a **vertical hairline and horizontal ticks** that scroll with it. The last block is "One core. Two halves." with the CTA. Label top-left: "THE WORK". |
| - | 9.00 s | **Loop wrap** | Hard cut back to scene 1. |

## 2. Layout and chrome

- **Left rail:** about 62 px wide as recorded (about 97 px at 1440). Top: solid white droplet logo, about 20 px tall. A 1 px horizontal hairline about 56 px from the top closes the logo cell. Below it a 2x2 grid of 3 px white squares (menu icon). The rail's right edge is a full-height 1 px vertical hairline.
- **Top-right "APPLY" button:** near-black, about 33 px wide x 12 px tall as recorded (about 52x19 at 1440), radius about 2-3 px, mono uppercase with wide tracking, a chevron cell on the right separated by a 1 px divider.
- **Section label** (top-left, after the rail): tiny mono uppercase with a short dash prefix: "- THE WORK", "- THE SHARE", "- THE STANDARD". Changes by crossfade, about 0.15-0.2 s.
- **Hairline grid:** 1 px lines at about 10-17% white over the sky (measured: line luminance 109-119 against 92 for the sky). Small "+" crosshairs about 9 px at intersections. Hero shows one crosshair at the left edge; the cloud scene shows four at the corners of a rectangle.
- **Right column:** text column starts at about 72% of the viewport width. Left edge is a 1 px hairline; ticks are 1 px high, 24-48 px wide, about 35% white, spaced irregularly (about 80-120 px); some ticks align to block headings.
- **Content z-order:** text sits above the video and above the cloud object (the cloud edge passes behind headline letters).
- **Not a grid layout:** the page has no card grid. Everything is positioned in the stage; the only structure is rail plus stage plus right column.

## 3. Typography

| Role | Observed | Recommended open-source match | Classes (1440 equivalent) |
|---|---|---|---|
| Display headline | Light-to-regular transitional serif, tight tracking, 2-line max. Cap height about 28 px as recorded, so about 42 px (about 4.5vw). | Newsreader (display optical size), or Source Serif 4, or Instrument Serif | `font-display text-[clamp(2.5rem,4.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em]` |
| Subcopy | Same serif, about 12-13 px recorded, leading about 1.15 (about 19 px at 1440) | same | `font-display text-[clamp(1rem,1.35vw,1.25rem)] leading-[1.2] text-white/90` |
| Column heading | Serif, about 20 px recorded, leading about 1.12 (about 30 px at 1440) | same | `font-display text-[clamp(1.25rem,2vw,1.875rem)] leading-[1.1]` |
| Body | Neo-grotesque sans, weight about 500, about 15 px at 1440, leading about 1.5, white at 90% | Inter | `font-sans text-[15px] font-medium leading-[1.5] text-white/90` |
| Labels, pills, button | Mono, uppercase, very wide tracking (about 0.2em), about 9-10 px at 1440 | JetBrains Mono or Geist Mono | `font-mono text-[10px] uppercase tracking-[0.2em]` |
| Numbers | None visible in the recording | Inter with `tabular-nums` | (OpsPilot rule, not from the reference) |

Font identification is by eye: confidence medium. Sizes are measured from pixels: confidence medium (the recording was scaled).

## 4. Color (sampled at full resolution)

- **Sky gradient:** `#345ea0` at the top and hero (`oklch(0.46 0.12 258)`), `#4c73b5` mid, `#5c82c2` lighter toward the bottom of the work section. Overall a vertical gradient of about 10-15% lightness.
- **Chrome highlights:** pure white specular peaks, cool lavender shadows (`#455071`-ish), near-black darks (`#25272b`).
- **Tag pill:** white at 25% over the sky (measured `#778ec5` over `#4a6bac`, which matches `rgb(255 255 255 / 0.25)` blended). No border, radius about 2 px.
- **Hairlines:** white at 10-17%.
- **Button:** near-black (`#0a0a0a`), white text.
- **Text:** white 100% for headlines, about 90% for body.
- **Grain or noise:** none visible beyond video compression.

## 5. Motion catalog

Triggers are what the recording supports. Durations are as observed in the recording; scroll-linked items really depend on scroll distance, so a "duration" is the portion of a scroll beat.

| ID | Element | Trigger | Property | Observed timing | Easing | Primitive |
|---|---|---|---|---|---|---|
| M1 | Background video/plates | scroll (scrubbed) | video `currentTime`, plus `translateY` parallax (about 100 px shift in about 0.1 s at the fastest) | continuous | linear (scrub) | `useScroll` + `useTransform` + `useMotionValueEvent` |
| M2 | Hero headline exit | scroll | opacity 1 -> 0 | about 0.25-0.3 s (frames 90-98); **no y translation** | linear | `useTransform(p,[0,0.04],[1,0])` |
| M3 | Beat text ("We excel...") | scroll | opacity 0 -> 1 -> 0 | in about 0.2 s, hold about 0.3-0.4 s, out about 0.2-0.3 s | linear | `useTransform(p,[a,a+.04,b-.03,b],[0,1,1,0])` |
| M4 | Right-column blocks | scroll | translateY follows scroll 1:1; opacity about 0.3 -> 1 on entry (about 0.2 s) | frames 17-20 and 230-238 | linear | normal flow + scroll-linked opacity |
| M5 | Section label | scroll threshold | opacity crossfade | about 0.15-0.2 s | ease-out | `AnimatePresence mode="wait"` keyed by section |
| M6 | Ruler and ticks | scroll | translate with the column | continuous | linear | normal flow |
| M7 | Hairlines and crosshairs | scroll | opacity per section | about 0.2 s | linear | `useTransform` |
| M8 | Pixel dissolve | scroll (beat boundary) | dithered particle disintegration | about 0.9 s | ease-out feel | baked into the video, or a WebGL/canvas mask. Cannot tell which |
| M9 | Loop wrap | end of sequence | hard cut | 1 frame | none | not applicable |

**Not present in the recording:** `layoutId` or shared-element transitions, mount animations, stagger, marquees, cursor-follow, hover reveals, grain overlay, glass/blur surfaces. Pinned sections are present (sticky stage). Parallax is present (plates and cloud move at different rates from the text column).

## 6. Mapping onto OpsPilot

Principle: **money, tables and the approval queue stay still and legible. Cinematic effects live only on entry screens.** Reference patterns split into three groups:

- **Apply everywhere:** the HUD language (hairlines, crosshair corners, mono micro-labels, pills), the type discipline (serif only for display moments, mono for labels, sans for data), the ruler-with-ticks motif, quick ease-out reveals.
- **Apply only on entry screens:** scroll-pinned stage, scrubbed background, serif display headline.
- **Skip in the product:** dissolve/particles, parallax, scroll-linked fading of any data, blurred or translucent text.

| Screen | Apply | Skip | Why |
|---|---|---|---|
| `/login`, `/register` | Split stage: left `HudFrame` hero panel with a serif headline, `HudRail`, hairlines and crosshairs, `MonoLabel` eyebrows; slow ambient background (emerald/ivory glow loop, or a short muted video you own); form card with `HudButton`. Staggered mount reveal. | Scroll scrub, dissolve. | First impression, and no data is on screen. This is the one place cinematic styling costs nothing in trust. |
| `/dashboard` | HUD frame on bento cards (1 px `border-white/10`, corner `CrossMark`s), `MonoLabel` eyebrow per card, `HudPill` for status, ruler-style axes on the 13-week chart, mount reveal (`fadeUp` + `stagger`), one-time KPI count-up, chart line draw-on, `layout` animation on the approval queue. | Scroll-linked fading, parallax, serif on figures, blur, particles. | Cash numbers must be instantly readable. Animation here proves liveness, not drama. |
| `/dashboard/agent` | **Strongest fit.** Vertical ruler rail for the reasoning timeline with a tick per step, mono event-type pills, `eventIn` variant for each streamed step, `layoutId="agent-active"` pill on the roster, shared-element card-to-modal transition for the negotiation modal. | Dissolve, parallax. | The reference's ruler-column-with-ticks is almost exactly a timeline. Streaming steps are the "motion" the product already has. |
| `/risk` | `MonoLabel` headers, `HudPill` risk bands, hairline row dividers, score bars growing once on mount, `layout="position"` on row re-sort. | Row fade-in on scroll, anything on hover that shifts layout. | Tables are read, compared and scanned; motion beyond a one-time reveal costs clarity. |
| `/workflows` | Edge draw-on (`pathLength`), crosshair joints on nodes, stagger reveal. | Parallax. | Diagrams benefit from drawing themselves once. |
| `/runs` | Same ruler-timeline pattern as the agent timeline for run history, pills for status. | Scroll-linked opacity. | Consistency with the agent screen. |
| `/settings` | HUD tokens only (labels, pills, hairlines). | All motion except focus and toggle transitions. | Forms need to feel boring and safe. |
| (optional) `/` landing | Full pattern: sticky stage, scrubbed background, 5 text beats. | n/a | Only if you add a landing page. It is the reference's native habitat, and the right place for the cinematic hook. |

## 7. Build specification

### 7.1 Tokens (Tailwind v4, `app/globals.css`)

```
@theme inline {
  --font-display: "Newsreader Variable", ui-serif, Georgia, serif;
  --font-sans:    "Inter Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono:    "JetBrains Mono Variable", ui-monospace, monospace;
  --color-hud-line:   oklch(1 0 0 / 0.12);
  --color-hud-line-2: oklch(1 0 0 / 0.28);
  --color-hud-pill:   oklch(1 0 0 / 0.10);
  --ease-hud: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-hud-fast: 180ms;
  --duration-hud-base: 300ms;
  --duration-hud-slow: 600ms;
}
```
Fonts are self-hosted via `@fontsource-variable/newsreader`, `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono`. No CDN. Palette on dark: background `bg-zinc-950`, card `bg-zinc-900/60`, accent `emerald-400` (healthy), `amber-400` (needs attention), `red-400` (severe), ivory `#f5f1e6` for display text on the entry screens.

### 7.2 Components (names and responsibilities)

| Component | Responsibility | Key classes |
|---|---|---|
| `HudFrame` | Card wrapper with a hairline border and four corner `CrossMark`s | `relative border border-white/10 bg-zinc-900/60 rounded-[6px]` |
| `CrossMark` | 9 px "+" mark | `absolute size-[9px] before:absolute before:left-1/2 before:h-full before:w-px before:bg-white/30 after:absolute after:top-1/2 after:h-px after:w-full after:bg-white/30` |
| `HudRail` | 56 px left rail: logo cell, hairline, menu icon | `w-14 border-r border-white/10 flex flex-col items-center gap-4 pt-4` |
| `MonoLabel` | Eyebrow with dash prefix | `font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400 before:mr-2 before:inline-block before:h-px before:w-3 before:bg-zinc-500 before:align-middle` |
| `HudPill` | Status or tag pill | `inline-flex items-center rounded-[3px] bg-white/10 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-200 ring-1 ring-inset ring-white/10` |
| `HudButton` | Black mono button with arrow cell | `group inline-flex h-8 items-center rounded-[3px] bg-black pl-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white` + arrow cell `ml-4 grid h-8 w-8 place-items-center border-l border-white/20 transition-colors group-hover:bg-white/10` |
| `Ruler` | Vertical hairline with ticks | track `relative w-px bg-white/15`; tick `absolute left-0 h-px w-6 bg-white/30` (`w-3` on small cards) |
| `ScrollStage` (entry screens, landing) | Sticky stage inside a tall section (`h-[500vh]`), exposes `progress` | `relative h-[500vh]` > `sticky top-0 h-dvh overflow-hidden` |
| `ScrubVideo` (landing only) | Sets `video.currentTime` from scroll progress | `absolute inset-0 size-full object-cover` |
| `BeatText` | Scroll-linked fade in/out text block | `absolute left-[8vw] top-[38%] max-w-[28ch]` |
| `CountUp` | One-time number animation, respects reduced motion | `tabular-nums` |
| `ChartDraw` | Wraps the Recharts line to animate `pathLength` | n/a |

### 7.3 Framer Motion variants (names are fixed so agents do not invent new ones)

| Variant set | States and values | Use |
|---|---|---|
| `fadeUp` | `hidden: {opacity:0, y:8}` -> `show: {opacity:1, y:0, transition:{duration:0.3, ease:[0.22,1,0.36,1]}}` | Every card and section on mount |
| `stagger` | `show: {transition:{staggerChildren:0.05, delayChildren:0.08}}` | Parent of bento cards, queue items, timeline |
| `eventIn` | `hidden: {opacity:0, y:6}` -> `show: {opacity:1, y:0, transition:{duration:0.22, ease:[0.22,1,0.36,1]}}` | Each streamed agent step |
| `pillIn` | `hidden: {opacity:0, scale:0.96}` -> `show: {opacity:1, scale:1, transition:{duration:0.18}}` | `HudPill` appearing |
| `tickIn` | `hidden: {scaleX:0, originX:0}` -> `show: {scaleX:1, transition:{duration:0.25, ease:[0.22,1,0.36,1]}}` | Ruler ticks, stagger 0.03 |
| `labelSwap` | enter `{opacity:0, y:4}`, exit `{opacity:0, y:-4}`, duration 0.18, `AnimatePresence mode="wait"` | Section label changes |
| `exitSlide` | `exit: {opacity:0, x:24, transition:{duration:0.2}}` | Approval card after approve or reject |
| `drawLine` | `hidden: {pathLength:0}` -> `show: {pathLength:1, transition:{duration:0.9, ease:[0.22,1,0.36,1]}}` | Forecast line, workflow edges |
| `bandIn` | `hidden: {opacity:0}` -> `show: {opacity:1, transition:{duration:0.4, delay:0.5}}` | Confidence band after the line |

Scroll-linked (entry screens and landing only): `beatOpacity = useTransform(progress, [a, a+0.04, b-0.03, b], [0, 1, 1, 0])`; hero exit `useTransform(progress, [0, 0.04], [1, 0])`; video time `useTransform(progress, [0, 1], [0, duration])`.

Shared-element names (`layoutId`): `nav-active` (sidebar indicator), `agent-active` (roster selection), `approval-${id}` (queue card to negotiation modal), `risk-row-${id}` (only if a row-detail drawer is added). Wrap the app in `MotionConfig reducedMotion="user"`.

### 7.4 Per-screen specification

**`/login`, `/register`**
- Shell: `grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_28rem]`.
- Left: `HudFrame` full height with `HudRail`, `MonoLabel` "OPSPILOT - CASH PROTECTION", display headline `font-display text-[clamp(2.5rem,4.5vw,4.5rem)] leading-[1.02] tracking-[-0.02em] text-[#f5f1e6]`, a subcopy line, then 3 `HudPill`s of proof points. Background: `bg-[radial-gradient(60%_50%_at_30%_30%,oklch(0.45_0.12_165/0.5),transparent)]` over `bg-zinc-950` plus slow ambient drift (CSS keyframes, 20 s). Crosshair marks at two corners.
- Right: form card `bg-zinc-950/80 backdrop-blur-xl border-l border-white/10 p-8`; inputs unchanged for contrast; submit as `HudButton`.
- Motion: parent `stagger`, children `fadeUp`.

**`/dashboard`**
- Bento cards become `HudFrame`s. Eyebrow `MonoLabel` per card ("13-WEEK FORECAST", "APPROVALS", "AGENTS", "ACTIVITY").
- KPI numbers: `font-sans tabular-nums text-3xl font-semibold tracking-tight text-zinc-50`, `CountUp` 0.8 s ease-out, once. Never animate opacity of a figure.
- Forecast chart: line `drawLine`, band `bandIn`; axes drawn as rulers: axis line `stroke-white/25`, ticks 6 px, labels `font-mono text-[10px] fill-zinc-400`; zero-line (cash-out) `stroke-red-400/70` dashed with a `HudPill` "CASH-OUT WEEK 9".
- Approval queue: `AnimatePresence mode="popLayout"`, items `layout="position"` with `fadeUp` in and `exitSlide` out. Approve/reject buttons stay static.
- Activity list: `stagger` on first mount only; new items use `eventIn`.

**`/dashboard/agent`**
- Three panels: roster (left), timeline (center), approval inbox (right).
- Timeline: `Ruler` rail at `left-3`; each event has a 12 px tick, a `HudPill` for event type (THINK, TOOL, RESULT, APPROVAL), `eventIn` on arrival; the active step has `ring-1 ring-emerald-400/40`. New events auto-scroll only if the user is at the bottom.
- Roster: `layoutId="agent-active"` on the highlight pill.
- Negotiation modal: card-to-modal with `layoutId="approval-${id}"`; backdrop `bg-black/60 backdrop-blur-sm` (blur only here); modal content appears after the layout transition ends (delay 0.15 s).

**`/risk`**
- Table header `MonoLabel` style, row divider `border-white/10`, risk band as `HudPill` (emerald/amber/red tint at 15%). Score bar `scaleX 0 -> value` once, 0.6 s. Sorting: `layout="position"` on rows. No scroll-linked effects. Row hover: `bg-white/5` only.

**`/workflows`**: node cards as `HudFrame`; edges `drawLine` with `stagger`; `CrossMark` at edge joints.
**`/runs`**: reuse the agent timeline component in compact form.
**`/settings`**: tokens only.

### 7.5 Landing page (optional, only if time allows)
`ScrollStage` with `h-[500vh]`; five `BeatText` beats ("Cash cliff", "13-week forecast", "Risk score", "Negotiation", "Approval"). Background: a muted, keyframe-dense MP4 you produce or license (`ffmpeg -g 1 -movflags +faststart` so scrubbing is smooth) or a canvas image sequence. Poster image as the reduced-motion fallback.

## 8. Rules that protect trust

1. No `opacity < 1`, `blur` or `filter` on any money figure, table cell or approval button after its entry animation ends.
2. Entry animations run once per navigation. Data refreshes update values without re-animating.
3. Contrast: body text at least `text-zinc-300` on `bg-zinc-900`; the `white/25` pill is for colored hero backgrounds only, use `bg-white/10` on zinc.
4. Reduced motion: `MotionConfig reducedMotion="user"`; scroll-linked components render their final static state; `CountUp` shows the final value; `ScrubVideo` shows the poster; no dissolve.
5. Budget: keep total motion under 8 simultaneous animated elements per screen; no layout-shifting hover effects.

## 9. Priority tiers

**Tier 1: about 80% of the visual impact**
1. HUD language: `HudFrame`, `CrossMark`, `MonoLabel`, `HudPill`, `HudButton` tokens across every screen.
2. Type pairing: serif display on entry screens only, mono labels, Inter with `tabular-nums` for data.
3. `fadeUp` + `stagger` mount reveal on all screens.
4. Ruler-and-ticks timeline on the agent console, with `eventIn` per streamed step.
5. Forecast line `drawLine` + `bandIn`, KPI `CountUp`.
6. Split cinematic panel on `/login` and `/register`.

**Tier 2: depth**
7. `layoutId` shared transitions: `agent-active`, `nav-active`, card-to-modal.
8. Approval queue `popLayout` + `exitSlide`.
9. Chart axes styled as rulers; risk score bars; workflow `drawLine`.
10. `labelSwap` section label crossfade.

**Tier 3: cut first**
11. `/` landing page with `ScrollStage`, `ScrubVideo` and `BeatText`.
12. Pixel-dissolve transition (canvas or WebGL mask).
13. Parallax layers; scroll-linked hairline and crosshair fades.

## 10. Confidence and unknowns

- High: scene order, loop structure, HUD elements, pill and hairline opacities, the pixel-dissolve between beats 5 and 6, scroll-linked text fades.
- Medium: font families (identified by eye), exact sizes (the recording was scaled, so the 1440 equivalents are estimates), fade durations (scroll-linked, so they depend on scroll speed).
- Low or unknown: hover and click states, page-load animation, whether the dissolve is baked into the video or rendered live. The right-column scroll speed could not be measured reliably (correlation was low), so no value is given.