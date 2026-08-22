/**
 * Custom-drawn icon set. Silhouettes recreated from scratch — not traced or
 * extracted from real Windows/Microsoft assets (rules.md §5).
 *
 * Each icon is a simple flat SVG glyph keyed by the logical icon names used
 * in core/vfs and core/appRegistry.
 */

const GLYPHS = {
  computer: (
    <>
      <rect x="6" y="8" width="36" height="24" rx="2" fill="#7fb3e0" stroke="#3a6ea5" strokeWidth="2" />
      <rect x="10" y="12" width="28" height="16" fill="#e8f3fb" />
      <rect x="18" y="34" width="12" height="4" fill="#9aa5ad" />
      <rect x="14" y="38" width="20" height="3" rx="1.5" fill="#7d8790" />
    </>
  ),
  drive: (
    <>
      <rect x="6" y="14" width="36" height="20" rx="3" fill="#c7ced4" stroke="#8a9198" strokeWidth="2" />
      <rect x="6" y="14" width="36" height="8" rx="3" fill="#4a90d9" />
      <circle cx="34" cy="27" r="3" fill="#8a9198" />
    </>
  ),
  folder: (
    <>
      <path d="M6 14 L18 14 L22 18 L42 18 L42 36 L6 36 Z" fill="#f6c453" stroke="#c4922a" strokeWidth="1.5" />
      <path d="M6 14 L18 14 L22 18 L6 18 Z" fill="#ffd97a" />
    </>
  ),
  pdf: (
    <>
      <path d="M12 4 H30 L36 10 V44 H12 Z" fill="#f5f5f5" stroke="#b5322a" strokeWidth="1.5" />
      <path d="M30 4 V10 H36 Z" fill="#d9d9d9" />
      <rect x="12" y="26" width="24" height="12" fill="#d9433a" />
      <text x="24" y="35" fontSize="8" fill="#fff" textAnchor="middle" fontFamily="sans-serif">PDF</text>
    </>
  ),
  calculator: (
    <>
      <rect x="10" y="4" width="28" height="40" rx="3" fill="#5a6472" stroke="#333a42" strokeWidth="1.5" />
      <rect x="14" y="9" width="20" height="8" rx="1" fill="#c9e8c4" />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={14 + col * 7}
            y={22 + row * 5.5}
            width="5"
            height="4"
            rx="0.8"
            fill="#dfe3e7"
          />
        )),
      )}
    </>
  ),
  snake: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="4" fill="#274b2b" />
      {[
        [8, 20], [14, 20], [20, 20], [20, 14], [20, 8],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="5.5" height="5.5" fill="#6fce5a" />
      ))}
      <rect x="30" y="30" width="5.5" height="5.5" fill="#d9433a" />
    </>
  ),
  tetris: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="4" fill="#20232a" />
      <rect x="10" y="12" width="7" height="7" fill="#4dc3ff" />
      <rect x="17" y="12" width="7" height="7" fill="#4dc3ff" />
      <rect x="10" y="19" width="7" height="7" fill="#4dc3ff" />
      <rect x="24" y="26" width="7" height="7" fill="#f5d547" />
      <rect x="31" y="26" width="7" height="7" fill="#f5d547" />
      <rect x="24" y="33" width="7" height="7" fill="#f5d547" />
      <rect x="31" y="33" width="7" height="7" fill="#f5d547" />
    </>
  ),
  'recycle-bin-empty': (
    <>
      <path d="M14 16 H34 L32 40 H16 Z" fill="#dfe3e7" stroke="#8a9198" strokeWidth="1.5" />
      <rect x="11" y="11" width="26" height="5" rx="1" fill="#9aa5ad" />
      <rect x="19" y="6" width="10" height="5" rx="1" fill="#9aa5ad" />
      <path d="M19 20 L21 36 M24 20 L24 36 M29 20 L27 36" stroke="#8a9198" strokeWidth="1.5" />
    </>
  ),
  /* Same bin shape as 'recycle-bin-empty', with crumpled "rejected
     applications" paper poking out the top (Phase 14, SRS §10 stretch). */
  'recycle-bin-full': (
    <>
      <path d="M14 16 H34 L32 40 H16 Z" fill="#dfe3e7" stroke="#8a9198" strokeWidth="1.5" />
      <rect x="11" y="11" width="26" height="5" rx="1" fill="#9aa5ad" />
      <rect x="19" y="6" width="10" height="5" rx="1" fill="#9aa5ad" />
      <path d="M19 22 L21 36 M24 22 L24 36 M29 22 L27 36" stroke="#8a9198" strokeWidth="1.5" />
      <path d="M15 10 L21 4 L25 9 L20 13 Z" fill="#fdfaf1" stroke="#c9c2a8" strokeWidth="1" />
      <path d="M22 9 L29 3 L34 8 L27 14 Z" fill="#f6f1e2" stroke="#c9c2a8" strokeWidth="1" />
    </>
  ),
  'start-orb': (
    <>
      <circle cx="24" cy="24" r="19" fill="#3f8f2f" stroke="#2c6a20" strokeWidth="2" />
      <path
        d="M24 8 A16 16 0 0 1 24 40"
        fill="none"
        stroke="#8fe07a"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
}

/** Renders a 48x48 custom-drawn glyph for a logical icon key. Falls back to a plain square. */
export function Icon({ name, size = 32, className }) {
  const glyph = GLYPHS[name]
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {glyph ?? <rect x="8" y="8" width="32" height="32" rx="4" fill="#aab2ba" />}
    </svg>
  )
}
