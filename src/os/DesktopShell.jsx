import { useState } from 'react'
import { getDesktopNodes } from '../core/vfs/index.js'
import { openNode } from '../core/fileActions/index.js'
import { useIconGrid } from './Desktop/useIconGrid.js'
import { Desktop } from './Desktop/Desktop.jsx'
import { Window } from './Window/Window.jsx'
import { ContextMenu } from './ContextMenu/ContextMenu.jsx'
import { Taskbar } from './Taskbar/Taskbar.jsx'
import { StartMenu } from './StartMenu/StartMenu.jsx'
import styles from './DesktopShell.module.css'

const desktopNodes = getDesktopNodes()

/**
 * The >=768px presentation: floating windows, draggable icon grid, Taskbar
 * + Start menu. Extracted out of App.jsx in Phase 10 so App.jsx can pick
 * between this and mobile/MobileShell without duplicating desktop-only
 * state (icon positions, Start menu open/closed) into the shared root.
 */
export function DesktopShell({ windows, focusedId, onShutDown }) {
  const { pixelPositions, dropIconAt, sortByName } = useIconGrid(desktopNodes)
  const [startMenuOpen, setStartMenuOpen] = useState(false)
  const [contextMenu, setContextMenu] = useState(null) // { position, items } | null

  function closeMenus() {
    setStartMenuOpen(false)
    setContextMenu(null)
  }

  function openBackgroundMenu(position) {
    setContextMenu({
      position,
      items: [
        { label: 'View', stub: true },
        { label: 'Sort by name', onSelect: sortByName },
        { label: 'Refresh' },
        { separator: true },
        { label: 'Personalize', stub: true },
      ],
    })
  }

  function openIconMenu(position, node) {
    setContextMenu({
      position,
      items: [
        { label: 'Open', onSelect: () => openNode(node) },
        { label: 'Properties', stub: true },
      ],
    })
  }

  return (
    <div className={styles.desktopShell}>
      <Desktop
        nodes={desktopNodes}
        pixelPositions={pixelPositions}
        dropIconAt={dropIconAt}
        onBackgroundContextMenu={openBackgroundMenu}
        onIconContextMenu={openIconMenu}
      />

      {windows.map((win) => (
        <Window key={win.id} win={win} focused={win.id === focusedId} />
      ))}

      {(contextMenu || startMenuOpen) && (
        <div
          className={styles.dismissOverlay}
          onMouseDown={closeMenus}
          onContextMenu={(event) => {
            event.preventDefault()
            closeMenus()
          }}
        />
      )}

      {contextMenu && (
        <ContextMenu
          position={contextMenu.position}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}

      {startMenuOpen && (
        <StartMenu
          onClose={() => setStartMenuOpen(false)}
          onShutDown={() => {
            setStartMenuOpen(false)
            onShutDown()
          }}
        />
      )}

      <Taskbar
        startMenuOpen={startMenuOpen}
        onToggleStart={() => setStartMenuOpen((open) => !open)}
      />
    </div>
  )
}
