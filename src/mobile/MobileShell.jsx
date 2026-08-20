import { useState } from 'react'
import { getDesktopNodes } from '../core/vfs/index.js'
import { openNode } from '../core/fileActions/index.js'
import { MobileHome } from './MobileHome/MobileHome.jsx'
import { MobileAppView } from './MobileAppView/MobileAppView.jsx'
import { AppSwitcher } from './AppSwitcher/AppSwitcher.jsx'
import { ContextMenu } from '../os/ContextMenu/ContextMenu.jsx'
import styles from './MobileShell.module.css'

const desktopNodes = getDesktopNodes()

/**
 * The <768px presentation (high_level_architecture.md §5): the same
 * windowManager state as desktop, just rendered differently — whichever
 * window is focused-and-not-minimized shows full-screen; otherwise the
 * home screen shows. No new "which screen am I on" state needed; it's
 * fully derived from windows/focusedId, which is the point of the
 * architecture's "one state model, two presentations" design.
 */
export function MobileShell({ windows, focusedId, onShutDown }) {
  const [contextMenu, setContextMenu] = useState(null)
  const focusedWindow = windows.find((win) => win.id === focusedId && !win.minimized)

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
    <div className={styles.shell}>
      <div className={styles.screen}>
        {focusedWindow ? (
          <MobileAppView win={focusedWindow} />
        ) : (
          <MobileHome nodes={desktopNodes} onIconContextMenu={openIconMenu} onShutDown={onShutDown} />
        )}

        {contextMenu && (
          <div className={styles.dismissOverlay} onTouchStart={() => setContextMenu(null)} />
        )}
        {contextMenu && (
          <ContextMenu
            position={contextMenu.position}
            items={contextMenu.items}
            onClose={() => setContextMenu(null)}
          />
        )}
      </div>

      {/*
       * A normal flex sibling, not position:fixed — a fixed bar overlaid
       * on top of the app content clipped the bottom of anything an app
       * rendered near its own bottom edge (Snake's d-pad, Tetris's touch
       * buttons), reported after real-device testing. Flexing it into the
       * layout instead means the content area is measured to leave room
       * for it, so nothing can end up hidden underneath.
       */}
      <AppSwitcher windows={windows} focusedWindowId={focusedWindow?.id} />
    </div>
  )
}
