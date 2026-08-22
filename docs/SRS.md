# SRS.md — WinCV: Software Requirements Specification

## 1. Purpose

WinCV is a personal portfolio website that recreates the Windows 7 desktop
experience in the browser. The visitor navigates a simulated desktop, opens
a "My CV" folder, and views/downloads the owner's CV as a PDF inside an
in-browser viewer window. The product doubles as both a CV delivery
mechanism and a demonstration of front-end engineering skill (state
management, UI systems, animation, virtual file systems).

## 2. Product Context

- Single-owner personal site, not a multi-tenant product.
- No authentication, no user accounts, no user-generated content.
- No database. No persistent server-side state.
- Traffic is low and bursty (LinkedIn views, job applications). Free-tier
  hosting is sufficient and required by budget constraints.
- The CV changes occasionally (owner updates it manually every so often).

## 3. Goals

1. Deliver a memorable, high-craft "wow" experience that makes the site
   itself a portfolio piece.
2. Get the CV in front of a recruiter/hiring manager in as few, as
   frictionless steps as possible once they've opened the link.
3. Demonstrate strong front-end architecture: clean state management, a
   reusable window-manager abstraction, a virtual file system, and two
   playable games — without becoming an unmaintainable pile of features.
4. Ship a real MVP first. Everything else is incremental.

## 4. Non-Goals (explicitly out of scope)

- No authentication or authorization of any kind.
- No database or persistent backend state.
- No user accounts, comments, contact form (v1), or any write path from
  the public internet into the app.
- No attempt to be a general-purpose OS simulator — only the features
  needed to support the CV flow, the calculator, and the two games.
- No literal reproduction of Microsoft-owned assets (logos, wordmarks,
  original wallpaper file, Segoe UI font file). See `rules.md` for the
  IP policy.
- No SEO fallback/plain-text route — the OS experience is the entire
  visible product (see `design.md` §7 for how discoverability is instead
  handled invisibly via metadata).

## 5. User Roles

There is exactly one class of user: **the visitor**. No role
differentiation, no admin panel, no login. The "owner" only ever
interacts with the project as a developer editing the repo and
redeploying — never through the running application.

## 6. Functional Requirements

### 6.1 Boot Sequence
- FR-1: On first load, show a boot animation (skippable via click/tap)
  that also functions as the asset-loading screen.
- FR-2: Boot sequence must not block indefinitely — if assets load fast,
  the animation still runs a minimum pleasant duration; if slow, it must
  not appear frozen (show progress).

### 6.2 Desktop
- FR-3: Render a desktop with a Windows-7-style wallpaper and desktop
  icons (My Computer, Recycle Bin, My CV shortcut, app shortcuts).
- FR-4: Desktop icons are draggable and reposition persists for the
  session (localStorage optional, see NFR-6).
- FR-5: Right-click on desktop opens a context menu (View, Sort by,
  Refresh, Personalize — personalize can be a stub/easter egg).
- FR-6: Double-click (or tap, on mobile) on an icon triggers that icon's
  default action per the file-association registry (see `design.md`).

### 6.3 Window Manager
- FR-7: Windows can be opened, dragged, resized (desktop only), focused,
  minimized, maximized/restored, and closed.
- FR-8: Focused window is visually distinguished (active titlebar
  styling) and raised to top z-order.
- FR-9: Minimized windows collapse to a taskbar button; clicking restores
  and focuses them.
- FR-10: Multiple windows of the same app may be open simultaneously
  where it makes sense (e.g., multiple Explorer windows), except where
  explicitly restricted (e.g., only one Calculator instance).
- FR-11: On mobile, windows open full-screen instead of floating/resizable
  (see §6.8).

### 6.4 Taskbar & Start Menu
- FR-12: Taskbar shows a Start button, buttons for open windows, and a
  clock.
- FR-13: Start menu lists pinned/available apps and a "Shut Down" action.
- FR-14: "Shut Down" triggers a themed shutdown animation and may link
  out to the owner's LinkedIn/GitHub as a closing easter egg.

### 6.5 Virtual File System (VFS)
- FR-15: A static, in-memory tree represents Computer → Local Disk →
  folders → files, plus Desktop-level shortcuts.
- FR-16: Each node has: id, name, type (drive/folder/file/shortcut),
  icon, and a default action. App launchers are `shortcut` nodes whose
  default action is `{type: 'openApp', appId}` — there is no separate
  `app` node type, since a shortcut with an openApp action already
  covers it. (Resolved in Phase 2: this originally read
  `drive/folder/file/shortcut/app`, which conflicted with the four
  types in `high_level_architecture.md` §3.2.)
- FR-17: File Explorer windows can browse the VFS tree, breadcrumb
  navigate, and trigger default actions on double-click.

### 6.6 CV Delivery Flow
- FR-18: Navigating to Computer → Local Disk → "My CV" folder shows the
  CV file (e.g., `FirstName_LastName_CV.pdf`).
- FR-19: Double-click, or right-click → "Open with" → "Browser", opens
  the CV inside a themed in-app PDF viewer window.
- FR-20: The PDF viewer window provides a working download button.
- FR-21: The CV source file is a static asset bundled in the repository
  (not fetched from an external service) so the flow has no external
  runtime dependency. Updating the CV = replacing the file + redeploy.

### 6.7 Applications
- FR-22: **Calculator** — standard mode (arithmetic, memory, clear),
  styled to match the Windows 7 Calculator.
- FR-23: **Snake** — playable via keyboard (desktop) and swipe or
  on-screen d-pad (mobile), with score tracking for the session.
- FR-24: **Tetris** — playable via keyboard (desktop) and on-screen
  buttons for move/rotate/drop (mobile), with score and line-clear
  tracking for the session.
- FR-25: Game state does not need to persist across reloads (session-only
  is acceptable for v1).

### 6.8 Mobile Adaptation
- FR-26: On viewports below a defined breakpoint, apps open full-screen
  (no drag/resize) with a back control to return to the desktop/home.
- FR-27: A simplified bottom app-switcher replaces the desktop taskbar
  for switching between open apps.
- FR-28: Long-press on an icon triggers the equivalent of right-click
  (context menu).
- FR-29: Games expose on-screen touch controls appropriate to the game
  (Snake: swipe or d-pad; Tetris: buttons for move/rotate/drop).

### 6.9 Discoverability (non-visual)
- FR-30: Static `index.html` includes accurate `<title>`, meta
  description, and Open Graph tags (including an `og:image` screenshot
  of the desktop) so link previews render correctly without executing
  JS.
- FR-31: A JSON-LD `Person` structured-data block is embedded in the
  page `<head>` describing the owner, with `sameAs` links to
  LinkedIn/GitHub.
- FR-32: `robots.txt` and `sitemap.xml` are present.
- FR-33: The CV PDF is served at a stable, directly linkable public URL
  independent of the OS shell around it.

## 7. Non-Functional Requirements

- NFR-1 (Performance): First meaningful paint of the boot screen should
  occur quickly on a typical broadband connection; heavy assets (games,
  calculator) may lazy-load after the desktop is interactive.
- NFR-2 (Security): No secrets, API keys, or credentials in client code
  (there should be none needed at all, since there's no backend). See
  `rules.md` for the full security checklist.
- NFR-3 (Browser support): Latest two versions of Chrome, Firefox,
  Safari, Edge. Graceful degradation acceptable on older browsers
  (e.g., `backdrop-filter` fallback to solid color).
- NFR-4 (Accessibility): Best-effort only — this is an intentionally
  visual/skeuomorphic experience and is not expected to meet full WCAG
  compliance. Do not let this constraint compromise the visual goal.
- NFR-5 (Maintainability): Window manager, VFS, and app registry must be
  decoupled, reusable modules — not entangled per-app logic — so new
  apps can be added later with minimal changes elsewhere.
- NFR-6 (State persistence): All persisted state (window positions, icon
  positions) uses `localStorage` only. No cookies, no server-side
  sessions — there is no server to hold them.
- NFR-7 (Cost): Must run entirely within Vercel's free tier with no
  paid services required for the MVP.
- NFR-8 (No backend): The system must function correctly with zero
  server-side code. If a future feature (e.g., a contact form) requires
  a backend, it should be an isolated, minimal serverless function — not
  a general-purpose API server.

## 8. Constraints & Assumptions

- No authentication — assumed permanently, not just for v1.
- No database — the VFS and CV are static data shipped with the build.
- Deployment target: Vercel (frontend only; no separate backend
  service).
- The project is developed and evolved incrementally after this initial
  MVP — architecture must not paint the project into a corner for
  adding stretch features later (see `high_level_architecture.md` §6 for
  extension points).

## 9. MVP Definition (ship this first)

Boot animation → Desktop with draggable icons + context menu → Taskbar +
Start menu → Full window manager → VFS-backed File Explorer → CV
open-in-browser-PDF flow with download → Snake → Tetris → Calculator →
Mobile-adapted UX for all of the above → Discoverability metadata (FR-30
to FR-33).

## 10. Stretch Backlog (post-MVP, incremental)

- Recycle Bin (with a joke "rejected applications" theme)
- Sticky Notes app with fun facts/trivia
- My Pictures folder with project screenshots
- Fake Control Panel → "System Properties" listing skills as "installed
  hardware"
- Internet Explorer shortcut opening GitHub/LinkedIn
- Persisted window positions across sessions (localStorage)
- Startup/error/click sound effects
- Custom domain instead of `*.vercel.app`
