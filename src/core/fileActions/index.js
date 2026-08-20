/**
 * Bridges VFS nodes to the window manager (high_level_architecture.md §4,
 * the "CV Open Example" data flow). This is the one place that knows the
 * convention "openFolder means open the 'explorer' app with a folderId
 * payload" — Desktop, ContextMenu, and (later) Explorer all call through
 * here instead of re-implementing that mapping.
 *
 * Deliberately lives outside both core/vfs (read-only data, rules.md §3)
 * and core/windowManager (app-agnostic chrome, high_level_architecture.md
 * §3.1) since it couples the two.
 */

import { resolveShortcut } from '../vfs/index.js'
import { useWindowStore } from '../windowManager/index.js'

/**
 * Runs a VFS node's default action: resolves shortcuts, then opens an
 * Explorer window (for folders) or the target app (for openApp actions).
 * Returns the opened window id, or null if the node/action is unusable.
 */
export function openNode(node) {
  const target = resolveShortcut(node)
  if (!target?.defaultAction) return null

  const { openWindow } = useWindowStore.getState()
  const { defaultAction } = target

  if (defaultAction.type === 'openFolder') {
    return openWindow('explorer', { payload: { folderId: target.id } })
  }
  if (defaultAction.type === 'openApp') {
    return openWindow(defaultAction.appId, {
      payload: defaultAction.payload ?? null,
    })
  }
  return null
}
