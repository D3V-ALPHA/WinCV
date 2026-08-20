import { useEffect, useState } from 'react'
import { MOBILE_BREAKPOINT } from './constants.js'

/** True below MOBILE_BREAKPOINT, reactively — drives the desktop/mobile shell switch in App.jsx. */
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT,
  )

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    function handleChange(event) {
      setIsMobile(event.matches)
    }
    setIsMobile(mql.matches)
    mql.addEventListener('change', handleChange)
    return () => mql.removeEventListener('change', handleChange)
  }, [])

  return isMobile
}
