import { useState } from 'react'
import { openNode } from '../../core/fileActions/index.js'
import { DesktopIcon } from './DesktopIcon.jsx'
import styles from './Desktop.module.css'

/**
 * Wallpaper + icon grid (SRS FR-3/FR-4/FR-6). Right-click on empty space
 * opens the background context menu (FR-5); right-click on an icon opens
 * the per-icon menu. Icon grid state (positions, drag/drop, sort) is owned
 * by the caller's useIconGrid() so the "Sort by name" context menu action
 * can reach it without a ref workaround.
 */
export function Desktop({ nodes, pixelPositions, dropIconAt, onBackgroundContextMenu, onIconContextMenu }) {
  const [selectedId, setSelectedId] = useState(null)

  function handleBackgroundMouseDown(event) {
    if (event.target === event.currentTarget) {
      setSelectedId(null)
    }
  }

  function handleBackgroundContextMenu(event) {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    setSelectedId(null)
    onBackgroundContextMenu?.({ x: event.clientX, y: event.clientY })
  }

  return (
    <div
      className={styles.desktop}
      onMouseDown={handleBackgroundMouseDown}
      onContextMenu={handleBackgroundContextMenu}
    >
      {nodes.map((node) => (
        <DesktopIcon
          key={node.id}
          node={node}
          position={pixelPositions[node.id]}
          selected={selectedId === node.id}
          onSelect={setSelectedId}
          onOpen={openNode}
          onDrop={dropIconAt}
          onContextMenu={(event, iconNode) =>
            onIconContextMenu?.({ x: event.clientX, y: event.clientY }, iconNode)
          }
        />
      ))}
    </div>
  )
}
