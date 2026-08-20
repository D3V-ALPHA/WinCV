import { openNode } from '../../core/fileActions/index.js'
import { Icon } from '../../assets/icons/Icon.jsx'
import { useLongPress } from '../useLongPress.js'
import styles from './MobileHome.module.css'

function HomeIcon({ node, onIconContextMenu }) {
  const longPress = useLongPress((touch) => onIconContextMenu({ x: touch.clientX, y: touch.clientY }, node))

  return (
    <button type="button" className={styles.icon} onClick={() => openNode(node)} {...longPress}>
      <Icon name={node.icon} size={32} />
      <span className={styles.iconLabel}>{node.name}</span>
    </button>
  )
}

/**
 * Mobile home screen (design.md §4): the desktop's free-drag icon grid
 * reflows into a simple static grid — no positioning to persist, nothing
 * to drag. Shown whenever there's no focused, un-minimized window (see
 * MobileShell) — i.e. it doubles as both "desktop" and (since tapping an
 * icon is the only way to launch an app on mobile) the app launcher a
 * desktop Start menu would otherwise provide.
 */
export function MobileHome({ nodes, onIconContextMenu, onShutDown }) {
  return (
    <div className={styles.home}>
      <div className={styles.header}>
        <span className={styles.title}>WinCV</span>
        <button type="button" className={styles.powerButton} onClick={onShutDown} aria-label="Shut down">
          &#x23FB;
        </button>
      </div>
      <div className={styles.grid}>
        {nodes.map((node) => (
          <HomeIcon key={node.id} node={node} onIconContextMenu={onIconContextMenu} />
        ))}
      </div>
    </div>
  )
}
