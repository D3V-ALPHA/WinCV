# design.md — WinCV

## 1. Visual Design

### 1.1 Fidelity Target
Pixel-accurate Windows 7 Aero styling: glass-blur window chrome,
gradient title bars, the classic taskbar/Start orb silhouette (recreated,
not traced from a real logo), rounded window corners, and the
characteristic Aero color palette (blues/teals with translucency).

### 1.2 Fonts
- Primary: `"Segoe UI"` in the font stack, so it renders natively for
  visitors who already have it (most Windows users).
- Fallback: **Selawik** (Microsoft's own free, metric-compatible
  open-source substitute for Segoe UI), self-hosted as a webfont, so
  non-Windows visitors still get a near-identical look without any
  licensing issue.
- Stack: `font-family: "Segoe UI", "Selawik", -apple-system, sans-serif;`

### 1.3 Glass/Blur Effect
Achieved with `backdrop-filter: blur(...)` plus layered semi-transparent
gradients on window title bars and the taskbar. Provide a solid-color
fallback for browsers without `backdrop-filter` support.

### 1.4 Color & Iconography
Recreate the Aero color palette and icon silhouettes from scratch
(custom-drawn or from a permissively-licensed icon set) rather than
extracting real Windows asset files. See `rules.md` §5 for the IP
policy this design must follow.

## 2. Virtual File System — Concrete Structure

```
Desktop/
├── My Computer            (opens Explorer at Computer root)
├── Recycle Bin             (stretch — themed easter egg)
├── My CV                    (shortcut → Computer/Local Disk (C:)/My CV/)
├── Calculator                (shortcut → launches Calculator app)
├── Snake                      (shortcut → launches Snake app)
└── Tetris                      (shortcut → launches Tetris app)

Computer/
└── Local Disk (C:)/
    ├── My CV/
    │   └── FirstName_LastName_CV.pdf
    ├── My Documents/          (stretch — cover letter, certificates)
    └── My Pictures/            (stretch — project screenshots)
```

Each node (see `high_level_architecture.md` §3.2 for the type
definition) declares its icon and `defaultAction`. The CV file's
`defaultAction` is `{type: 'openApp', appId: 'pdf-viewer', payload:
{src: '/assets/cv/FirstName_LastName_CV.pdf'}}`. Right-click on the CV
file exposes "Open", "Open with → Browser" (same action), "Properties"
(stretch — shows a themed fake file-properties dialog with real file
size and last-modified date, a nice authentic touch), and "Download".

## 2.5 Desktop Icon Grid Layout

(Added in Phase 3 to resolve an ambiguity `design.md` didn't originally
cover — see `CLAUDE.md` Progress Log. Follows real Windows 7 defaults:
"Align icons to grid" on, "Auto arrange icons" off.)

- A fixed invisible grid, cell size ~96×96px (icon + label), anchored
  top-left of the desktop area, below any top margin and above the
  taskbar.
- On first load, icons are assigned default positions column-major
  (top-to-bottom, then next column) in the order they appear in the
  VFS desktop array (`core/vfs`).
- Icons are freely draggable but **snap to the nearest unoccupied
  grid cell** on drop. Dropping onto an occupied cell does not swap —
  it re-snaps to the nearest free cell, matching Windows 7 behavior.
- No auto-reflow when the viewport resizes; cell positions are simply
  clamped so a shrunk window can't hide an icon entirely off-screen.
- Positions persist per icon id (as grid coordinates, not raw pixels)
  via `core/persistence` → `localStorage`, per SRS FR-4 / NFR-6.

## 3. Window Behavior Spec (Desktop)

- **Drag**: grab title bar, move window; clamped so the title bar can
  never leave the visible viewport entirely.
- **Resize**: drag from edges/corners; minimum size per app (e.g.,
  Calculator has a fixed/minimum size; Explorer and PdfViewer are
  freely resizable).
- **Focus/z-order**: clicking anywhere in a window brings it to front
  and marks it active; inactive windows show a dimmed title bar per
  Aero convention.
- **Minimize**: animates to its taskbar button; click the taskbar
  button to restore and focus.
- **Maximize/restore**: double-click title bar or use the maximize
  button; snaps to fill the usable desktop area (above the taskbar).
- **Close**: removes the window instance from the window manager state.

## 4. Mobile UX Design

- **Breakpoint: 768px** (resolved in Phase 10 — not pinned to a number
  anywhere before this; 768px is the standard tablet-portrait threshold,
  chosen per CLAUDE.md's "when in doubt" guidance and recorded here as
  the decision. Implemented as `src/mobile/constants.js`.)
- Below the defined breakpoint, tapping an icon opens its app
  **full-screen** — no floating/resizable windows.
- A persistent back affordance (top-left, OS-back-gesture-friendly)
  returns to the desktop. Implemented as **minimizing** the window
  (not closing it) — the doc didn't specify which, and minimize matches
  how "Back" behaves on real mobile OSes (the app stays alive, reachable
  again via the App Switcher) rather than discarding state.
- The desktop Taskbar is replaced by a bottom **App Switcher** bar
  showing icons for currently open apps; tapping switches focus.
- Long-press on an icon opens its context menu (equivalent of
  right-click).
- **Snake** controls: swipe gestures, with an on-screen d-pad as a
  fallback for users who find swipe unreliable.
- **Tetris** controls: dedicated on-screen buttons for move
  left/right, rotate, soft drop, and hard drop — swipe-only Tetris
  controls are unreliable and were deliberately rejected.
- Desktop icon grid reflows to a mobile-appropriate layout (e.g., a
  simple grid) rather than trying to preserve free-form desktop
  positioning at small sizes.

## 5. Boot Sequence Design

- Shows a themed loading/boot animation immediately on load.
- Doubles as the actual asset-loading screen — progress is real, not
  simulated, where feasible.
- Click/tap anywhere skips directly to the desktop.
- Minimum and maximum duration bounds so it never feels either jarring
  (too fast to register) or stuck (too slow with no feedback).

## 6. Games Design Notes

- **Snake**: classic grid-based movement, score increases per food
  item, game-over on self-collision or wall-collision, restart control
  always visible.
- **Tetris**: standard 7-piece bag randomizer, line-clear scoring,
  increasing drop speed with level, next-piece preview, restart
  control always visible.
- Both games render on `<canvas>`, sized to fit their window, and
  scale sensibly in full-screen mobile mode.
- Session-only score tracking for v1 (no persistence requirement) —
  see SRS FR-25.

## 7. Discoverability & SEO (Invisible Layer)

This section implements the discoverability discussion from planning:
the visible product stays a pure OS experience with **no visible
fallback/text route**, but the raw page markup still carries proper
metadata so link previews, search engines, and branded search work
correctly.

- **`<title>` / meta description**: present in the static
  `index.html`, accurate and human-written, not JS-injected — many
  link-preview bots (LinkedIn, Slack) don't execute JavaScript and only
  read the raw `<head>`.
- **Open Graph tags**: `og:title`, `og:description`, and `og:image`
  (a crisp screenshot of the desktop) so shared links render an
  intriguing preview instead of a blank card.
- **JSON-LD `Person` structured data**: embedded in `<head>`, includes
  name, job title/skills summary, and `sameAs` links to LinkedIn and
  GitHub. Fully invisible to the visitor, useful to crawlers.
- **`robots.txt`** and **`sitemap.xml`**: standard hygiene files at the
  domain root.
- **Stable public CV URL**: the CV PDF is served at a fixed, directly
  linkable path so its text content can be indexed independently of
  the JS shell around it.
- **Custom domain** (stretch, recommended): a `yourname.com` domain
  reads better on a resume and carries more weight for branded search
  than a `*.vercel.app` subdomain.
- **Explicit ceiling**: this project will not rank for generic/
  competitive search terms — that was never the goal. The goal is (a)
  looking intentional and correct when scraped/previewed, and (b)
  being fully findable once someone already has your name or the link.

## 8. Creative Touches (Stretch, Prioritized Loosely)

1. Fake file "Properties" dialog for the CV (real file size / last
   modified date).
2. "Shut Down" flow that ends on a themed goodbye screen linking to
   LinkedIn/GitHub.
3. Recycle Bin themed as a joke ("rejected applications").
4. Fake Control Panel → "System Properties" listing skills as
   "installed hardware".
5. Sticky Notes app with rotating fun facts.
6. Internet Explorer icon that opens GitHub/LinkedIn in a new tab.
7. Startup chime and UI click/error sounds (must be easy to mute; never
   autoplay loud audio without a clear mute affordance).
