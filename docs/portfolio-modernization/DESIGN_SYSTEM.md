# Design system — monochrome

The portfolio uses a strict black-and-white identity. Hierarchy comes from type scale, weight, spacing, hairlines and inversion — never from colour. Source of truth: [`src/app/globals.css`](../../src/app/globals.css) and [`src/components/ui/primitives.tsx`](../../src/components/ui/primitives.tsx).

## Principles

1. **Evidence first.** Layouts make the work and its status easy to scan; nothing decorative competes with it.
2. **Black and white only.** White page, black ink, black bands with white ink. Neutral greys support secondary text, hairlines and faint hover or drafting marks.
3. **One accent: inversion.** Emphasis is a filled black button, a black band, or an underline. No green, gradients, glow, glass or neon.
4. **Content is visible without JavaScript or motion.** Animation only enhances; the page is complete with every animation disabled.
5. **Say it once, briefly.** A page shows the headline, the status and one sentence. Anything longer opens in place (`Disclosure`) or lives on the case study.
6. **Monospace is for drawings.** Geist Mono sets the simulation labels and the résumé's section titles and dates. Everything else is Geist Sans.

## Tokens

Tokens are CSS custom properties exposed to Tailwind through `@theme inline`, so utilities such as `bg-bg`, `text-muted` and `border-line` adapt automatically.

| Token | Light | Dark | Use | Contrast (on its background) |
| --- | --- | --- | --- | --- |
| `--bg` | `#FFFFFF` | `#000000` | Page background | — |
| `--fg` | `#000000` | `#FFFFFF` | Primary text, filled buttons, strong rules | 21:1 |
| `--muted` | `#525252` | `#B3B3B3` | Body copy in long passages, secondary text | 7.8:1 / 10:1 |
| `--subtle` | `#6B6B6B` | `#8F8F8F` | Labels, metadata, captions | 5.3:1 / 6.5:1 |
| `--line` | `#E5E5E5` | `#262626` | Hairline separators | decorative |
| `--line-strong` | `#000000` | `#FFFFFF` | Section rules, outlined buttons, diagram frames | — |

All text tokens pass WCAG 2.2 AA for normal-size text in both themes.

**Inverted bands.** Adding `.inverted` to any element flips every token inside it (black background, white text). Components need no special variants. In dark mode, inverted bands become white.

**Themes.** Light is the default. A visitor can switch to dark with the header toggle; the choice is stored in `localStorage` and applied by a tiny pre-paint script to avoid a flash. The site does not auto-switch on `prefers-color-scheme`, by design (light-first).

## Typography

| Role | Family | Size | Notes |
| --- | --- | --- | --- |
| Hero (`.hero-title`) | Geist Sans 600 | `clamp(3.3rem, 2rem + 4.9vw, 5.9rem)` | line-height 0.94, tracking −0.06em |
| Footer (`.footer-title`) | Geist Sans 600 | `clamp(4rem, 1.2rem + 11.5vw, 10rem)` | line-height 0.86, tracking −0.055em |
| Display (`text-display`) | Geist Sans 600 | `clamp(2.9rem, 1.5rem + 5.4vw, 5.75rem)` | line-height 0.98, tracking −0.05em, `text-wrap: balance` |
| Title (`text-title`) | Geist Sans 600 | `clamp(1.9rem, 1.3rem + 2.4vw, 3.1rem)` | section titles |
| Lede (`text-lede`) | Geist Sans 400 | `clamp(1.12rem, …, 1.35rem)` | introductions |
| Body | Geist Sans 400 | 17px / 1.65 | `text-wrap: pretty`, max ~68ch (`.prose-body`) |
| Metadata | Geist Sans 400 | 12–14px, `--subtle` | captions, status, dates |

Fonts are self-hosted through the `geist` package (`next/font/local`), so builds do not depend on Google Fonts and there is no third-party font request. Only Geist Sans is preloaded; Geist Mono loads after the first screen's main content ([`src/app/fonts.ts`](../../src/app/fonts.ts)).

## Layout and spacing

- Container: `max-w-6xl` with a 16px gutter on phones, 24px on tablets, 32px on desktop.
- Grid: 12 columns on large screens. Case studies use a 3/9 split (section label / content). The home hero pairs the introduction with a field study; featured work pairs a project selector with a single gallery stage.
- Vertical rhythm: sections are separated by `py-20` (80px) on mobile and `py-28` (112px) on desktop.
- Sections are separated by space and a plain heading. Hairlines divide rows inside a list, not sections, and there are no numbered indices or boxes inside boxes.
- Touch targets are at least 44×44px (`min-h-11`, `size-11`).

## Components

| Component | File | Notes |
| --- | --- | --- |
| `Container`, `SectionHeading` | `ui/primitives.tsx` | Layout and section headings, with an optional link on the right |
| `Disclosure` | `ui/primitives.tsx` | Native `<details>` row that opens in place; closed rows still print |
| `ButtonLink` / `buttonClasses` | `ui/primitives.tsx` | `primary` (filled), `secondary` (outlined, inverts on hover), `ghost` |
| `StatusLabel` | `ui/primitives.tsx` | Square marker: filled for live/released, outlined for everything else; status text is always present |
| `ExternalLink`, arrows | `ui/primitives.tsx` | External links announce "(opens in a new tab)" |
| `FeaturedCard`, `ProjectRow` | `work/ProjectList.tsx` | Artwork cards for case studies and one-line rows for the index |
| `ProjectExplorer` | `work/ProjectExplorer.tsx` | Category toggle buttons (`aria-pressed`), search, archive disclosure |
| `ArchitectureDiagram`, `FlowSteps` | `work/ArchitectureDiagram.tsx` | Layers as rows of text with hairlines, and a numbered request flow — readable by screen readers and printable |
| `SiteHeader` | `site/SiteHeader.tsx` | Sticky solid header; active-route underline; mobile disclosure menu |
| `SiteFooter` | `site/SiteFooter.tsx` | Inverted contact band on every page (`#contact`): “Let’s talk.”, the email address, availability and the dot landscape |
| `AssistantPanel` | `assistant/AssistantPanel.tsx` | Native modal `<dialog>` side sheet |
| `HeroField`, `HorizonField` | `field/HeroField.tsx`, `field/HorizonField.tsx` | The hero sculpture and the footer landscape (three.js) — see below |
| `SystemSculpture`, `SpatialShowcase` | `three/SystemSculpture.tsx`, `three/SpatialShowcase.tsx` | One project model; the home-page selector that swaps between five |
| `Poster` | `three/Poster.tsx` | The still behind every canvas, one drawing per theme |
| `PageTransition` | `motion/PageTransition.tsx` | Page-to-page transitions — see Motion |
| `Simulation` | `simulations/Simulation.tsx`, `simulations/stages/*` | Animated project simulations — see below |
| `MotionToggle` | `motion/MotionToggle.tsx`, `motion/motion.ts` | Site-wide "Pause animations" control |

## Spatial artwork

- **Hero.** One halftone point cloud morphs between a knot, a ringed sphere (“Orbit”) and a terrain. The size of each dot is the shading: more ink in shadow on white, more light on lit faces on black. Drag to turn it, or tap the terrain for a ripple.
- **Footer.** A wide dot landscape rolls under “Let’s talk.” and lifts towards the pointer.
- **Project models.** Five abstract models illustrate the featured systems, drawn with solid faces, ink edges and halftone shade. On the home page one canvas takes a model apart and builds the next; each case study opens with its own. Every caption says “Illustrative model”: they are not live product data. Captions sit on their own row below the canvas, never over it.
- **Progressive loading.** Each canvas begins with a transparent WebP rendered from the same scene, one for white and one for black (`name.webp`, `name-dark.webp`). After changing a scene, regenerate them with `node scripts/capture-art.mjs http://localhost:3101` while the site is running. Load the live scene only near the viewport after interaction, and skip it on Save-Data, reduced motion, the site-wide pause setting, or browsers without WebGL. Unavailable or lost graphics contexts leave a usable poster; the shape and project selectors still work.
- **Frame budget.** Every canvas shares one lifecycle (`three/stage.ts`, `three/useVisualScene.ts`): it caps the pixel ratio and stops off-screen or in a hidden tab.

## Project simulations

Each featured project has a short, looping simulation of how it works — an invoice becoming a verified settlement, an escrowed proxy session, encrypt-replicate-restore, a publish decided by quorum, a state machine stepping through generated code.

- **Drawn in ink and paper only.** 480×300 SVGs using the same two colours, 1px strokes and Geist Mono labels as the rest of the site. Hatching (not grey) marks a second category.
- **Driven by steps, not timelines.** A simulation is a list of steps (copy in `src/content/simulations.ts`); the drawing is a pure function of the current step and CSS transitions do the tweening. With motion off it simply jumps between states.
- **On the case study only.** The player shows the drawing with the step title and explanation, clickable step markers and Play/Pause, Previous and Next buttons.
- **Plays only while on screen** (IntersectionObserver), and stops when the visitor pauses motion or prefers reduced motion; stepping by hand always works.
- **Loaded on demand.** `LazySimulation` reserves the simulation's box and mounts the player (a separate chunk) only when it is within 300px of the viewport.
- **Honest.** Every simulation carries a caption stating it is illustrative, and repeats the project's real status where it matters (for example, all five CREG testnet validators are run by the maintainer; ProxyHubb is offline while version 2 is built).

## Motion

| Interaction | Implementation | Duration |
| --- | --- | --- |
| Page change | React `ViewTransition` around each page: the old page leaves quickly, the new one settles in. Links into a case study move forward, the back link moves back | 160–200ms out, 460–560ms in |
| Project into its case study | The model and the title are shared elements (`model-{slug}`, `title-{slug}`) that travel between the two pages. The title inverts while it crosses the black stage | 620ms |
| Hero headline | Three masked lines rise in sequence | 900ms, 80ms stagger |
| Scroll | CSS scroll timelines where supported: the hero sculpture steps back, artwork opens up, rows rise. Text moves but never fades, so it stays readable wherever the page rests | tied to scroll |
| Rows that open | Native `<details>` with an animated height; plus turns to minus | 420ms |
| Press | Buttons scale to 0.97 | 160ms |
| Hover | Underlines, arrows and small shifts, only with a real pointer | 200–420ms |
| Theme | Circular reveal when native view transitions are available; instant toggle otherwise | 440ms |
| Assistant | Native modal slides in and back out the same way, with a backdrop fade | 420ms |
| Simulations | Step progress, active data packets and paced transitions | 2.4s per step; 3.8s on the last |

Transition names must be unique on a page. The browser's own back and forward buttons do not animate, because React does not start a transition for them. Browsers without view transitions change page instantly.

**Pause control.** The header's Pause animations button (in the mobile menu on phones) stores the visitor's choice and applies it before the next first paint. It and the system reduced-motion setting suppress animation. Artwork uses stills, simulation autoplay stops, and manual step buttons remain usable.

## Accessibility rules

- Visible 2px focus outline in the current ink colour on every interactive element.
- Skip link to `#main`; landmarks: header, nav (labelled), main, footer.
- Headings are sequential on every page (verified by Lighthouse).
- Status is conveyed in text, never by marker shape alone.
- The assistant is a native modal dialog (focus containment, Escape, inert background) with an `aria-live` announcement when an answer completes — not on every streamed token.
- Canvases do not overlap text; their frames have accessible names and artwork selectors use native buttons. Auto-playing motion can be paused from the header (WCAG 2.2.2).
- Full simulations expose their current step as an image description, announce step changes only when the visitor is stepping by hand, and are fully operable from the keyboard.

## Responsiveness

Breakpoints: `sm` 640px, `md` 768px (desktop navigation appears), `lg` 1024px (12-column layouts).

## Print

`@media print` forces black-on-white, hides navigation and interactive controls (`.no-print`), and sets A4 margins. `public/resume.pdf` is printed from `/resume` with these rules.
