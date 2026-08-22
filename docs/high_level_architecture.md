# high_level_architecture.md — WinCV

## 1. System Shape

WinCV is a **single static single-page application**. There is no
backend service, no database, and no authentication layer.

```
                    ┌───────────────────────────┐
                    │        Vercel (Free)      │
                    │   Static hosting + CDN    │
                    └─────────────┬─────────────┘
                                  │  serves
                                  ▼
                    ┌───────────────────────────┐
                    │   React + Vite SPA bundle │
                    │  (all app logic runs here)│
                    └───────────────────────────┘
                                  │  bundled static asset
                                  ▼
                    ┌───────────────────────────┐
                    │   CV PDF (repo asset)     │
                    └───────────────────────────┘
```

If a future feature genuinely needs server logic (e.g., a contact form),
it is added as an isolated Vercel Serverless Function — not a general
backend service — and documented as an addendum here. Nothing in v1
requires this.

## 2. Tech Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | React + Vite | No SSR needed (no dynamic per-request data); Vite gives a lighter, faster SPA than Next.js for this use case |
| Global/OS state | Zustand | Minimal boilerplate for window manager / VFS state; Redux would be overkill for a single-tenant app with no server round-trips |
| Styling | Plain CSS / CSS Modules | Pixel-accurate Aero styling (gradients, glass blur) fights with utility-first frameworks; hand-authored CSS gives full control |
| Games rendering | HTML5 Canvas | Standard, performant choice for Snake/Tetris |
| Persistence | `localStorage` only | No server, no cookies/sessions needed |
| Hosting | Vercel (free tier) | Meets the brief; static output deploys trivially |
| Fonts | `"Segoe UI"` system fallback stack + Selawik (open, metric-compatible) as web fallback | Segoe UI is proprietary; Selawik is Microsoft's own free substitute designed for this exact situation |

## 3. Module Breakdown

The application is organized into decoupled modules so that new "apps"
can be added later without touching the window manager or VFS core.

```
src/
├── core/
│   ├── windowManager/     # open/close/focus/z-order/minimize/maximize
│   ├── vfs/                # virtual file system tree + node types
│   ├── appRegistry/        # maps app IDs -> component + icon + default behavior
│   ├── persistence/         # localStorage read/write helpers
│   └── fileActions/          # bridges a VFS node's defaultAction to
│                               # windowManager.openWindow (added Phase 3;
│                               # see §3.5) — used by Desktop, ContextMenu,
│                               # and (Phase 5) Explorer
├── os/
│   ├── Boot/                # boot animation
│   ├── Desktop/              # wallpaper, icon grid, right-click menu
│   ├── Window/                # generic window chrome: drag/resize/focus/
│   │                            # minimize/maximize/close (added Phase 3)
│   ├── Taskbar/               # start button, open windows, clock
│   ├── StartMenu/
│   ├── ContextMenu/
│   ├── Shutdown/              # "Shut Down" goodbye overlay (added Phase 3)
│   └── DesktopShell.jsx        # the >=768px presentation, extracted out
│                                 # of App.jsx in Phase 10 so App.jsx can
│                                 # pick between this and mobile/MobileShell
├── apps/
│   ├── Explorer/               # browses the VFS
│   ├── PdfViewer/               # renders the CV inside a window
│   ├── Calculator/
│   ├── Snake/
│   └── Tetris/
├── mobile/                      # the <768px presentation (§5)
│   ├── constants.js               # MOBILE_BREAKPOINT (768px, see design.md §4)
│   ├── useIsMobile.js              # matchMedia hook driving the shell switch
│   ├── useLongPress.js             # touch long-press -> context menu (FR-28)
│   ├── MobileShell.jsx              # picks MobileHome vs MobileAppView from
│   │                                  # the same windows/focusedId state desktop
│   │                                  # uses — no separate "which screen" state
│   ├── MobileHome/                   # reflowed static icon grid + app launcher
│   ├── MobileAppView/                # full-screen single-app view + back button
│   └── AppSwitcher/                  # bottom bar replacing taskbar on mobile
└── assets/
    ├── icons/
    └── wallpaper/

public/
├── cv/                    # the CV PDF (moved here in Phase 11 — a
│                            # src/assets `?url` import gets a Vite
│                            # content hash, which breaks SRS FR-33's
│                            # "stable" URL requirement the moment the
│                            # CV's content changes; public/ files are
│                            # copied through unhashed)
├── robots.txt              # Phase 11
├── sitemap.xml              # Phase 11
└── og-image.png               # Phase 11 (design.md §7's OG image)

No `src/seo/` module: design.md §7 requires this metadata to be static,
human-written, and NOT JS-injected (many link-preview bots don't execute
JavaScript), so it's hand-written directly into `index.html`'s `<head>`
rather than generated by any runtime or build-time code.
```

### 3.1 Window Manager (`core/windowManager`)
Owns: list of open window instances, each with `{id, appId, position,
size, zIndex, minimized, maximized, focused}`. Exposes actions:
`openWindow(appId, initialState?)`, `closeWindow(id)`,
`focusWindow(id)`, `minimize(id)`, `toggleMaximize(id)`,
`updatePosition/size(id, ...)`. This module knows nothing about what any
individual app does — it only manages window chrome and lifecycle.

### 3.2 Virtual File System (`core/vfs`)
A static tree (see `design.md` §2 for the concrete shape) with node
types `drive | folder | file | shortcut`. Each node declares a
`defaultAction` (e.g., `{type: 'openApp', appId: 'pdf-viewer', payload:
{...}}` or `{type: 'openFolder'}`). Explorer, Desktop, and the
right-click "Open with" menu all consume this same registry, so file
behavior is defined once and reused everywhere.

### 3.3 App Registry (`core/appRegistry`)
Maps an `appId` to: the React component to render inside a window, its
default window size, its icon, and whether multiple instances are
allowed. Adding a new app later (e.g., Sticky Notes) means registering
it here — no changes to the window manager or desktop code.

### 3.4 Persistence (`core/persistence`)
Thin wrapper around `localStorage` for the few things that persist:
desktop icon positions, (stretch) window positions, and any per-session
game high score if we choose to keep it. No sensitive data is ever
stored here.

### 3.5 File Actions (`core/fileActions`)
Added during Phase 3. Owns the one convention the original module list
didn't name a home for: turning a VFS node's `defaultAction` into a
`windowManager.openWindow` call — `openFolder` opens the `explorer` app
with `{folderId}`, `openApp` opens the named app with its payload.
Lives outside both `core/vfs` (read-only data) and `core/windowManager`
(app-agnostic chrome) since it's the thing that couples the two. Desktop
and ContextMenu call `openNode()` from here; Explorer will too (Phase 5).

## 4. Data Flow (CV Open Example)

1. User double-clicks the "My CV" folder icon on Desktop.
2. Desktop dispatches the icon's `defaultAction` → windowManager opens
   an Explorer window rooted at that VFS node.
3. Explorer renders the folder's children from `core/vfs`.
4. User double-clicks the CV file node.
5. That node's `defaultAction` → windowManager opens a `PdfViewer`
   window, passing the static asset path as payload.
6. `PdfViewer` renders the bundled PDF (e.g., via `<embed>`/`<iframe>` or
   a PDF.js-based viewer) and exposes a download button pointing at the
   same static asset URL.

No network request beyond the initial static asset fetch is involved —
everything is already in the client bundle.

## 5. Mobile Architecture

Rather than reusing the desktop window manager with touch shims, mobile
gets a distinct **layout adapter** at the `appRegistry` rendering layer:
below the breakpoint, `openWindow` still tracks the same logical state,
but the render layer shows the focused app full-screen with a persistent
back affordance, and swaps the desktop Taskbar for `mobile/AppSwitcher`.
This keeps the underlying state model (open windows, focus, z-order)
identical across breakpoints — only the presentation differs — which
avoids maintaining two parallel state systems.

## 6. Extension Points (for future incremental work)

- **New app** → add to `apps/`, register in `appRegistry`, add a VFS
  shortcut/file node pointing at it. No window manager changes needed.
- **New VFS content** (My Pictures, Sticky Notes data, etc.) → extend
  the static tree in `core/vfs`; no schema migration since there's no
  database.
- **Contact form / any future write path** → isolated Vercel serverless
  function with its own rate limiting; must not become a general
  backend. Document any such addition here before building it.
- **CV updates without redeploy** → if this becomes a real need,
  swap the static asset for a Vercel Blob URL behind the same
  `PdfViewer` payload contract — no other module changes required.

## 7. Deployment

- Single Vercel project, framework preset: Vite.
- Production branch auto-deploys on push to `main`.
- No environment variables required for MVP (no API keys, no backend
  URL, since there is no backend).
- Recommended: attach a custom domain (see `design.md` §7) once ready.

## 8. Explicitly Not Part of This Architecture

- No server-rendering.
- No API layer.
- No database or ORM.
- No auth/session/cookie handling.
- No third-party CV storage dependency (e.g., Google Drive) in v1 — see
  SRS FR-21 for rationale.
