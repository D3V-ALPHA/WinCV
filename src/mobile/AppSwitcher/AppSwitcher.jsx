import { getApp } from '../../core/appRegistry/index.js'
import { useWindowStore } from '../../core/windowManager/index.js'
import { Icon } from '../../assets/icons/Icon.jsx'
import styles from './AppSwitcher.module.css'

/**
 * Bottom bar replacing the desktop Taskbar on mobile (SRS FR-27): one
 * entry per open window (matching the desktop Taskbar's per-window, not
 * per-app, granularity), tap to bring it to front. Hidden entirely when
 * nothing is open — nothing to switch between.
 *
 * Each entry also has its own close (×) button — without it, a minimized
 * app could only be closed by first reopening it via MobileAppView's own
 * close button, so windows piled up here with no way to dismiss them
 * directly (reported after real-device testing).
 */
export function AppSwitcher({ windows, focusedWindowId }) {
  const restoreWindow = useWindowStore((state) => state.restoreWindow)
  const closeWindow = useWindowStore((state) => state.closeWindow)

  if (windows.length === 0) return null

  return (
    <div className={styles.switcher}>
      {windows.map((win) => {
        const app = getApp(win.appId)
        return (
          <div key={win.id} className={`${styles.item} ${win.id === focusedWindowId ? styles.active : ''}`}>
            <button type="button" className={styles.itemTap} onClick={() => restoreWindow(win.id)}>
              <Icon name={app?.icon} size={22} />
              <span className={styles.label}>{win.title}</span>
            </button>
            <button
              type="button"
              className={styles.itemClose}
              onClick={(event) => {
                event.stopPropagation()
                closeWindow(win.id)
              }}
              aria-label={`Close ${win.title}`}
            >
              &#x2715;
            </button>
          </div>
        )
      })}
    </div>
  )
}
