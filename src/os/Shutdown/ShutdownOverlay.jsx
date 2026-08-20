import { useEffect, useState } from 'react'
import styles from './ShutdownOverlay.module.css'

const GOODBYE_DELAY_MS = 1400

/**
 * Themed "Shut Down" flow (SRS FR-14): a brief shutting-down beat, then a
 * goodbye screen with links out to LinkedIn/GitHub as a closing easter egg.
 *
 * TODO(owner): the LinkedIn/GitHub URLs below are placeholders (`#`) — no
 * real profile URLs have been provided yet. Replace before this ships;
 * Phase 11 (Discoverability) needs the same URLs for JSON-LD `sameAs`.
 */
export function ShutdownOverlay({ onBack }) {
  const [stage, setStage] = useState('shutting-down')

  useEffect(() => {
    const id = setTimeout(() => setStage('goodbye'), GOODBYE_DELAY_MS)
    return () => clearTimeout(id)
  }, [])

  return (
    <div className={styles.overlay}>
      {stage === 'shutting-down' ? (
        <p className={styles.message}>Shutting down WinCV…</p>
      ) : (
        <div className={styles.goodbye}>
          <p className={styles.message}>Thanks for stopping by.</p>
          <p className={styles.subtext}>Let&apos;s stay in touch:</p>
          <div className={styles.links}>
            <a href="#" className={styles.link}>LinkedIn</a>
            <a href="#" className={styles.link}>GitHub</a>
          </div>
          <button type="button" className={styles.backButton} onClick={onBack}>
            Back to desktop
          </button>
        </div>
      )}
    </div>
  )
}
