import { getAllApps } from '../../core/appRegistry/index.js'
import { useWindowStore } from '../../core/windowManager/index.js'
import { Icon } from '../../assets/icons/Icon.jsx'
import styles from './StartMenu.module.css'

const apps = getAllApps()

/** Pinned app list + Shut Down (SRS FR-13). */
export function StartMenu({ onClose, onShutDown }) {
  const openWindow = useWindowStore((state) => state.openWindow)

  function handleLaunch(appId) {
    openWindow(appId)
    onClose()
  }

  return (
    <div className={styles.menu} onMouseDown={(event) => event.stopPropagation()}>
      <div className={styles.header}>All Programs</div>
      <ul className={styles.appList}>
        {apps.map((app) => (
          <li key={app.id}>
            <button type="button" className={styles.appItem} onClick={() => handleLaunch(app.id)}>
              <Icon name={app.icon} size={24} />
              <span>{app.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.footer}>
        <button type="button" className={styles.shutDown} onClick={onShutDown}>
          Shut Down
        </button>
      </div>
    </div>
  )
}
