/**
 * Virtual file system — read-only query API.
 *
 * Consumers (Explorer, Desktop, context menus) all read file behavior from
 * here, so a node's default action is defined once and reused everywhere
 * (high_level_architecture.md §3.2).
 *
 * There is deliberately no mutation API — see rules.md §3.
 */

import { tree, desktop, COMPUTER_ROOT_ID } from './tree.js'

/**
 * Flat index of every node, built once at module load.
 * Each entry is { node, parentId }.
 */
const index = new Map()

function indexNode(node, parentId) {
  if (index.has(node.id)) {
    throw new Error(`VFS: duplicate node id "${node.id}"`)
  }
  index.set(node.id, { node, parentId })
  for (const child of node.children ?? []) {
    indexNode(child, node.id)
  }
}

indexNode(tree, null)
for (const node of desktop) {
  indexNode(node, null)
}

/** Returns the node with this id, or undefined if there is none. */
export function getNode(id) {
  return index.get(id)?.node
}

/** Returns a node's children (empty array for files/leaf nodes). */
export function getChildren(id) {
  return getNode(id)?.children ?? []
}

/** Returns the parent node, or undefined for roots and desktop entries. */
export function getParent(id) {
  const parentId = index.get(id)?.parentId
  return parentId == null ? undefined : getNode(parentId)
}

/**
 * Returns the ancestor chain from the root down to and including this node —
 * the breadcrumb trail Explorer renders (SRS FR-17).
 */
export function getPath(id) {
  const path = []
  let current = index.get(id)
  while (current) {
    path.unshift(current.node)
    current = current.parentId == null ? null : index.get(current.parentId)
  }
  return path
}

/**
 * Follows a shortcut to the node it points at. Returns the node itself if it
 * isn't a shortcut, and undefined if the shortcut's target is missing.
 */
export function resolveShortcut(node) {
  if (!node) return undefined
  if (node.type !== 'shortcut' || node.targetId == null) return node
  return getNode(node.targetId)
}

/** The desktop-level entries, in display order. */
export function getDesktopNodes() {
  return desktop
}

export { COMPUTER_ROOT_ID }
