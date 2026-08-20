/**
 * Pure Tetris game logic (SRS FR-24, design.md §6), built against the
 * Tetris Guideline (tetris.wiki/Tetris_Guideline, read as a PDF snapshot
 * this session since the live page 403s/402s for fetching) — kept
 * independent of React so every rule is deterministically unit testable
 * rather than verified against a real-time interval loop in a browser
 * (see snakeLogic.js's header for why that approach doesn't work here).
 *
 * Deliberately NOT implemented, to keep scope reasonable for a portfolio
 * game (SRS.md FR-24 only asks for line-clear scoring, increasing speed,
 * and a next-piece preview):
 *   - T-spin detection/scoring
 *   - Back-to-back and combo bonuses
 *   - 20G / Master-mode lock-delay variants
 */

export const BOARD_WIDTH = 10
export const VISIBLE_HEIGHT = 20
export const BUFFER_HEIGHT = 4
export const BOARD_HEIGHT = VISIBLE_HEIGHT + BUFFER_HEIGHT

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']

/** Guideline piece colors (tetris.wiki/Tetris_Guideline "Piece colors"). */
export const PIECE_COLORS = {
  I: '#4dd9f0', // light blue
  J: '#3b5fd9', // dark blue
  L: '#f0a03b', // orange
  O: '#f0d33b', // yellow
  S: '#4dc95a', // green
  Z: '#e04b4b', // red
  T: '#c03bd9', // magenta
}

/**
 * SRS shapes per rotation state (0=spawn, 1=R, 2=180, 3=L), as {col,row}
 * cell offsets within each piece's bounding box. All pieces spawn flat
 * side down, matching the guideline's spawn-orientation rule.
 */
const SHAPES = {
  I: {
    box: 4,
    0: [{ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }],
    1: [{ col: 2, row: 0 }, { col: 2, row: 1 }, { col: 2, row: 2 }, { col: 2, row: 3 }],
    2: [{ col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 }],
    3: [{ col: 1, row: 0 }, { col: 1, row: 1 }, { col: 1, row: 2 }, { col: 1, row: 3 }],
  },
  O: {
    box: 2,
    0: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }],
    1: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }],
    2: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }],
    3: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }],
  },
  T: {
    box: 3,
    0: [{ col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }],
    1: [{ col: 1, row: 0 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 1, row: 2 }],
    2: [{ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 1, row: 2 }],
    3: [{ col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 1, row: 2 }],
  },
  S: {
    box: 3,
    0: [{ col: 1, row: 0 }, { col: 2, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }],
    1: [{ col: 1, row: 0 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 2, row: 2 }],
    2: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 0, row: 2 }, { col: 1, row: 2 }],
    3: [{ col: 0, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 1, row: 2 }],
  },
  Z: {
    box: 3,
    0: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 1, row: 1 }, { col: 2, row: 1 }],
    1: [{ col: 2, row: 0 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 1, row: 2 }],
    2: [{ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 1, row: 2 }, { col: 2, row: 2 }],
    3: [{ col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 0, row: 2 }],
  },
  J: {
    box: 3,
    0: [{ col: 0, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }],
    1: [{ col: 1, row: 0 }, { col: 2, row: 0 }, { col: 1, row: 1 }, { col: 1, row: 2 }],
    2: [{ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 2, row: 2 }],
    3: [{ col: 1, row: 0 }, { col: 1, row: 1 }, { col: 0, row: 2 }, { col: 1, row: 2 }],
  },
  L: {
    box: 3,
    0: [{ col: 2, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }],
    1: [{ col: 1, row: 0 }, { col: 1, row: 1 }, { col: 1, row: 2 }, { col: 2, row: 2 }],
    2: [{ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 0, row: 2 }],
    3: [{ col: 0, row: 0 }, { col: 1, row: 0 }, { col: 1, row: 1 }, { col: 1, row: 2 }],
  },
}

/**
 * SRS wall kick offsets, stored exactly as the canonical spec publishes
 * them: {x, y} where +y means UP. Applied as (col+x, row-y) — see
 * applyKick() — so the sign flip for our row-increases-downward grid
 * happens in exactly one place instead of being hand-transcribed into
 * every table entry.
 */
const JLSTZ_KICKS = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
}

const I_KICKS = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
}

const O_KICKS = {
  '0>1': [[0, 0]],
  '1>0': [[0, 0]],
  '1>2': [[0, 0]],
  '2>1': [[0, 0]],
  '2>3': [[0, 0]],
  '3>2': [[0, 0]],
  '3>0': [[0, 0]],
  '0>3': [[0, 0]],
}

function kickTableFor(type) {
  if (type === 'I') return I_KICKS
  if (type === 'O') return O_KICKS
  return JLSTZ_KICKS
}

/** Cell offsets for a piece at a given rotation state, within its bounding box. */
export function getCells(type, rotation) {
  return SHAPES[type][((rotation % 4) + 4) % 4]
}

export function createEmptyBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null))
}

/** True if this piece placement is out of bounds or overlaps a locked cell. */
export function collides(board, type, rotation, col, row) {
  return getCells(type, rotation).some((cell) => {
    const c = col + cell.col
    const r = row + cell.row
    if (c < 0 || c >= BOARD_WIDTH || r < 0 || r >= BOARD_HEIGHT) return true
    return board[r][c] != null
  })
}

/** Spawn position per the guideline: centered, rounded left, at the bottom of the hidden buffer. */
export function spawnPosition(type) {
  const box = SHAPES[type].box
  return {
    col: Math.floor((BOARD_WIDTH - box) / 2),
    row: BUFFER_HEIGHT - box,
  }
}

/** Fisher–Yates shuffle of one of each piece type — the "7-bag" randomizer. */
export function createBag(random = Math.random) {
  const bag = [...PIECE_TYPES]
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return bag
}

/** Tops up `queue` with fresh bags until it has at least `minLength` items. */
export function refillQueue(queue, minLength, random = Math.random) {
  const next = [...queue]
  while (next.length < minLength) {
    next.push(...createBag(random))
  }
  return next
}

/**
 * Attempts an SRS rotation. Tries each kick offset in order (first success
 * wins); returns the new {rotation, col, row}, or null if every kick and
 * the base rotation are blocked.
 */
export function tryRotate(board, piece, direction) {
  const fromState = ((piece.rotation % 4) + 4) % 4
  const toState = ((fromState + direction) % 4 + 4) % 4
  const table = kickTableFor(piece.type)
  const kicks = table[`${fromState}>${toState}`]

  for (const [x, y] of kicks) {
    const col = piece.col + x
    const row = piece.row - y // canonical +y is up; our grid's row increases downward
    if (!collides(board, piece.type, toState, col, row)) {
      return { ...piece, rotation: toState, col, row }
    }
  }
  return null
}

/** Attempts a shift; returns the new piece, or null if blocked. */
export function tryMove(board, piece, dCol, dRow) {
  const col = piece.col + dCol
  const row = piece.row + dRow
  if (collides(board, piece.type, piece.rotation, col, row)) return null
  return { ...piece, col, row }
}

/** How many rows a hard drop would fall — used for both hard drop and the ghost piece. */
export function dropDistance(board, piece) {
  let distance = 0
  while (!collides(board, piece.type, piece.rotation, piece.col, piece.row + distance + 1)) {
    distance += 1
  }
  return distance
}

/** Merges a piece's cells into the board, returning a new board. */
export function lockPiece(board, piece) {
  const next = board.map((row) => [...row])
  for (const cell of getCells(piece.type, piece.rotation)) {
    const r = piece.row + cell.row
    const c = piece.col + cell.col
    if (r >= 0 && r < BOARD_HEIGHT && c >= 0 && c < BOARD_WIDTH) {
      next[r][c] = piece.type
    }
  }
  return next
}

/** Removes any fully-filled rows, dropping the rest down. Returns the new board + count cleared. */
export function clearLines(board) {
  const remaining = board.filter((row) => row.some((cell) => cell == null))
  const cleared = BOARD_HEIGHT - remaining.length
  const emptyRows = Array.from({ length: cleared }, () => Array(BOARD_WIDTH).fill(null))
  return { board: [...emptyRows, ...remaining], cleared }
}

/** True once a locked piece ends up entirely within the hidden buffer (lock out). */
export function isLockOut(piece) {
  return getCells(piece.type, piece.rotation).every((cell) => piece.row + cell.row < BUFFER_HEIGHT)
}

/** Guideline scoring table: Single/Double/Triple/Tetris × level. No T-spin/B2B/combo (see file header). */
export function scoreForClear(linesCleared, level) {
  const base = { 0: 0, 1: 100, 2: 300, 3: 500, 4: 800 }[linesCleared] ?? 0
  return base * level
}

export const SOFT_DROP_POINTS_PER_CELL = 1
export const HARD_DROP_POINTS_PER_CELL = 2

/** Lines needed per level, and the resulting level for a given line count. */
export const LINES_PER_LEVEL = 10
export function levelForLines(totalLines) {
  return Math.floor(totalLines / LINES_PER_LEVEL) + 1
}

/**
 * Guideline Marathon gravity curve (Tetris Worlds speed curve):
 * time(level) = (0.8 - (level-1)*0.007) ^ (level-1) seconds per row.
 */
export function gravityMs(level) {
  const base = 0.8 - (level - 1) * 0.007
  if (base <= 0) return 50 // formula breaks down at very high levels; floor it
  return Math.max(50, Math.pow(base, level - 1) * 1000)
}

export const LOCK_DELAY_MS = 500
export const LOCK_DELAY_MAX_RESETS = 15
