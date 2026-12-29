# Design system — monochrome

The portfolio uses a strict black-and-white identity. Hierarchy comes from type scale, weight, spacing, hairlines and inversion — never from colour. Source of truth: [`src/app/globals.css`](../../src/app/globals.css) and [`src/components/ui/primitives.tsx`](../../src/components/ui/primitives.tsx).

## Principles

1. **Evidence first.** Layouts make the work and its status easy to scan; nothing decorative competes with it.
2. **Black and white only.** White page, black ink, black bands with white ink. Neutral greys support secondary text, hairlines and faint hover or drafting marks.
3. **One accent: inversion.** Emphasis is a filled black button, a black band, or an underline. No green, gradients, glow, glass or neon.
4. **Content is visible without JavaScript or motion.** Animation only enhances; the page is complete with every animation disabled.
5. **Monospace is metadata.** Geist Mono marks labels, indices, dates and status — never paragraphs.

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
| Display (`text-display`) | Geist Sans 600 | `clamp(2.55rem, 1.35rem + 5vw, 5.25rem)` | line-height 1.01, tracking −0.042em, `text-wrap: balance` |
| Title (`text-title`) | Geist Sans 600 | `clamp(1.9rem, 1.3rem + 2.4vw, 3.1rem)` | section titles |
| Lede (`text-lede`) | Geist Sans 400 | `clamp(1.12rem, …, 1.35rem)` | introductions |
| Body | Geist Sans 400 | 17px / 1.65 | `text-wrap: pretty`, max ~68ch (`.prose-body`) |
| Label (`.label`) | Geist Mono 400 | 12px, uppercase, 0.085em | eyebrows, metadata, indices |
| Tag | Geist Mono 400 | 11.5px | technologies |

Fonts are self-hosted through the `geist` package (`next/font/local`), so builds do not depend on Google Fonts and there is no third-party font request. Only Geist Sans is preloaded; Geist Mono sets small labels and loads after the first screen's main content ([`src/app/fonts.ts`](../../src/app/fonts.ts)).

## Layout and spacing

- Container: `max-w-6xl` with a 16px gutter on phones, 24px on tablets, 32px on desktop.
- Grid: 12 columns on large screens. Case studies use a 3/9 split (section label / content). The home hero pairs the introduction with a field study; featured work pairs a project selector with a single gallery stage.
- Vertical rhythm: sections are separated by `py-20` (80px) on mobile and `py-28` (112px) on desktop.
- Every section opens with a **numbered rule**: a 1px black rule, a monospace index (`01`), an uppercase label and a large title.
- Touch targets are at least 44×44px (`min-h-11`, `size-11`).

## Components

| Component | File | Notes |
| --- | --- | --- |
| `Container`, `SectionHeading`, `Eyebrow` | `ui/primitives.tsx` | Layout and numbered headings |
| `ButtonLink` / `buttonClasses` | `ui/primitives.tsx` | `primary` (filled), `secondary` (outlined, inverts on hover), `ghost` |
| `Tag`, `TagList` | `ui/primitives.tsx` | Technology chips; `max` collapses the rest into `+n` |
| `StatusLabel` | `ui/primitives.tsx` | Square marker: filled for live/released, outlined for everything else; status text is always present |
| `ExternalLink`, arrows | `ui/primitives.tsx` | External links announce "(opens in a new tab)" |
| `FeaturedProjectRow`, `ProjectRow` | `work/ProjectList.tsx` | Editorial rows for case studies and compact rows for the index |
| `ProjectExplorer` | `work/ProjectExplorer.tsx` | Category toggle buttons (`aria-pressed`), search, archive disclosure |
| `ArchitectureDiagram`, `FlowSteps` | `work/ArchitectureDiagram.tsx` | Diagrams as semantic HTML lists — readable by screen readers and printable |
| `SiteHeader` | `site/SiteHeader.tsx` | Sticky, translucent header; active-route underline; mobile disclosure menu |
| `SiteFooter` | `site/SiteFooter.tsx` | Inverted contact band on every page (`#contact`) |
| `AssistantPanel` | `assistant/AssistantPanel.tsx` | Native modal `<dialog>` side sheet |
| `FieldBackdrop` | `field/FieldBackdrop.tsx`, `field/field-scene.ts` | The 3D dot field (three.js) — see below |
| `Simulation` | `simulations/Simulation.tsx`, `simulations/stages/*` | Animated project simulations — see below |
| `MotionToggle` | `motion/MotionToggle.tsx`, `motion/motion.ts` | Site-wide "Pause animations" control |

## Spatial artwork

- **Field studies.** The home hero can morph a single halftone point cloud between a twisted torus, an orbital sphere and a terrain. Drag to orbit the sculptures or tap terrain for a ripple. The footer echoes the terrain as a still.
- **Selected work.** Five abstract models illustrate the featured systems. Switching projects swaps the model in a single canvas; architecture details and real project status remain in text beside it. These models are illustrations, not live product data.
- **Progressive loading.** Each canvas begins with a transparent WebP rendered from the same scene. The poster takes its ink colour from the current theme. Load the live scene only near the viewport after interaction, and skip it on Save-Data, reduced motion, the site-wide pause setting, or browsers without WebGL. Unavailable or lost graphics contexts leave a usable poster; the shape and project selectors still work.
- **Frame budget.** Both canvases cap pixel ratio and stop animation off-screen or in a hidden tab. Only the hero and the selected-work plate render in WebGL; the footer uses its static poster.

## Project simulations

Each featured project has a short, looping simulation of how it works — an invoice becoming a verified settlement, an escrowed proxy session, encrypt-replicate-restore, a publish decided by quorum, a state machine stepping through generated code.

- **Drawn in ink and paper only.** 480×300 SVGs using the same two colours, 1px strokes and Geist Mono labels as the rest of the site. Hatching (not grey) marks a second category.
- **Driven by steps, not timelines.** A simulation is a list of steps (copy in `src/content/simulations.ts`); the drawing is a pure function of the current step and CSS transitions do the tweening. With motion off it simply jumps between states.
- **Two sizes.** On the Work page each case-study row shows a compact, decorative preview (hidden from assistive technology). On the case-study page the full version adds the step title and explanation, clickable step markers and Play/Pause, Previous and Next buttons.
- **Plays only while on screen** (IntersectionObserver), and stops when the visitor pauses motion or prefers reduced motion; stepping by hand always works.
- **Loaded on demand.** `LazySimulation` reserves the simulation's box and mounts the player (a separate chunk) only when it is within 300px of the viewport, so a page listing five simulations does not pay for them at load.
- **Honest.** Every simulation carries a caption stating it is illustrative, and repeats the project's real status where it matters (for example, all five CREG testnet validators are run by the maintainer; ProxyHubb is offline while version 2 is built).

## Motion

| Interaction | Implementation | Duration |
| --- | --- | --- |
| Page entrance | Transform-only settle on route changes; case studies also animate between slugs | 485ms |
| Hero headline | Two masked lines enter in sequence | 680ms, 75ms stagger |
| Section reveals | CSS scroll timelines where supported; keyboard focus always reveals content | entry 0–28% |
| Navigation | Active route underline, scroll progress and a disclosure menu on narrow screens | 180–300ms |
| Theme | Circular reveal when native view transitions are available; instant toggle otherwise | 440ms |
| Assistant | Native modal slides in with a backdrop fade | 420ms |
| 3D field | GPU morph between three shapes | 950ms |
| Simulations | Step progress, active data packets and paced transitions | 2.4s per step; 3.8s on the last |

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
