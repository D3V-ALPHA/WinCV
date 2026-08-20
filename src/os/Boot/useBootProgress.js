/**
 * Boot progress tracking (SRS FR-1/FR-2, design.md §5).
 *
 * Progress is driven by real signals, not a simulated timer — this app has
 * no separate heavy assets to preload yet (icons are inline SVG, the
 * wallpaper is CSS, no self-hosted webfont file exists yet either), so the
 * only genuinely async things to wait on are:
 *   - the window 'load' event (all sub-resources fetched)
 *   - document.fonts.ready (font matching settled)
 * A third "task" is a fixed minimum-duration timer — not fake loading, just
 * the deliberate floor design.md §5 asks for so the animation never feels
 * too fast to register. A maximum-duration failsafe guarantees the boot
 * screen can never get stuck even if a signal never resolves.
 */

import { useEffect, useRef, useState } from 'react'

const MIN_DURATION_MS = 1200
const MAX_DURATION_MS = 4000
const COMPLETE_HOLD_MS = 150

/** Calls `onDone` once, either when every real signal has resolved or when the failsafe fires. Returns the current 0-100 progress. */
export function useBootProgress(onDone) {
  const [progress, setProgress] = useState(0)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    let cancelled = false
    let doneCalled = false
    const tasks = {
      windowLoaded: document.readyState === 'complete',
      fontsReady: false,
      minDurationElapsed: false,
    }
    const timers = []

    function callDone() {
      if (doneCalled) return
      doneCalled = true
      onDoneRef.current()
    }

    function recompute() {
      if (cancelled) return
      const values = Object.values(tasks)
      const pct = Math.round((values.filter(Boolean).length / values.length) * 100)
      setProgress(pct)
      if (pct === 100) {
        timers.push(setTimeout(callDone, COMPLETE_HOLD_MS))
      }
    }

    if (typeof document.fonts?.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        tasks.fontsReady = true
        recompute()
      })
    } else {
      tasks.fontsReady = true
    }

    function handleWindowLoad() {
      tasks.windowLoaded = true
      recompute()
    }
    if (!tasks.windowLoaded) {
      window.addEventListener('load', handleWindowLoad)
    }

    timers.push(
      setTimeout(() => {
        tasks.minDurationElapsed = true
        recompute()
      }, MIN_DURATION_MS),
    )
    timers.push(setTimeout(callDone, MAX_DURATION_MS))

    recompute()

    return () => {
      cancelled = true
      window.removeEventListener('load', handleWindowLoad)
      timers.forEach(clearTimeout)
    }
  }, [])

  return progress
}
