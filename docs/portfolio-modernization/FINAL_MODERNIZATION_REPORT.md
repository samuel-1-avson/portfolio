# Final modernization report

Date: 9 November 2026 · Branch: `feat/portfolio-modernization` (from `main` at `f04566c`) · Commit `ff55b60` (DCO signed off) · Merged to `main` via [PR #1](https://github.com/samuel-1-avson/portfolio/pull/1) as `cd76da3` at 21:32 UTC · **Deployed to production** at <https://samuel-seven-gamma.vercel.app> — see [Production deployment](#production-deployment).

## December 2026 update

Date: 29 December 2026 · Branch: `feat/3d-field-simulations` · **Not merged or deployed at the time of writing.** Everything below this section is the November record.

### What changed

- **Facts re-checked against the repositories.** BitMomo, ProxyHubb, CipherVault, CREG and the cold-store system were updated, Algo Pal was added with a case study (22 projects, 6 case studies), and the dead source link for Smart Proxy System was removed. Details: [GITHUB_PROJECT_INVENTORY.md](GITHUB_PROJECT_INVENTORY.md#december-2026-update).
- **ProxyHubb is described as offline.** Its site and docs returned HTTP 522 on 29 December, so the live links are gone from the site, résumé and assistant.
- **3D artwork redrawn.** The hero is now a knot, a ringed sphere and a terrain drawn in halftone dots. The five project models have solid faces, ink edges and shade, take themselves apart when you switch project, and open each case study. The footer has its own live landscape. Stills for both themes come from the scenes themselves (`scripts/capture-art.mjs`).
- **Page transitions.** Pages change with a view transition, and a project's model and title travel from the card into its case study and back.
- **New footer.** “Let’s talk.”, the email address, availability and three links.
- **Less text.** Long passages moved behind rows that open in place, and nothing was removed from the assistant's knowledge. Words shown by default: home 461 → 128, Work 885 → 232, About 1,224 → 364, BitMomo case study 1,131 → 697.
- **Text never fades on scroll.** The first version faded rows in, which left text at the bottom edge of the screen too faint to read. Rows now move without fading.
- **Lighter Work page.** Its script went from 51 KB to 5 KB (uncompressed), because the project index now receives only the fields it shows and searches.
- **Monospace font** is no longer preloaded.
- **Assistant.** Trading and backtesting questions lead with Algo Pal; project names are no longer repeated in answers.
- **Résumé.** HTML and PDF regenerated (2 A4 pages, real text).
- **Dependencies.** Lockfile-only patch updates to `ws`, `protobufjs`, `cross-spawn` and `semver` for new advisories.

### Test evidence (29 December 2026, Windows, run locally)

| Check | Result |
| --- | --- |
| Lint, typecheck, build | Pass — 54 static pages |
| Unit tests | **43/43 pass** |
| `npm audit --omit=dev` | **0 vulnerabilities** |
| `npm audit` (incl. dev) | 7 moderate, lint toolchain only |
| Routes | 200 for the 17 pages and files checked; 404 for an unknown path |
| External links | All project and profile links return 200, except npm (403) and LinkedIn (999), which refuse automated requests |
| Browser | Headless Edge on the production build: desktop, dark theme and 390px without horizontal scroll; transitions, assistant panel, menu, search and filters; stills with reduced motion, with WebGL off and without JavaScript; the pause button freezes the artwork. Not tested on a physical phone, in Safari or in Firefox |
| Assistant | Local only, without a model key. The new wording has not been tested with the live Gemini model |

Lighthouse on the local production build. Mobile is the median of three runs, desktop a single run. Accessibility, best practices and SEO are **100 on every page** in both. "Before" is the same measurement on the previous design, earlier the same day.

| Page | Mobile performance (before) | LCP | CLS | TBT | Desktop performance |
| --- | :-: | :-: | :-: | :-: | :-: |
| `/` | 93 (89) | 3.0 s | 0.001 | 125 ms | 100 |
| `/work` | 94 (85) | 2.9 s | 0.000 | 138 ms | 100 |
| `/work/bitmomo` | 91 (88) | 2.9 s | 0.000 | 212 ms | 100 |
| `/work/algo-pal` | 95 (89) | 2.4 s | 0.000 | 203 ms | 100 |
| `/about` | 95 (90) | 2.5 s | 0.000 | 176 ms | 100 |
| `/resume` | 91 (90) | 2.8 s | 0.042 | 202 ms | 100 |

All six pages meet the 90+ mobile target. Single runs vary by several points on this machine. Production was not measured.

Next.js builds on Windows do not emit font preload tags, but Vercel builds do. Adding the tags through a local proxy, the home page scored 87 and 86 with both fonts preloaded and 90 and 90 with Geist Sans only, so only Geist Sans is preloaded now.

### Open issues

1. **The live code is not on `main`.** Production has served a Vercel CLI deployment of the 3D version since 28 November 2026. Its commit is on neither `main` nor any remote branch, so the next deployment from `main` would remove the 3D work. Merging this branch fixes that.
2. **The live site is out of date until this work is deployed.** For example, its assistant still says the ProxyHubb marketplace is live.
3. **GitHub Actions still cannot start** because of the account billing lock, so CI and the weekly metadata sync do not run.
4. The remaining seven development advisories need a larger lint-toolchain update.

## Outcome in one paragraph

The portfolio was rebuilt in place on its existing Next.js stack as a multi-page, black-and-white site whose every project claim traces to a GitHub repository. The four priority projects — BitMomo, ProxyHubb, CipherVault and CREG — were investigated in their repositories and now lead the site as case studies alongside NeuroBench, with honest status wording (testnet, public alpha, released). Gamification, terminal effects, the canvas background and ~50 dead or obsolete files were removed. The AI assistant was rebuilt with real token streaming, a knowledge base generated from the same content as the pages, project recommendations, deterministic contact/greeting answers, a full fallback when the model is unavailable, and fixes to its input-size and logging gaps. A new HTML résumé and a two-page PDF are generated from the same data. Lint, typecheck, 34 unit tests and the production build pass; Lighthouse accessibility, best-practices and SEO are 100 on every measured page. The work was merged through PR #1 and is live in production, where the assistant answers through Gemini.

## What changed

### Content and evidence
- Inventory of 83 repositories (+ PosAI in an organisation): [GITHUB_PROJECT_INVENTORY.md](GITHUB_PROJECT_INVENTORY.md).
- New typed content model in `src/content` — 21 projects (5 featured with case studies, 10 standard, 6 archive), experience, education, skills, verified recognition, 13 timeline milestones.
- Corrected or replaced inaccurate claims, notably: CREG (was described with ERC-721/Polygon/ZK features it does not have), BitMomo (was "concept"), ProxyHubb (wrong stack), NeuroBench (inconsistent 90+/285+; repository has 294 IPC commands), unverified awards withheld.
- Private repositories (BitMomo, PosAI, ProxyHubb — made private during the audit — and others) have no source links; a validator scans all public content for internal identifiers (cloud project IDs, IPs, internal hostnames).

### Design and UX
- Monochrome design system ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)): white/black tokens, inverted bands, Geist Sans/Mono self-hosted, numbered section rules, 44px targets, light-first with optional dark theme.
- Information architecture: `/` (hero, case studies, recruiter "at a glance", more work, recent milestones), `/work` (case studies + filter/search index), `/work/[slug]` (21 shareable pages), `/about`, `/resume`, contact band on every page, custom 404.
- Motion: page entrance (transform only), scroll-driven reveals where supported, underline/arrow hovers, nav indicator; all disabled under `prefers-reduced-motion`; content never hidden.
- Architecture diagrams as accessible HTML for every case study.

### Removed
Gamification (XP bar, levels, achievements, toasts, modal, icons, `lib/gamification.ts`), Konami/"hacker mode", scanlines, typewriter, glitch text, full-screen canvas, command palette, terminal boot/window, nine unused visual components, unused `Chatbot.tsx`, project/blog/résumé modals, blog section, Create Next App SVGs and favicon, `src/data/portfolio.ts` and the old assistant libraries (replaced). The July audit moved to `docs/portfolio-modernization/archive/`.

### AI assistant
See [AI_ASSISTANT_ARCHITECTURE.md](AI_ASSISTANT_ARCHITECTURE.md). Streaming NDJSON API; retrieval with aliases (e.g. "ProxySocialHub" → ProxyHubb) and category recommendations; related-project cards, actions and sources rendered from server data; prompt-injection delimiter neutralisation; streamed 16 KB body cap (fixes the chunked-body bypass); structured telemetry without message content; native `<dialog>` panel with stop/retry, session memory and `Ctrl/⌘+K`; panel code lazy-loaded.

### CV
`/resume` and `public/resume.pdf` (2 pages, regenerated) built from content; changes and open questions in [CV_UPDATE_REPORT.md](CV_UPDATE_REPORT.md). The original CV PDF in the repository root is untouched.

### Platform
- Next.js 16.2.10 → **16.4.5** (critical/high advisories in 16.2.x); removed the now-vulnerable PostCSS 8.5.10 override (Next 16.4.5 pins 8.5.23).
- Tighter security headers (`frame-ancestors 'none'`, `X-Frame-Options: DENY`, `object-src 'none'`, COOP, HSTS).
- SEO: `metadataBase`, canonical URLs, per-page metadata, generated OG images (site + 21 projects), Person/WebSite/SoftwareSourceCode/CreativeWork JSON-LD, real sitemap, robots disallowing `/api/`.
- GitHub snapshot script + weekly PR workflow; résumé PDF script; vector-search scripts ported (and now delete stale objects).
- Lint now also covers `scripts/`.

## Test evidence

All commands run on Windows, Node 24.20.0, in this session.

| Check | Result |
| --- | --- |
| `npm run lint` (src, scripts, config) | Pass — 0 problems |
| `npm run typecheck` | Pass |
| `npm run test` | **34/34 pass** (8 suites: content, validation, knowledge privacy, retrieval/recommendations, intents/answers, prompt safety, chat orchestration, rate limiting) |
| `npm run build` (Next 16.4.5, webpack) | Pass — 52 static pages + `/api/chat` |
| `npm audit --omit=dev` | **0 vulnerabilities** |
| `npm audit` (incl. dev) | 8 moderate, all in the ESLint/typescript-eslint toolchain; the only fix offered is a breaking downgrade of `eslint-config-next` to v15, so not applied |
| `/api/chat` live contract (production server) | 200 NDJSON `meta → delta → done`; 400 bad JSON/history; 403 foreign Origin; 405 GET; 413 20 KB body and 900-char message; 415 wrong content type; 429 after the per-minute limit; `X-Request-Id` on every response |
| Route smoke test | 200 for `/`, `/work`, `/work/bitmomo`, `/work/proxyhubb`, `/about`, `/resume`, `/resume.pdf`, `/sitemap.xml`, `/robots.txt`, OG images; 404 for unknown paths; no ProxySocialHub source link emitted |
| Browser checks (in-app browser) | Desktop and 375px mobile layouts with no horizontal scroll; mobile menu (focus to first link, Escape); work filter via `?category=`; dark theme; assistant: open from header, suggestion answered with project card/actions/sources, "Ask about CipherVault" button, Escape restores focus, `Ctrl+K` reopens; no console errors |
| Résumé PDF | Generated from `/resume` with headless Edge; 2 A4 pages; text extracted and reviewed |

### Lighthouse (Lighthouse 12 via `npx`, headless Edge, local production build)

Mobile (default simulated throttling):

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| `/` | 90 | 100 | 100 | 100 | 2.9 s | 0.025 | 210 ms |
| `/work` | 90 | 100 | 100 | 100 | 2.9 s | 0 | 220 ms |
| `/work/bitmomo` | 93 | 100 | 100 | 100 | 2.8 s | 0 | 150 ms |
| `/about` | 93 | 100 | 100 | 100 | 2.8 s | 0.031 | 140 ms |
| `/resume` | 93 | 100 | 100 | 100 | 2.8 s | 0.041 | 140 ms |

Desktop preset: **100 / 100 / 100 / 100** on all five pages (LCP 0.6 s).

Notes: measured on `localhost` (no CDN, no HTTP/2), before the final Next 16.4.5 upgrade; production numbers on Vercel will differ and were not re-measured. Two runs failed with Lighthouse's `NO_NAVSTART` trace error and were re-run. The first mobile run (before removing the opacity fade from the page entrance) scored 88–93; the case-study page had one heading-order issue (fixed).

## Production deployment

| Step | Result |
| --- | --- |
| Pull request | [PR #1](https://github.com/samuel-1-avson/portfolio/pull/1), ready for review. Checks on `ff55b60`: DCO ✔ (after amending with a sign-off), GitGuardian ✔, Vercel previews ✔ for both projects. The two `verify` CI runs could not start: *"The job was not started because your account is locked due to a billing issue."* Lint, typecheck, tests and build were run locally instead (all pass). |
| Merge | Merge commit `cd76da3` into `main`, pinned to head `ff55b60`, 21:32 UTC, 9 Nov 2026. Branch kept. |
| Vercel | Vercel's GitHub integration deployed production for both linked projects from `cd76da3`: **`samuel`** (serves `samuel-seven-gamma.vercel.app`) and **`portfolio`**. Both reported `success` within about two minutes. The Vercel CLI on the build machine was logged out and was not used. |
| Public routes | `https://samuel-seven-gamma.vercel.app`: 200 for `/`, `/work`, `/work/bitmomo`, `/work/ciphervault`, `/about`, `/resume`, `/resume.pdf`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image`; 404 for an unknown path; no old-site markup (Konami, XP bar, achievements, terminal green, typewriter); CSP and `X-Frame-Options: DENY` present. Home page checked visually in a browser. |
| Live assistant | A Gemini key **is** configured on Vercel, so production answers in `model` mode with streamed tokens. Three example questions were answered accurately in 1–2 s: BitMomo (described as a cloud testnet system, links bitmomo.app), CipherVault's stack (exact list), and best architecture example (BitMomo, CREG, CipherVault with correct reasons). |

Previews created by the integration redirect to Vercel sign-in (deployment protection), so only the account owner can view them.

## Acceptance criteria

| Criterion | Status |
| --- | --- |
| Green/black and grey-heavy identity replaced by consistent black-and-white | **Met** |
| Unnecessary gamification removed | **Met** |
| Readable, minimal, responsive | **Met** (375px and desktop verified; tablet not separately screenshotted) |
| GitHub analysed; portfolio represents significant current work | **Met** — with the gaps listed below |
| ProxySocialHub, CipherVault, BitMomo, CREG investigated and represented with evidence | **Met** |
| Compelling technical case studies for selected projects | **Met** — 5 case studies; no screenshots yet |
| Assistant more accurate, useful, secure, integrated | **Met** — unit tests, local API checks, and live Gemini answers on production verified after deployment |
| CV reflects verified experience and projects | **Met, pending owner confirmation** of the items in the CV report |
| Simpler, purposeful navigation | **Met** — Work, About, Résumé, Contact + Ask AI |
| Accessibility expectations on important pages | **Met** — Lighthouse a11y 100; keyboard paths checked. Not a full manual WCAG 2.2 audit with a screen reader |
| Builds and passes tests | **Met** locally; GitHub Actions blocked by an account billing lock |
| Implementation and limitations documented | **Met** — eight documents in this folder |

## Known issues and limitations

1. **GitHub Actions cannot run** until the account billing lock is cleared, so CI (`verify`) and the weekly GitHub-snapshot workflow will not execute. Checks were run locally for this release.
2. **Rate limiting is per instance** (in memory). Adequate for a portfolio; use a shared store for high traffic.
3. **No project screenshots.** Most strong projects are private; images need owner approval.
4. **Unverified items withheld** (two awards, CWA, "4,097 submissions"); **no evidence found** for mining-technology or fleet-management work.
5. **ProxySocialHub became private** at 20:12 UTC on 9 Nov 2026, mid-audit. The site now links only proxyhubb.com and its docs.
6. **Dev-dependency advisories** (8 moderate, lint toolchain only) remain.
7. **CSP keeps `'unsafe-inline'` for scripts** (Next.js bootstrap, theme script, JSON-LD); nonces would force dynamic rendering.
8. **Old URL fragments** such as `/#projects-neurobench` from the previous sitemap now land on the home page rather than the project.
9. Local research artefacts (repo summaries, a shallow clone of `Neurostate`, Lighthouse JSON) are in `.research/`, which is excluded via `.git/info/exclude` and never committed. Delete it when no longer needed. `.claude/launch.json` (preview server config) is also untracked.

## Recommended next steps

1. Review the owner questions in [CV_UPDATE_REPORT.md](CV_UPDATE_REPORT.md) and correct `src/content/profile.ts` where needed — the current answers are now public.
2. Clear the GitHub billing lock so CI and the weekly metadata sync can run again.
3. Check the live site on a real phone.
4. Set the git `user.email` to a real address; the release commit carries the placeholder `samuel.avornyoh@example.com`.
5. Follow [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) for screenshots, a shared rate limiter, an assistant evaluation set and Playwright smoke tests.
