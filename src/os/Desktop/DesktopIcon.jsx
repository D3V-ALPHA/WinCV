import { useRef, useState } from 'react'
import { Icon } from '../../assets/icons/Icon.jsx'
import { CELL_SIZE } from './useIconGrid.js'
import styles from './Desktop.module.css'

const DRAG_THRESHOLD = 3

/** A single desktop icon: draggable (snaps to grid on drop), double-click opens it. */
export function DesktopIcon({ node, position, selected, onSelect, onOpen, onDrop, onContextMenu }) {
  const [dragOffset, setDragOffset] = useState(null)
  const draggingRef = useRef(false)

  function handleMouseDown(event) {
    if (event.button !== 0) return
    onSelect(node.id)

    const startX = event.clientX
    const startY = event.clientY
    const origin = position
    draggingRef.current = false

    function handleMouseMove(moveEvent) {
      const dx = moveEvent.clientX - startX
      const dy = moveEvent.clientY - startY
      if (!draggingRef.current && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) {
        draggingRef.current = true
      }
      if (draggingRef.current) {
        setDragOffset({ x: origin.x + dx, y: origin.y + dy })
      }
    }

    function handleMouseUp(upEvent) {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      if (draggingRef.current) {
        const dx = upEvent.clientX - startX
        const dy = upEvent.clientY - startY
        onDrop(node.id, origin.x + dx, origin.y + dy)
      }
      setDragOffset(null)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }

  function handleContextMenu(event) {
    event.preventDefault()
    event.stopPropagation()
    onSelect(node.id)
    onContextMenu(event, node)
  }

  const pos = dragOffset ?? position

  return (
    <div
      className={`${styles.icon} ${selected ? styles.iconSelected : ''}`}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, width: CELL_SIZE, height: CELL_SIZE }}
      onMouseDown={handleMouseDown}
      onDoubleClick={() => onOpen(node)}
      onContextMenu={handleContextMenu}
    >
      <Icon name={node.icon} size={32} />
      <span className={styles.iconLabel}>{node.name}</span>
    </div>
  )
}
