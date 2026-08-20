import { useRef } from 'react'

const LONG_PRESS_MS = 500
const MOVE_CANCEL_PX = 10

/**
 * Long-press-to-context-menu (SRS FR-28: "Long-press on an icon triggers
 * the equivalent of right-click"). Returns touch handlers to spread onto
 * the pressable element; `onLongPress(touch)` fires once the press holds
 * past LONG_PRESS_MS without moving more than MOVE_CANCEL_PX.
 */
export function useLongPress(onLongPress) {
  const timerRef = useRef(null)
  const startRef = useRef({ x: 0, y: 0 })

  function clear() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function handleTouchStart(event) {
    const touch = event.touches[0]
    startRef.current = { x: touch.clientX, y: touch.clientY }
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      onLongPress(touch)
    }, LONG_PRESS_MS)
  }

  function handleTouchMove(event) {
    const touch = event.touches[0]
    const dx = touch.clientX - startRef.current.x
    const dy = touch.clientY - startRef.current.y
    if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) clear()
  }

  return {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: clear,
    onTouchCancel: clear,
  }
}
