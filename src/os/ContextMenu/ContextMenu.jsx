import { useEffect, useRef, useState } from 'react'
import styles from './ContextMenu.module.css'

/**
 * Generic right-click menu (SRS FR-5). `items` is a flat list of
 * `{ label, onSelect, disabled?, stub? }` or `{ separator: true }`.
 * `stub` items render a "soon" tag and do nothing when clicked — used for
 * Personalize/View, which design.md §8 marks as stub/easter-egg territory.
 */
export function ContextMenu({ position, items, onClose }) {
  const menuRef = useRef(null)
  const [clampedPosition, setClampedPosition] = useState(position)

  useEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const maxX = window.innerWidth - rect.width - 4
    const maxY = window.innerHeight - rect.height - 4
    setClampedPosition({
      x: Math.max(4, Math.min(position.x, maxX)),
      y: Math.max(4, Math.min(position.y, maxY)),
    })
  }, [position])

  return (
    <div
      ref={menuRef}
      className={styles.menu}
      style={{ left: clampedPosition.x, top: clampedPosition.y }}
      onMouseDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item, index) =>
        item.separator ? (
          <div key={`sep-${index}`} className={styles.separator} />
        ) : (
          <button
            key={item.label}
            type="button"
            className={styles.item}
            disabled={item.disabled}
            onClick={() => {
              if (!item.stub) item.onSelect?.()
              onClose()
            }}
          >
            <span>{item.label}</span>
            {item.stub && <span className={styles.stubTag}>soon</span>}
          </button>
        ),
      )}
    </div>
  )
}
