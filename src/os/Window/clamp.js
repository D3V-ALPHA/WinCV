import { TASKBAR_HEIGHT, TITLEBAR_HEIGHT } from '../constants.js'

/** How much of the title bar must stay reachable horizontally (design.md §3). */
const MIN_VISIBLE_WIDTH = 80

/**
 * Clamps a window's top-left so its title bar can never leave the visible
 * desktop entirely: some horizontal sliver stays on-screen, and it can't be
 * dragged above the top or below the taskbar (design.md §3).
 */
export function clampPosition(x, y, width) {
  const maxX = window.innerWidth - MIN_VISIBLE_WIDTH
  const minX = MIN_VISIBLE_WIDTH - width
  const maxY = window.innerHeight - TASKBAR_HEIGHT - TITLEBAR_HEIGHT
  return {
    x: Math.min(Math.max(x, minX), maxX),
    y: Math.min(Math.max(y, 0), maxY),
  }
}

/** The usable desktop rect a maximized window expands to fill. */
export function maximizedRect() {
  return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight - TASKBAR_HEIGHT }
}
