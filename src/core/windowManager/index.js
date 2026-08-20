/**
 * Window manager — the single source of truth for window lifecycle
 * (rules.md §3): open/close/focus/z-order/minimize/maximize/geometry.
 *
 * This module knows nothing about what any individual app does. It reads
 * generic metadata (default size, min size, resizable, multiInstance) from
 * the app registry and manages chrome and lifecycle only
 * (high_level_architecture.md §3.1).
 *
 * Deliberately NOT handled here, because both need viewport dimensions the
 * render layer owns:
 *   - clamping drag position to the visible desktop (design.md §3)
 *   - the actual pixel rect of a maximized window — `maximized` is a flag the
 *     render layer expands to fill the usable desktop area
 */

import { create } from 'zustand'
import { getApp } from '../appRegistry/index.js'

/** Each new window is offset from the last so they don't stack exactly. */
const CASCADE_STEP = 24
const CASCADE_WRAP = 8
const CASCADE_ORIGIN = { x: 64, y: 48 }

const initialState = {
  windows: [],
  focusedId: null,
  nextZIndex: 1,
  openCount: 0,
}

/**
 * Returns the id of the topmost window that isn't minimized, or null.
 * Used to pick the new focus after the focused window closes or minimizes.
 */
function topmostVisibleId(windows) {
  const visible = windows.filter((w) => !w.minimized)
  if (visible.length === 0) return null
  return visible.reduce((top, w) => (w.zIndex > top.zIndex ? w : top)).id
}

export const useWindowStore = create((set, get) => ({
  ...initialState,

  /**
   * Opens a window for an app. `initialState` may override title, geometry,
   * and carries the app's payload (e.g. which VFS folder Explorer opens at,
   * or which file the PDF viewer renders).
   *
   * If the app disallows multiple instances and one is already open, that
   * existing window is restored and focused instead (SRS FR-10).
   *
   * Returns the window id, or null if the appId isn't registered.
   */
  openWindow(appId, initialWindowState = {}) {
    const app = getApp(appId)
    if (!app) return null

    if (!app.multiInstance) {
      const existing = get().windows.find((w) => w.appId === appId)
      if (existing) {
        get().restoreWindow(existing.id)
        return existing.id
      }
    }

    const { openCount, nextZIndex } = get()
    const cascade = openCount % CASCADE_WRAP
    const id = `${appId}-${openCount + 1}`

    const win = {
      id,
      appId,
      title: initialWindowState.title ?? app.title,
      x: initialWindowState.x ?? CASCADE_ORIGIN.x + cascade * CASCADE_STEP,
      y: initialWindowState.y ?? CASCADE_ORIGIN.y + cascade * CASCADE_STEP,
      width: initialWindowState.width ?? app.defaultSize.width,
      height: initialWindowState.height ?? app.defaultSize.height,
      zIndex: nextZIndex,
      minimized: false,
      maximized: false,
      payload: initialWindowState.payload ?? null,
      restoreRect: null,
    }

    set((state) => ({
      windows: [...state.windows, win],
      focusedId: id,
      nextZIndex: state.nextZIndex + 1,
      openCount: state.openCount + 1,
    }))

    return id
  },

  closeWindow(id) {
    set((state) => {
      const windows = state.windows.filter((w) => w.id !== id)
      return {
        windows,
        focusedId:
          state.focusedId === id ? topmostVisibleId(windows) : state.focusedId,
      }
    })
  },

  /** Raises a window to the top of the z-order and marks it focused. */
  focusWindow(id) {
    set((state) => {
      const win = state.windows.find((w) => w.id === id)
      if (!win) return {}
      // Already focused and already on top — nothing to change.
      if (state.focusedId === id && win.zIndex === state.nextZIndex - 1) return {}
      return {
        windows: state.windows.map((w) =>
          w.id === id ? { ...w, zIndex: state.nextZIndex } : w,
        ),
        focusedId: id,
        nextZIndex: state.nextZIndex + 1,
      }
    })
  },

  minimizeWindow(id) {
    set((state) => {
      const windows = state.windows.map((w) =>
        w.id === id ? { ...w, minimized: true } : w,
      )
      return {
        windows,
        focusedId:
          state.focusedId === id ? topmostVisibleId(windows) : state.focusedId,
      }
    })
  },

  /** Un-minimizes a window (if needed) and focuses it — the taskbar click. */
  restoreWindow(id) {
    const exists = get().windows.some((w) => w.id === id)
    if (!exists) return
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, minimized: false } : w,
      ),
    }))
    get().focusWindow(id)
  },

  /**
   * Maximizes a window, or restores it to its pre-maximize rect. Apps flagged
   * non-resizable (e.g. Calculator) can't maximize, matching Windows 7.
   */
  toggleMaximize(id) {
    set((state) => ({
      windows: state.windows.map((w) => {
        if (w.id !== id) return w
        if (getApp(w.appId)?.resizable === false) return w
        if (w.maximized) {
          return { ...w, maximized: false, ...(w.restoreRect ?? {}), restoreRect: null }
        }
        return {
          ...w,
          maximized: true,
          restoreRect: { x: w.x, y: w.y, width: w.width, height: w.height },
        }
      }),
    }))
  },

  /** Moves a window. Ignored while maximized — a maximized window can't move. */
  updatePosition(id, { x, y }) {
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id && !w.maximized ? { ...w, x, y } : w,
      ),
    }))
  },

  /**
   * Resizes a window, clamped to the app's minimum size. Ignored while
   * maximized, and for apps flagged non-resizable.
   */
  updateSize(id, { width, height }) {
    set((state) => ({
      windows: state.windows.map((w) => {
        if (w.id !== id || w.maximized) return w
        const app = getApp(w.appId)
        if (app?.resizable === false) return w
        const min = app?.minSize ?? { width: 0, height: 0 }
        return {
          ...w,
          width: Math.max(width, min.width),
          height: Math.max(height, min.height),
        }
      }),
    }))
  },

  /** Test/reset helper — clears all window state. */
  reset() {
    set({ ...initialState, windows: [] })
  },
}))

/** Returns a window by id, or undefined. */
export function getWindow(id) {
  return useWindowStore.getState().windows.find((w) => w.id === id)
}
