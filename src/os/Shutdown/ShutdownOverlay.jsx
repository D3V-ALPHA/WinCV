import { useEffect, useState } from 'react'
import styles from './ShutdownOverlay.module.css'

const GOODBYE_DELAY_MS = 1400

const LINKEDIN_URL = 'https://linkedin.com/in/muhammad-ali-ashraf-9096842b3'
const GITHUB_URL = 'https://github.com/D3V-ALPHA'

/**
 * Themed "Shut Down" flow (SRS FR-14): a brief shutting-down beat, then a
 * goodbye screen with links out to LinkedIn/GitHub as a closing easter egg.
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
            <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={styles.link}>LinkedIn</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={styles.link}>GitHub</a>
          </div>
          <button type="button" className={styles.backButton} onClick={onBack}>
            Back to desktop
          </button>
        </div>
      )}
    </div>
  )
}
