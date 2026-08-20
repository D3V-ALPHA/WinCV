import { useRef } from 'react'
import { getApp } from '../../core/appRegistry/index.js'
import { useWindowStore } from '../../core/windowManager/index.js'
import { clampPosition, maximizedRect } from './clamp.js'
import styles from './Window.module.css'

const RESIZE_HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

/**
 * Generic window chrome (design.md §3): drag, resize, focus, minimize,
 * maximize/restore, close. Renders the app's registered component inside,
 * or a placeholder if that app hasn't been built yet (earlier phases).
 */
export function Window({ win, focused }) {
  const app = getApp(win.appId)
  const frameRef = useRef(null)

  const focusWindow = useWindowStore((state) => state.focusWindow)
  const closeWindow = useWindowStore((state) => state.closeWindow)
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow)
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize)
  const updatePosition = useWindowStore((state) => state.updatePosition)
  const updateSize = useWindowStore((state) => state.updateSize)

  const resizable = app?.resizable !== false
  const minSize = app?.minSize ?? { width: 200, height: 150 }

  const rect = win.maximized
    ? maximizedRect()
    : { x: win.x, y: win.y, width: win.width, height: win.height }

  function handleTitleBarMouseDown(event) {
    if (event.button !== 0) return
    if (!focused) focusWindow(win.id)
    if (win.maximized) return

    const startX = event.clientX
    const startY = event.clientY
    const origin = { x: win.x, y: win.y }

    function handleMouseMove(moveEvent) {
      const dx = moveEvent.clientX - startX
      const dy = moveEvent.clientY - startY
      const clamped = clampPosition(origin.x + dx, origin.y + dy, win.width)
      updatePosition(win.id, clamped)
    }
    function handleMouseUp() {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }

  function handleResizeMouseDown(handle, event) {
    event.preventDefault()
    event.stopPropagation()
    if (!focused) focusWindow(win.id)

    const startX = event.clientX
    const startY = event.clientY
    const origin = { x: win.x, y: win.y, width: win.width, height: win.height }

    function handleMouseMove(moveEvent) {
      const dx = moveEvent.clientX - startX
      const dy = moveEvent.clientY - startY
      let { x, y, width, height } = origin

      if (handle.includes('e')) width = origin.width + dx
      if (handle.includes('s')) height = origin.height + dy
      if (handle.includes('w')) {
        width = origin.width - dx
        x = origin.x + dx
      }
      if (handle.includes('n')) {
        height = origin.height - dy
        y = origin.y + dy
      }

      // If a clamp to minSize kicked in on the leading edge, hold that edge
      // still instead of letting the window drift while shrinking past it.
      if (width < minSize.width && handle.includes('w')) {
        x = origin.x + origin.width - minSize.width
      }
      if (height < minSize.height && handle.includes('n')) {
        y = origin.y + origin.height - minSize.height
      }

      updateSize(win.id, { width, height })
      updatePosition(win.id, { x, y })
    }
    function handleMouseUp() {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }

  const AppComponent = app?.component ?? null

  return (
    <div
      ref={frameRef}
      className={`${styles.window} ${focused ? styles.focused : styles.unfocused} ${
        win.minimized ? styles.hidden : ''
      }`}
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height, zIndex: win.zIndex }}
      onMouseDown={() => !focused && focusWindow(win.id)}
    >
      <div className={styles.titlebar} onMouseDown={handleTitleBarMouseDown} onDoubleClick={() => resizable && toggleMaximize(win.id)}>
        <span className={styles.title}>{win.title}</span>
        <div className={styles.controls}>
          <button type="button" className={styles.controlButton} onClick={() => minimizeWindow(win.id)} aria-label="Minimize">
            &#x2013;
          </button>
          {resizable && (
            <button type="button" className={styles.controlButton} onClick={() => toggleMaximize(win.id)} aria-label="Maximize">
              {win.maximized ? '❐' : '□'}
            </button>
          )}
          <button type="button" className={`${styles.controlButton} ${styles.closeButton}`} onClick={() => closeWindow(win.id)} aria-label="Close">
            &#x2715;
          </button>
        </div>
      </div>

      <div className={styles.content}>
        {AppComponent ? (
          <AppComponent payload={win.payload} windowId={win.id} focused={focused} />
        ) : (
          <div className={styles.placeholder}>
            <p>{app?.title ?? win.title} isn&apos;t built yet.</p>
            <p className={styles.placeholderSub}>This app arrives in a later phase.</p>
          </div>
        )}
      </div>

      {resizable && !win.maximized && (
        <>
          {RESIZE_HANDLES.map((handle) => (
            <div
              key={handle}
              className={`${styles.resizeHandle} ${styles[`resize-${handle}`]}`}
              onMouseDown={(event) => handleResizeMouseDown(handle, event)}
            />
          ))}
        </>
      )}
    </div>
  )
}
