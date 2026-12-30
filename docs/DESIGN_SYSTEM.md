# PyLens Studio — Design System

## 1. Visual Direction

**Aesthetic:** *Technical Lab Notebook* — calm, precise, high-contrast developer tool paired with approachable editorial learning prose.

- **Dark theme (`Instrument Slate`, primary default):** Deep charcoal canvas (`#0d1117`), graphite surfaces (`#131822`), elevated panels (`#1a202c`), crisp borders (`#232b38`), high-contrast ink (`#edf2f7`), precision Cobalt accent (`#5c9dff`), and subtle dot-grid lab canvas (`--lab-dot`).
- **Light theme (`Mineral Paper`, toggleable):** Neutral crisp off-white canvas (`#f5f7fa`), pure paper surfaces (`#ffffff`), hairline borders, deep Cobalt-Prussian accent (`#1d56b3`).
- **Strict restraint:** Zero drop-shadow soup, zero neon halos, zero excessive gradients, zero glassmorphism, zero emoji icon systems (custom geometric SVG icons in `src/components/Icons.tsx`).

## 2. Color Tokens (`src/styles/tokens.css`)

- **Surface tiers:** `--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--bg-sunken`, `--bg-active-line`, `--bg-diff-insert`, `--bg-diff-update`, `--bg-diff-delete`.
- **Ink & borders:** `--ink-primary`, `--ink-secondary`, `--ink-muted`, `--ink-dim`, `--hairline`, `--hairline-strong`.
- **Brand accent:** `--accent-cobalt`, `--accent-cobalt-hover`, `--accent-cobalt-ink`, `--accent-cobalt-soft`, `--accent-cobalt-border`, `--focus-ring`.
- **CVD-safe semantic status (Okabe-Ito verified):** `--status-success`, `--status-error`, `--status-warn` (always paired with text/icon labels, never color alone).
- **Python 8-type categorical palette:** `int/float`, `str`, `bool`, `NoneType`, `list`, `dict`, `tuple`, `function`.

## 3. Typography (`src/styles/base.css`)

- **UI / Prose:** Self-hosted `IBM Plex Sans` (`Lexend` and wide-spacing `OpenDyslexic` preset selectable in Lab Preferences — zero external font CDNs).
- **Code / Numbers:** Self-hosted `JetBrains Mono` with **coding ligatures strictly disabled** (`font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0, "zero" 1;`) so `==`, `!=`, `<=`, `>=` remain distinct two-character tokens. Tabular numerals (`tnum`) used for metrics, step counters, and matrix tables.
- **Scale:** `html` base `16.5px` (`15.5px` on `<= 480px`), adjustable editor size `13px–24px` (`--code-size`).

## 4. Layout & Responsive Breakpoints (`src/styles/layout.css`)

- **Command bar (`56px` desktop):** Collapses cleanly to a 2-row header at `<= 900px` with horizontally scrollable primary nav (`Home`, `Workbench`, `Flowchart`, `DS & Algo`, `Curriculum`, `Projects`, `Assessments`, `Mastery`).
- **Workbench tri-pane grid:** Resizable via pointer drag AND keyboard arrows on `[role="separator"]`. Below `1024px`, switches to a 3-tab shell (`Learn | Code | Visualize`).
- **Projects studio:** 3-column split-story desktop layout stacks cleanly below `1120px` with bounded editor height (`280px`).
- **Motion:** Transitions strictly GPU-composited (`120ms–190ms`) and disabled automatically under `@media (prefers-reduced-motion: reduce)`.
