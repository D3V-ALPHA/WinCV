import { useEffect } from 'react'
import { useBootProgress } from './useBootProgress.js'
import styles from './Boot.module.css'

/**
 * Boot animation, shown immediately on load (SRS FR-1). Doubles as the
 * asset-loading screen — see useBootProgress for what "progress" tracks.
 * Skippable by click, tap, or any key press.
 */
export function Boot({ onDone }) {
  const progress = useBootProgress(onDone)

  useEffect(() => {
    function handleKeyDown() {
      onDone()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onDone])

  return (
    <div className={styles.boot} onClick={onDone} role="presentation">
      <div className={styles.ring}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
      <p className={styles.wordmark}>WinCV</p>
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>
      <p className={styles.hint}>Click or press any key to skip</p>
    </div>
  )
}
