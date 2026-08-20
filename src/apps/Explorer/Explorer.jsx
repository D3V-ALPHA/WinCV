import { useState } from 'react'
import {
  getNode,
  getChildren,
  getPath,
  resolveShortcut,
  COMPUTER_ROOT_ID,
} from '../../core/vfs/index.js'
import { openNode } from '../../core/fileActions/index.js'
import { registerAppComponent } from '../../core/appRegistry/index.js'
import { Icon } from '../../assets/icons/Icon.jsx'
import styles from './Explorer.module.css'

/**
 * Readable "Type" column label. No fabricated file sizes/dates here — the
 * VFS doesn't carry that data (design.md §2 keeps that stretch, reserved
 * for the CV's fake Properties dialog specifically).
 */
function typeLabel(node) {
  if (node.type === 'drive') return 'Local Disk'
  if (node.type === 'folder') return 'File Folder'
  if (node.type === 'file') {
    const ext = node.name.split('.').pop()?.toLowerCase()
    return ext === 'pdf' ? 'PDF Document' : 'File'
  }
  return 'Shortcut'
}

/**
 * Browses the VFS (SRS FR-17). Double-clicking a folder/drive navigates
 * the current window in place — real Explorer doesn't spawn a nested
 * window per folder. Double-clicking a file runs its default action via
 * fileActions (e.g. opens the PDF viewer), same convention Desktop uses.
 */
export function Explorer({ payload }) {
  const [folderId, setFolderId] = useState(payload?.folderId ?? COMPUTER_ROOT_ID)
  const [selectedId, setSelectedId] = useState(null)

  const currentNode = getNode(folderId) ?? getNode(COMPUTER_ROOT_ID)
  const children = getChildren(currentNode.id)
  const breadcrumbs = getPath(currentNode.id)

  function navigateTo(id) {
    setFolderId(id)
    setSelectedId(null)
  }

  function openEntry(node) {
    const resolved = resolveShortcut(node) ?? node
    if (resolved.type === 'folder' || resolved.type === 'drive') {
      navigateTo(resolved.id)
    } else {
      openNode(resolved)
    }
  }

  return (
    <div className={styles.explorer}>
      <div className={styles.breadcrumbs}>
        {breadcrumbs.map((crumb, index) => (
          <span key={crumb.id} className={styles.crumbGroup}>
            {index > 0 && <span className={styles.separator}>&rsaquo;</span>}
            <button
              type="button"
              className={styles.crumb}
              disabled={index === breadcrumbs.length - 1}
              onClick={() => navigateTo(crumb.id)}
            >
              {crumb.name}
            </button>
          </span>
        ))}
      </div>

      <div className={styles.list} onClick={() => setSelectedId(null)}>
        <div className={styles.headerRow}>
          <span className={styles.nameHeader}>Name</span>
          <span className={styles.typeHeader}>Type</span>
        </div>
        {children.length === 0 ? (
          <p className={styles.empty}>This folder is empty.</p>
        ) : (
          children.map((child) => (
            <div
              key={child.id}
              className={`${styles.row} ${selectedId === child.id ? styles.rowSelected : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                setSelectedId(child.id)
              }}
              onDoubleClick={() => openEntry(child)}
            >
              <span className={styles.nameCell}>
                <Icon name={child.icon} size={18} />
                {child.name}
              </span>
              <span className={styles.typeCell}>{typeLabel(child)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

registerAppComponent('explorer', Explorer)
