/**
 * Desktop icon grid placement: default column-major layout, drag-to-cell
 * snapping, and persistence — implements design.md §2.5.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadJSON, saveJSON, ICON_POSITIONS_KEY } from '../../core/persistence/index.js'
import { TASKBAR_HEIGHT } from '../constants.js'

export const CELL_SIZE = 96
const TOP_MARGIN = 12
const LEFT_MARGIN = 12

function rowsPerColumn() {
  const usableHeight = window.innerHeight - TASKBAR_HEIGHT - TOP_MARGIN
  return Math.max(1, Math.floor(usableHeight / CELL_SIZE))
}

function defaultLayout(iconIds) {
  const rows = rowsPerColumn()
  const positions = {}
  iconIds.forEach((id, i) => {
    positions[id] = { col: Math.floor(i / rows), row: i % rows }
  })
  return positions
}

function cellKey(cell) {
  return `${cell.col},${cell.row}`
}

/** Finds the nearest unoccupied cell to `target`, searching outward in rings. */
function nearestFreeCell(target, occupiedKeys) {
  if (!occupiedKeys.has(cellKey(target))) return target
  for (let radius = 1; radius <= 64; radius++) {
    for (let dCol = -radius; dCol <= radius; dCol++) {
      for (let dRow = -radius; dRow <= radius; dRow++) {
        if (Math.max(Math.abs(dCol), Math.abs(dRow)) !== radius) continue
        const candidate = {
          col: Math.max(0, target.col + dCol),
          row: Math.max(0, target.row + dRow),
        }
        if (!occupiedKeys.has(cellKey(candidate))) return candidate
      }
    }
  }
  return target
}

export function cellToPixels(cell) {
  return { x: LEFT_MARGIN + cell.col * CELL_SIZE, y: TOP_MARGIN + cell.row * CELL_SIZE }
}

function pixelsToCell(x, y) {
  return {
    col: Math.max(0, Math.round((x - LEFT_MARGIN) / CELL_SIZE)),
    row: Math.max(0, Math.round((y - TOP_MARGIN) / CELL_SIZE)),
  }
}

/**
 * Owns the { iconId: {col,row} } map for the given icons ({id, name}[]).
 * Unknown ids (icons added since the last save) get a default position;
 * positions for icons that no longer exist are dropped.
 */
export function useIconGrid(icons) {
  const iconIds = useMemo(() => icons.map((icon) => icon.id), [icons])
  const [positions, setPositions] = useState(() => {
    const saved = loadJSON(ICON_POSITIONS_KEY, {})
    const defaults = defaultLayout(iconIds)
    const merged = { ...defaults }
    for (const id of iconIds) {
      if (saved[id]) merged[id] = saved[id]
    }
    return merged
  })

  useEffect(() => {
    saveJSON(ICON_POSITIONS_KEY, positions)
  }, [positions])

  /** Drops a dragged icon at a raw pixel point, snapping to the nearest free cell. */
  const dropIconAt = useCallback(
    (iconId, pixelX, pixelY) => {
      setPositions((prev) => {
        const occupiedKeys = new Set(
          Object.entries(prev)
            .filter(([id]) => id !== iconId)
            .map(([, cell]) => cellKey(cell)),
        )
        const target = pixelsToCell(pixelX, pixelY)
        const finalCell = nearestFreeCell(target, occupiedKeys)
        return { ...prev, [iconId]: finalCell }
      })
    },
    [],
  )

  const pixelPositions = useMemo(() => {
    const result = {}
    for (const id of iconIds) {
      result[id] = cellToPixels(positions[id] ?? { col: 0, row: 0 })
    }
    return result
  }, [positions, iconIds])

  /** "Sort by name" context menu action — re-lays out icons alphabetically. */
  const sortByName = useCallback(() => {
    const sortedIds = [...icons]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((icon) => icon.id)
    setPositions(defaultLayout(sortedIds))
  }, [icons])

  return { pixelPositions, dropIconAt, sortByName }
}
