/**
 * Thin localStorage wrapper (high_level_architecture.md §3.4).
 *
 * The only sanctioned persistence mechanism in this project (rules.md §4) —
 * no cookies, no server sessions. Never store anything sensitive here; there
 * is nothing sensitive in this app to store.
 *
 * Fails soft: if localStorage is unavailable (private browsing, disabled,
 * quota full), reads return the caller's fallback and writes silently no-op.
 * Nothing persisted here is critical to the app functioning.
 */

const PREFIX = 'wincv:'

function detectStorage() {
  if (typeof window === 'undefined') return false
  try {
    const probeKey = `${PREFIX}__probe__`
    window.localStorage.setItem(probeKey, '1')
    window.localStorage.removeItem(probeKey)
    return true
  } catch {
    return false
  }
}

const storageAvailable = detectStorage()

/** Reads and JSON-parses a value, returning `fallback` if absent or unreadable. */
export function loadJSON(key, fallback) {
  if (!storageAvailable) return fallback
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** JSON-serializes and stores a value. No-ops if storage is unavailable. */
export function saveJSON(key, value) {
  if (!storageAvailable) return
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Quota exceeded or storage disabled mid-session — nothing here is
    // critical, so silently drop the write rather than surface an error.
  }
}

/** Key used for desktop icon grid positions (design.md §2.5). */
export const ICON_POSITIONS_KEY = 'desktop-icon-positions'
