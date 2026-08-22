/**
 * App registry — maps an appId to its window metadata and React component
 * (high_level_architecture.md §3.3).
 *
 * Metadata is declared here so the window manager can size and title a window
 * without knowing anything about what the app does. Components are attached
 * separately via registerAppComponent(), which lets each app own its own
 * module and lets later phases add apps without touching this file's shape.
 *
 * Adding a new app = add a definition below + call registerAppComponent from
 * the app's module. No window manager or desktop changes required.
 *
 * `icon` values are logical icon keys, not file paths — Phase 3 maps them to
 * the drawn assets.
 */

const definitions = [
  {
    id: 'explorer',
    title: 'Windows Explorer',
    icon: 'folder',
    defaultSize: { width: 760, height: 520 },
    minSize: { width: 400, height: 300 },
    resizable: true,
    multiInstance: true,
  },
  {
    id: 'pdf-viewer',
    title: 'PDF Viewer',
    icon: 'pdf',
    defaultSize: { width: 820, height: 620 },
    minSize: { width: 420, height: 340 },
    resizable: true,
    multiInstance: true,
  },
  {
    id: 'calculator',
    title: 'Calculator',
    icon: 'calculator',
    defaultSize: { width: 320, height: 440 },
    minSize: { width: 320, height: 440 },
    resizable: false,
    multiInstance: false,
  },
  {
    id: 'snake',
    title: 'Snake',
    icon: 'snake',
    defaultSize: { width: 480, height: 560 },
    minSize: { width: 360, height: 440 },
    resizable: true,
    multiInstance: false,
  },
  {
    id: 'tetris',
    title: 'Tetris',
    icon: 'tetris',
    defaultSize: { width: 460, height: 640 },
    minSize: { width: 360, height: 520 },
    resizable: true,
    multiInstance: false,
  },
  {
    id: 'recycle-bin',
    title: 'Recycle Bin',
    icon: 'recycle-bin-full',
    defaultSize: { width: 560, height: 420 },
    minSize: { width: 400, height: 300 },
    resizable: true,
    multiInstance: false,
  },
]

const registry = new Map(
  definitions.map((definition) => [
    definition.id,
    { ...definition, component: null },
  ]),
)

/** Returns the registry entry for an appId, or undefined if unknown. */
export function getApp(appId) {
  return registry.get(appId)
}

/** Returns every registered app, in declaration order. */
export function getAllApps() {
  return [...registry.values()]
}

/** True if this appId has a definition. */
export function isRegistered(appId) {
  return registry.has(appId)
}

/**
 * Attaches the React component an app renders inside its window. Called by
 * each app's own module as those apps are built in later phases.
 */
export function registerAppComponent(appId, component) {
  const entry = registry.get(appId)
  if (!entry) {
    throw new Error(`appRegistry: unknown appId "${appId}"`)
  }
  entry.component = component
}
