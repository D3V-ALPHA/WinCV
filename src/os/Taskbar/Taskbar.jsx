import { useWindowStore } from '../../core/windowManager/index.js'
import startIcon from '../../assets/icons/starticon.png'
import { Clock } from './Clock.jsx'
import { TASKBAR_HEIGHT } from '../constants.js'
import styles from './Taskbar.module.css'

/**
 * Start button, one button per open window, and a clock (SRS FR-12).
 * Clicking a window's button: focuses it if it's in the background,
 * minimizes it if it's already focused, restores it if minimized — the
 * standard Windows 7 taskbar toggle.
 */
export function Taskbar({ startMenuOpen, onToggleStart }) {
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const focusWindow = useWindowStore((state) => state.focusWindow)
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow)
  const restoreWindow = useWindowStore((state) => state.restoreWindow)

  function handleWindowButtonClick(win) {
    if (win.minimized) {
      restoreWindow(win.id)
    } else if (win.id === focusedId) {
      minimizeWindow(win.id)
    } else {
      focusWindow(win.id)
    }
  }

  return (
    <div className={styles.taskbar} style={{ height: TASKBAR_HEIGHT }}>
      <button
        type="button"
        className={`${styles.startButton} ${startMenuOpen ? styles.pressed : ''}`}
        onClick={onToggleStart}
      >
        <img src={startIcon} alt="" width={22} height={22} className={styles.startIcon} />
        <span>Start</span>
      </button>

      <div className={styles.windowButtons}>
        {windows.map((win) => (
          <button
            key={win.id}
            type="button"
            className={`${styles.windowButton} ${
              win.id === focusedId && !win.minimized ? styles.pressed : ''
            }`}
            onClick={() => handleWindowButtonClick(win)}
            title={win.title}
          >
            {win.title}
          </button>
        ))}
      </div>

      <div className={styles.tray}>
        <Clock />
      </div>
    </div>
  )
}
