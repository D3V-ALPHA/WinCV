# WinCV

A personal portfolio site that recreates the Windows 7 desktop in the
browser. Visit the desktop, open **My Computer → Local Disk (C:) → My
CV**, and double-click the CV to read it in a themed in-app PDF viewer
— plus a Calculator, Snake, and Tetris, all styled to match. Fully
responsive, with a distinct full-screen mobile presentation below
768px.

**Live-ish idea, not-yet-live URL:** the project targets
[alidoesdevops.cloud](https://alidoesdevops.cloud/) but has not been
deployed yet as of this writing — see [Deployment](#deployment).

There is no backend, no database, and no authentication. Everything —
the virtual file system, the window manager, the CV — is static and
ships in the build.

## Features

**Built and verified (MVP, Phases 1–12):**

- Boot sequence with real asset-loading progress (not simulated
  delay), skippable by click/tap.
- Desktop with a draggable, grid-snapping icon layout that persists
  across reloads (`localStorage`), a right-click context menu
  (View / Sort by name / Refresh / Personalize), and a Start menu.
- A full window manager: open, drag, resize, focus/z-order, minimize,
  maximize/restore, close — with per-app rules for how many instances
  can be open at once (e.g. multiple Explorer windows, but only one
  Calculator).
- A static, in-memory virtual file system (Computer → Local Disk →
  folders → files) that Explorer browses with breadcrumb navigation.
- CV delivery: **My CV** folder → double-click → themed PDF viewer
  window → working download button, served from a stable, unhashed
  public URL (`/cv/…pdf`) so it stays linkable even as the CV file
  changes.
- **Calculator** — standard four-function mode with memory
  (MC/MR/MS/M±), percent/√/1÷x/±, keyboard input, divide-by-zero
  lock.
- **Snake** — canvas-rendered, keyboard on desktop, swipe + on-screen
  d-pad on mobile, session-only scoring.
- **Tetris** — full SRS rotation system with verified wall-kick
  tables, 7-bag randomizer, hold, ghost piece, next-3 preview,
  DAS/ARR horizontal repeat, guideline scoring and gravity curve;
  on-screen move/rotate/drop buttons on mobile.
- A distinct mobile presentation below 768px: apps open full-screen
  with a back control (minimizes, doesn't close — state like a game
  score survives), a bottom App Switcher replaces the taskbar, and
  long-press opens the same context menus as desktop right-click.
- Discoverability metadata: static `<title>`/description/Open Graph
  tags, JSON-LD `Person` structured data, `robots.txt`, `sitemap.xml`
  — all hand-written into `index.html` rather than JS-injected, since
  link-preview bots don't execute JavaScript.
- Security headers (`vercel.json`): CSP, `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- **Recycle Bin** — a themed joke app: instead of deleted files, it
  lists fictional "rejected applications" (Wayne Enterprises, Stark
  Industries, Umbrella Corporation, Hogwarts, Skynet — not real
  employers), with an "Empty Recycle Bin" button that shows a joke
  message rather than deleting anything.

**Planned (stretch, not started):** a fake file Properties dialog, a
fake Control Panel/System Properties listing skills as "installed
hardware", Sticky Notes with rotating fun facts, a My Pictures folder,
an Internet Explorer icon linking out, persisted window positions,
startup/UI sound effects, a custom domain. See `docs/SRS.md` §10 for
the full backlog.

## Tech Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | React 19 + Vite | No SSR needed (no per-request dynamic data); Vite gives a lighter, faster SPA build than a full framework for this |
| Global/OS state | Zustand | Minimal boilerplate for window manager state; no server round-trips to coordinate |
| Styling | Plain CSS Modules | Pixel-accurate Aero gradients/glass-blur fight utility-first frameworks; hand-authored CSS gives full control |
| Games rendering | HTML5 Canvas | Standard, performant choice for Snake/Tetris |
| Persistence | `localStorage` only | No server, no cookies/sessions |
| Testing | Vitest | Fast, Vite-native test runner |
| Linting | oxlint | Fast Rust-based linter |
| Hosting | Vercel (free tier) | Static output deploys trivially, meets the zero-backend constraint |

No real Microsoft assets are used for the *icon set or UI chrome* —
those are custom-drawn (see `src/assets/icons/Icon.jsx`). Two assets
are a deliberate, owner-approved exception to that rule: the Start
button glyph and the desktop wallpaper are Windows-7-styled/derived
images the project owner explicitly chose to use for this personal,
non-commercial homage (recorded in the project's private `rules.md`
§5, not part of this published repo). This project is a parody-style
tribute, not a claim of Microsoft affiliation or endorsement.

## Architecture

WinCV is a single static single-page app — one bundle, no API layer,
no database:

```mermaid
flowchart LR
    subgraph Vercel["Vercel (Free Tier)"]
        CDN["Static hosting + CDN"]
    end
    Visitor["Visitor's browser"] -->|HTTPS| CDN
    CDN -->|serves| Bundle["React + Vite SPA bundle<br/>(all app logic runs client-side)"]
    Bundle -->|bundled static asset| CV["CV PDF (public/cv/)"]
```

Inside the bundle, everything is organized around three decoupled
"core" modules so new apps can be added without touching the window
manager or desktop:

```mermaid
flowchart TB
    subgraph Core["src/core — generic infrastructure, app-agnostic"]
        WM["windowManager<br/>open/focus/z-order/minimize/maximize/close"]
        VFS["vfs<br/>static read-only file tree"]
        Registry["appRegistry<br/>appId → component + window metadata"]
        Actions["fileActions<br/>VFS defaultAction → windowManager.openWindow"]
        Persist["persistence<br/>localStorage wrapper"]
    end

    subgraph Shell["Presentation layer (same state, two renderers)"]
        Desktop["os/DesktopShell<br/>≥768px: floating windows, taskbar"]
        Mobile["mobile/MobileShell<br/>below 768px: full-screen apps, app switcher"]
    end

    subgraph Apps["src/apps — the actual programs"]
        Explorer
        PdfViewer
        Calculator
        Snake
        Tetris
    end

    VFS --> Actions --> WM
    WM --> Desktop
    WM --> Mobile
    Registry --> Desktop
    Registry --> Mobile
    Apps -. registers into .-> Registry
    Desktop --> Persist
```

The CV open flow — the site's actual product goal — ties this
together end to end:

```mermaid
sequenceDiagram
    participant U as Visitor
    participant D as Desktop
    participant FA as fileActions
    participant WM as windowManager
    participant EX as Explorer
    participant PV as PdfViewer

    U->>D: double-click "My CV" shortcut
    D->>FA: openNode(vfsNode)
    FA->>WM: openWindow('explorer', {folderId})
    WM->>EX: render at Computer/Local Disk/My CV
    U->>EX: double-click the .pdf file
    EX->>FA: openNode(fileNode)
    FA->>WM: openWindow('pdf-viewer', {src, fileName})
    WM->>PV: render
    PV-->>U: themed viewer + working download link
```

See [`docs/high_level_architecture.md`](docs/high_level_architecture.md)
for the full module breakdown and extension points, and
[`docs/design.md`](docs/design.md) for the visual/UX spec. (A
`rules.md` also exists locally with the hard constraints — security,
IP, state management — this codebase follows, but it's an internal
dev-process doc kept out of the published repo, not something a
cloned copy will have.)

## Project Structure

```
src/
├── core/                 # generic, app-agnostic infrastructure
│   ├── windowManager/    # Zustand store: window lifecycle
│   ├── vfs/              # static file-system tree + query API
│   ├── appRegistry/      # appId -> component + window metadata
│   ├── fileActions/      # VFS defaultAction -> windowManager bridge
│   └── persistence/      # localStorage helpers
├── os/                   # ≥768px desktop presentation
│   ├── Boot/, Desktop/, Window/, Taskbar/, StartMenu/,
│   │   ContextMenu/, Shutdown/
│   └── DesktopShell.jsx
├── mobile/               # <768px presentation (same state as os/)
│   ├── MobileShell.jsx, MobileHome/, MobileAppView/, AppSwitcher/
│   └── useIsMobile.js, useLongPress.js, constants.js
├── apps/                 # the actual programs
│   ├── Explorer/, PdfViewer/, Calculator/, Snake/, Tetris/
│   └── index.js          # side-effect entry: registers every app
├── assets/               # icons (custom-drawn) + wallpaper
└── main.jsx, App.jsx     # picks DesktopShell vs MobileShell

public/
├── cv/                   # the CV PDF, unhashed & stable URL
├── robots.txt, sitemap.xml, og-image.png
└── favicon.svg
```

## Getting Started

Requires Node `^20.19.0` or `>=22.12.0` (Vite 8's minimum).

```bash
git clone https://github.com/D3V-ALPHA/WinCV.git
cd WinCV
npm install
npm run dev
```

Then open the printed local URL (Vite's default is
`http://localhost:5173`).

### Other scripts

```bash
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
npm run lint      # oxlint
npm test          # vitest (93 tests across windowManager, vfs,
                  # calculatorReducer, snakeLogic, tetrisLogic)
```

## Deployment

- **Target**: Vercel, framework preset **Vite**, no environment
  variables required (there's no backend to configure).
- Push to `main` auto-deploys the production branch once the project
  is connected on Vercel.
- `vercel.json` at the repo root applies security headers (CSP,
  `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) to
  every route — see the project's private `rules.md` §2.
- No build-time secrets: `npm run build` needs nothing beyond
  `npm install`.

## Architecture Decisions Worth Knowing

A handful of judgment calls got made along the way where the planning
docs didn't pin down a specific answer. Each is recorded in more
detail in the project's private build log, `docs/design.md`, or
`docs/high_level_architecture.md`; summarized here:

- **Mobile breakpoint is 768px** (standard tablet-portrait threshold)
  — not specified anywhere before Phase 10.
- **Mobile "Back" minimizes, not closes** — matches real mobile OS
  back-navigation and keeps state alive (e.g. a game score survives
  a Back-and-restore round trip via the App Switcher).
- **The CV PDF lives in `public/cv/`, not as a hashed `src/assets`
  import** — a Vite `?url` import gets a content hash, which breaks
  the "stable, directly linkable URL" requirement the moment the CV's
  content changes. `public/` files are copied through unhashed.
- **VFS node types are `drive | folder | file | shortcut`** — an
  app-launcher is a `shortcut` whose `defaultAction` is
  `{type: 'openApp', appId}`; there's no separate `app` node type.
- **Explorer navigates in place** rather than spawning a new window
  per folder click, matching real Windows Explorer behavior.
- **Tetris implements the full SRS Guideline** (rotation states,
  verified wall-kick tables, 7-bag, hold, ghost piece, DAS/ARR,
  guideline scoring/gravity) but deliberately excludes T-spin
  detection, back-to-back/combo bonuses, and 20G/Master-mode lock
  variants as out of scope for the stated requirement.
- **No `src/seo/` module** — Open Graph/JSON-LD metadata is
  hand-written directly into `index.html`'s `<head>`, since many
  link-preview bots don't execute JavaScript and only read raw HTML.

## Testing Notes

- No auth/session logic exists to test — there is none in this
  project, by design.
- Test coverage is concentrated on `core/windowManager`, `core/vfs`,
  and the three games'/Calculator's pure logic modules
  (`calculatorReducer`, `snakeLogic`, `tetrisLogic`), since those are
  what everything else depends on or where incorrect behavior would
  be most visible.
- UI/interaction behavior (drag, resize, mobile touch controls,
  keyboard input) was verified through live manual walkthroughs each
  phase rather than component snapshot tests, given the visual/
  skeuomorphic nature of the project.

## License / Disclaimer

No license file is published; this is a personal portfolio project.
It recreates the Windows 7 visual language as a parody-style homage —
it is not affiliated with, endorsed by, or claiming any rights from
Microsoft. See the project's private `rules.md` §5 for the full IP
policy.
