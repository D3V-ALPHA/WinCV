import { useState } from 'react'
import { useWindowStore } from './core/windowManager/index.js'
import { useIsMobile } from './mobile/useIsMobile.js'
import { MobileShell } from './mobile/MobileShell.jsx'
import { DesktopShell } from './os/DesktopShell.jsx'
import { ShutdownOverlay } from './os/Shutdown/ShutdownOverlay.jsx'
import { Boot } from './os/Boot/Boot.jsx'
import styles from './App.module.css'

function App() {
  const isMobile = useIsMobile()
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)

  const [shuttingDown, setShuttingDown] = useState(false)
  const [booted, setBooted] = useState(false)

  const shellProps = {
    windows,
    focusedId,
    onShutDown: () => setShuttingDown(true),
  }

  return (
    <div className={styles.shell}>
      {isMobile ? <MobileShell {...shellProps} /> : <DesktopShell {...shellProps} />}

      {shuttingDown && <ShutdownOverlay onBack={() => setShuttingDown(false)} />}

      {!booted && <Boot onDone={() => setBooted(true)} />}
    </div>
  )
}

export default App
