import { getApp } from '../../core/appRegistry/index.js'
import { useWindowStore } from '../../core/windowManager/index.js'
import styles from './MobileAppView.module.css'

/**
 * Full-screen single-app view (SRS FR-11, design.md §4): no floating/
 * resizable chrome on mobile — just the app's content, a persistent back
 * affordance, and a close button. "Back" minimizes the window (not closes
 * it), so AppSwitcher can bring the user right back to where they left
 * off, matching how minimize already behaves on desktop — but that alone
 * left no way to actually close an app on mobile (reported after
 * real-device testing: windows just piled up in the AppSwitcher forever),
 * so Close is a separate, explicit action next to Back.
 */
export function MobileAppView({ win }) {
  const app = getApp(win.appId)
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow)
  const closeWindow = useWindowStore((state) => state.closeWindow)
  const AppComponent = app?.component ?? null

  return (
    <div className={styles.appView}>
      <div className={styles.header}>
        <button type="button" className={styles.backButton} onClick={() => minimizeWindow(win.id)}>
          &#x2039; Back
        </button>
        <span className={styles.title}>{win.title}</span>
        <button type="button" className={styles.closeButton} onClick={() => closeWindow(win.id)} aria-label="Close">
          &#x2715;
        </button>
      </div>
      <div className={styles.content}>
        {AppComponent ? (
          <AppComponent payload={win.payload} windowId={win.id} focused isMobile />
        ) : (
          <div className={styles.placeholder}>
            <p>{app?.title ?? win.title} isn&apos;t built yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
