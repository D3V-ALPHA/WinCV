import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { registerAppComponent } from '../../core/appRegistry/index.js'
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  BUFFER_HEIGHT,
  PIECE_COLORS,
  getCells,
  createEmptyBoard,
  collides,
  spawnPosition,
  refillQueue,
  tryRotate,
  tryMove,
  dropDistance,
  lockPiece,
  clearLines,
  isLockOut,
  scoreForClear,
  levelForLines,
  gravityMs,
  SOFT_DROP_POINTS_PER_CELL,
  HARD_DROP_POINTS_PER_CELL,
  LOCK_DELAY_MS,
  LOCK_DELAY_MAX_RESETS,
} from './tetrisLogic.js'
import styles from './Tetris.module.css'

const PREVIEW_COUNT = 3
const DAS_MS = 167
const ARR_MS = 33
// Guideline-recommended soft drop speed (Tetris Zone convention: 20x gravity).
const SOFT_DROP_DIVISOR = 20

function spawnPiece(type) {
  const pos = spawnPosition(type)
  return { type, rotation: 0, col: pos.col, row: pos.row }
}

function drawPieceCells(ctx, type, rotation, col, row, cellPx, alpha = 1) {
  ctx.globalAlpha = alpha
  ctx.fillStyle = PIECE_COLORS[type]
  for (const cell of getCells(type, rotation)) {
    const r = row + cell.row
    const c = col + cell.col
    if (r < BUFFER_HEIGHT) continue // hidden buffer — don't paint above the visible field
    ctx.fillRect(c * cellPx + 1, (r - BUFFER_HEIGHT) * cellPx + 1, cellPx - 2, cellPx - 2)
  }
  ctx.globalAlpha = 1
}

/**
 * Tetris (SRS FR-24, design.md §6), built to the Tetris Guideline for
 * fidelity per the user's request — see tetrisLogic.js's header for exactly
 * what is and isn't implemented, and CLAUDE.md's Phase 9 log entry for how
 * it was verified. Desktop keyboard only this phase; touch controls are
 * Phase 10.
 *
 * As with Snake, all rules (shapes, SRS kicks, scoring, gravity, line
 * clears) live in the pure tetrisLogic module and are unit tested there.
 * This component is the real-time loop (gravity/lock-delay/DAS timing) and
 * rendering — verified live only for wiring, not tick-by-tick correctness.
 *
 * `isMobile` (Phase 10) adds an on-screen button bar — move left/right,
 * rotate, soft drop, hard drop, matching design.md §4 exactly (it
 * deliberately excludes hold/CCW-rotate from the mobile control set,
 * unlike the keyboard scheme, rather than second-guessing that call).
 * Left/right/soft-drop are press-and-hold (reusing the same DAS/ARR and
 * soft-drop refs the keyboard uses); rotate/hard-drop are single taps.
 */
export function Tetris({ focused, isMobile }) {
  const boardRef = useRef(createEmptyBoard())
  const pieceRef = useRef(null)
  const queueRef = useRef(refillQueue([], PREVIEW_COUNT + 1))
  const holdRef = useRef(null)
  const canHoldRef = useRef(true)
  const gameOverRef = useRef(false)
  const linesRef = useRef(0)

  const groundedRef = useRef(false)
  const lockDeadlineRef = useRef(0)
  const lockResetsRef = useRef(0)
  const gravityAccRef = useRef(0)
  const softDropRef = useRef(false)
  const dasRef = useRef({ direction: 0, pressedAt: 0, arrAcc: 0, moved: false })

  const boardCanvasRef = useRef(null)
  const holdCanvasRef = useRef(null)
  const nextCanvasRef = useRef(null)
  const containerRef = useRef(null)
  const [cellPx, setCellPx] = useState(20)

  const [score, setScore] = useState(0)
  const [lines, setLines] = useState(0)
  const [level, setLevel] = useState(1)
  const [gameOver, setGameOver] = useState(false)

  if (!pieceRef.current) {
    pieceRef.current = spawnPiece(queueRef.current.shift())
    queueRef.current = refillQueue(queueRef.current, PREVIEW_COUNT, Math.random)
  }

  const drawBoard = useCallback(() => {
    const canvas = boardCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0d0d18'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const board = boardRef.current
    for (let r = BUFFER_HEIGHT; r < BOARD_HEIGHT; r++) {
      for (let c = 0; c < BOARD_WIDTH; c++) {
        const cell = board[r][c]
        if (!cell) continue
        ctx.fillStyle = PIECE_COLORS[cell]
        ctx.fillRect(c * cellPx + 1, (r - BUFFER_HEIGHT) * cellPx + 1, cellPx - 2, cellPx - 2)
      }
    }

    const piece = pieceRef.current
    if (piece && !gameOverRef.current) {
      const ghostRow = piece.row + dropDistance(board, piece)
      drawPieceCells(ctx, piece.type, piece.rotation, piece.col, ghostRow, cellPx, 0.25)
      drawPieceCells(ctx, piece.type, piece.rotation, piece.col, piece.row, cellPx, 1)
    }
  }, [cellPx])

  const drawSidePanel = useCallback((canvasRef, type) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#161625'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (!type) return
    const px = 18
    const cells = getCells(type, 0)
    const maxCol = Math.max(...cells.map((c) => c.col))
    const maxRow = Math.max(...cells.map((c) => c.row))
    const offsetX = (canvas.width - (maxCol + 1) * px) / 2
    const offsetY = (canvas.height - (maxRow + 1) * px) / 2
    ctx.fillStyle = PIECE_COLORS[type]
    for (const cell of cells) {
      ctx.fillRect(offsetX + cell.col * px + 1, offsetY + cell.row * px + 1, px - 2, px - 2)
    }
  }, [])

  const drawNext = useCallback(() => {
    const canvas = nextCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#161625'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const px = 18
    const slotHeight = canvas.height / PREVIEW_COUNT
    queueRef.current.slice(0, PREVIEW_COUNT).forEach((type, index) => {
      const cells = getCells(type, 0)
      const maxCol = Math.max(...cells.map((c) => c.col))
      const offsetX = (canvas.width - (maxCol + 1) * px) / 2
      const offsetY = index * slotHeight + (slotHeight - px * 2) / 2
      ctx.fillStyle = PIECE_COLORS[type]
      for (const cell of cells) {
        ctx.fillRect(offsetX + cell.col * px + 1, offsetY + cell.row * px + 1, px - 2, px - 2)
      }
    })
  }, [])

  const redrawAll = useCallback(() => {
    drawBoard()
    drawSidePanel(holdCanvasRef, holdRef.current)
    drawNext()
  }, [drawBoard, drawSidePanel, drawNext])

  const resetGame = useCallback(() => {
    boardRef.current = createEmptyBoard()
    queueRef.current = refillQueue([], PREVIEW_COUNT + 1)
    pieceRef.current = spawnPiece(queueRef.current.shift())
    queueRef.current = refillQueue(queueRef.current, PREVIEW_COUNT)
    holdRef.current = null
    canHoldRef.current = true
    gameOverRef.current = false
    linesRef.current = 0
    groundedRef.current = false
    lockResetsRef.current = 0
    gravityAccRef.current = 0
    softDropRef.current = false
    dasRef.current = { direction: 0, pressedAt: 0, arrAcc: 0, moved: false }
    setScore(0)
    setLines(0)
    setLevel(1)
    setGameOver(false)
    redrawAll()
  }, [redrawAll])

  /** Locks the current piece, clears lines, scores, and spawns the next one. */
  const commitLock = useCallback(() => {
    const piece = pieceRef.current
    if (isLockOut(piece)) {
      gameOverRef.current = true
      setGameOver(true)
      return
    }
    let board = lockPiece(boardRef.current, piece)
    const { board: cleared, cleared: count } = clearLines(board)
    board = cleared
    boardRef.current = board

    if (count > 0) {
      const newLines = linesRef.current + count
      linesRef.current = newLines
      const newLevel = levelForLines(newLines)
      setLines(newLines)
      setLevel(newLevel)
      setScore((s) => s + scoreForClear(count, newLevel))
    }

    const nextType = queueRef.current.shift()
    queueRef.current = refillQueue(queueRef.current, PREVIEW_COUNT)
    const spawned = spawnPiece(nextType)
    if (collides(board, spawned.type, spawned.rotation, spawned.col, spawned.row)) {
      gameOverRef.current = true
      setGameOver(true)
      return
    }
    pieceRef.current = spawned
    canHoldRef.current = true
    groundedRef.current = false
    lockResetsRef.current = 0
    gravityAccRef.current = 0
  }, [])

  /** Marks the piece grounded (starting/continuing lock delay) or clears grounded state. */
  const refreshGrounded = useCallback((now) => {
    const piece = pieceRef.current
    const board = boardRef.current
    const canFall = !collides(board, piece.type, piece.rotation, piece.col, piece.row + 1)
    if (canFall) {
      groundedRef.current = false
      return
    }
    if (!groundedRef.current) {
      groundedRef.current = true
      lockDeadlineRef.current = now + LOCK_DELAY_MS
      lockResetsRef.current = 0
    }
  }, [])

  /** Registers a successful move/rotate while grounded as one of the 15 lock-delay resets. */
  const noteGroundedAction = useCallback((now) => {
    if (groundedRef.current && lockResetsRef.current < LOCK_DELAY_MAX_RESETS) {
      lockDeadlineRef.current = now + LOCK_DELAY_MS
      lockResetsRef.current += 1
    }
  }, [])

  // Action functions shared by keyboard and (Phase 10) touch controls, so
  // both input schemes drive the exact same game logic. Each guards on
  // gameOverRef itself (rather than relying on the keyboard handler's own
  // early-return) since touch buttons call these directly.
  const moveOnce = useCallback((direction) => {
    if (gameOverRef.current) return
    const moved = tryMove(boardRef.current, pieceRef.current, direction, 0)
    if (moved) {
      pieceRef.current = moved
      noteGroundedAction(performance.now())
    }
  }, [noteGroundedAction])

  const startHorizontalHold = useCallback((direction) => {
    if (gameOverRef.current) return
    if (dasRef.current.direction !== direction) {
      moveOnce(direction)
      dasRef.current = { direction, pressedAt: performance.now(), arrAcc: 0, moved: true }
    }
  }, [moveOnce])

  const endHorizontalHold = useCallback((direction) => {
    if (dasRef.current.direction === direction) {
      dasRef.current = { direction: 0, pressedAt: 0, arrAcc: 0, moved: false }
    }
  }, [])

  const rotate = useCallback((direction) => {
    if (gameOverRef.current) return
    const rotated = tryRotate(boardRef.current, pieceRef.current, direction)
    if (rotated) {
      pieceRef.current = rotated
      noteGroundedAction(performance.now())
    }
  }, [noteGroundedAction])

  const startSoftDrop = useCallback(() => {
    if (gameOverRef.current) return
    softDropRef.current = true
  }, [])

  const endSoftDrop = useCallback(() => {
    softDropRef.current = false
  }, [])

  const hardDrop = useCallback(() => {
    if (gameOverRef.current) return
    const distance = dropDistance(boardRef.current, pieceRef.current)
    pieceRef.current = { ...pieceRef.current, row: pieceRef.current.row + distance }
    setScore((s) => s + distance * HARD_DROP_POINTS_PER_CELL)
    commitLock()
  }, [commitLock])

  const holdPiece = useCallback(() => {
    if (gameOverRef.current || !canHoldRef.current) return
    const current = pieceRef.current
    const previousHold = holdRef.current
    holdRef.current = current.type
    canHoldRef.current = false
    const nextType = previousHold ?? queueRef.current.shift()
    if (previousHold == null) {
      queueRef.current = refillQueue(queueRef.current, PREVIEW_COUNT)
    }
    const spawned = spawnPiece(nextType)
    if (collides(boardRef.current, spawned.type, spawned.rotation, spawned.col, spawned.row)) {
      gameOverRef.current = true
      setGameOver(true)
      return
    }
    pieceRef.current = spawned
    groundedRef.current = false
    lockResetsRef.current = 0
  }, [])

  // Sizing: fit the board to the container's available height (20 visible
  // rows), clamped by width too so cells stay square and on-screen.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    function updateSize() {
      const rect = container.getBoundingClientRect()
      const byHeight = Math.floor(rect.height / 20)
      const byWidth = Math.floor(rect.width / BOARD_WIDTH)
      setCellPx(Math.max(8, Math.min(byHeight, byWidth)))
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    redrawAll()
  }, [redrawAll])

  // Main loop: gravity, lock delay, and DAS/ARR auto-repeat.
  //
  // Uses setInterval rather than requestAnimationFrame deliberately:
  // rAF is throttled/paused whenever the page isn't actually being
  // composited (a backgrounded browser tab, a minimized window) — which
  // would silently desync DAS/lock-delay timing for a real user who tabs
  // away and back. setInterval keeps ticking regardless, matching
  // Snake/Calculator's proven pattern.
  useEffect(() => {
    const TICK_MS = 16
    const MAX_DT_MS = 250 // clamp so a long pause (or a throttled interval) can't cause a catch-up spiral
    let lastTime = performance.now()

    const intervalId = setInterval(() => {
      const now = performance.now()
      const dt = Math.min(now - lastTime, MAX_DT_MS)
      lastTime = now

      if (!gameOverRef.current) {
        // DAS/ARR horizontal auto-repeat.
        const das = dasRef.current
        if (das.direction !== 0) {
          const heldFor = now - das.pressedAt
          if (!das.moved) {
            // handled synchronously on keydown; nothing to do here
          } else if (heldFor >= DAS_MS) {
            das.arrAcc += dt
            while (das.arrAcc >= ARR_MS) {
              das.arrAcc -= ARR_MS
              const moved = tryMove(boardRef.current, pieceRef.current, das.direction, 0)
              if (moved) {
                pieceRef.current = moved
                noteGroundedAction(now)
              }
            }
          }
        }

        // Gravity (accelerated while soft-dropping).
        const interval = softDropRef.current
          ? Math.min(gravityMs(level) / SOFT_DROP_DIVISOR, gravityMs(level))
          : gravityMs(level)
        gravityAccRef.current += dt
        while (gravityAccRef.current >= interval) {
          gravityAccRef.current -= interval
          const moved = tryMove(boardRef.current, pieceRef.current, 0, 1)
          if (moved) {
            pieceRef.current = moved
            groundedRef.current = false
            if (softDropRef.current) setScore((s) => s + SOFT_DROP_POINTS_PER_CELL)
          } else {
            gravityAccRef.current = 0
            break
          }
        }

        refreshGrounded(now)
        if (groundedRef.current && now >= lockDeadlineRef.current) {
          commitLock()
        }

        drawBoard()
      }
    }, TICK_MS)

    return () => clearInterval(intervalId)
  }, [level, drawBoard, commitLock, refreshGrounded, noteGroundedAction])

  // Keyboard input, gated on window focus (same pattern as Calculator/Snake).
  useEffect(() => {
    if (!focused) {
      dasRef.current = { direction: 0, pressedAt: 0, arrAcc: 0, moved: false }
      softDropRef.current = false
      return undefined
    }

    function handleKeyDown(event) {
      if (gameOverRef.current) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          resetGame()
        }
        return
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        startHorizontalHold(event.key === 'ArrowLeft' ? -1 : 1)
        return
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        startSoftDrop()
        return
      }

      if (event.repeat) return // rotate/hold/hard-drop don't auto-repeat

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        rotate(1)
        return
      }

      if (event.key === 'z' || event.key === 'Z' || event.key === 'Control') {
        event.preventDefault()
        rotate(-1)
        return
      }

      if (event.key === ' ') {
        event.preventDefault()
        hardDrop()
        return
      }

      if (event.key === 'c' || event.key === 'C' || event.key === 'Shift') {
        event.preventDefault()
        holdPiece()
      }
    }

    function handleKeyUp(event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        endHorizontalHold(event.key === 'ArrowLeft' ? -1 : 1)
      }
      if (event.key === 'ArrowDown') {
        endSoftDrop()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    focused,
    resetGame,
    startHorizontalHold,
    endHorizontalHold,
    startSoftDrop,
    endSoftDrop,
    rotate,
    hardDrop,
    holdPiece,
  ])

  return (
    <div className={styles.tetris}>
      <div className={styles.hud}>
        <span>Score: {score}</span>
        <span>Lines: {lines}</span>
        <span>Level: {level}</span>
        <button type="button" onClick={resetGame}>Restart</button>
      </div>
      <div className={styles.playArea}>
        <div className={styles.sidePanel}>
          <span className={styles.panelLabel}>Hold</span>
          <canvas ref={holdCanvasRef} width={80} height={60} className={styles.miniCanvas} />
        </div>
        <div className={styles.canvasWrap} ref={containerRef}>
          <canvas
            ref={boardCanvasRef}
            width={BOARD_WIDTH * cellPx}
            height={(BOARD_HEIGHT - BUFFER_HEIGHT) * cellPx}
            className={styles.canvas}
          />
          {gameOver && (
            <div className={styles.overlay}>
              <p className={styles.overlayTitle}>Game Over</p>
              <p className={styles.overlaySub}>Score: {score}</p>
              <button type="button" onClick={resetGame}>Play Again</button>
            </div>
          )}
        </div>
        <div className={styles.sidePanel}>
          <span className={styles.panelLabel}>Next</span>
          <canvas ref={nextCanvasRef} width={80} height={180} className={styles.miniCanvas} />
        </div>
      </div>
      {isMobile && (
        <div className={styles.touchControls}>
          <button
            type="button"
            className={styles.touchButton}
            onPointerDown={() => startHorizontalHold(-1)}
            onPointerUp={() => endHorizontalHold(-1)}
            onPointerLeave={() => endHorizontalHold(-1)}
            aria-label="Move left"
          >
            &#x25C0;
          </button>
          <button
            type="button"
            className={styles.touchButton}
            onPointerDown={() => startHorizontalHold(1)}
            onPointerUp={() => endHorizontalHold(1)}
            onPointerLeave={() => endHorizontalHold(1)}
            aria-label="Move right"
          >
            &#x25B6;
          </button>
          <button type="button" className={styles.touchButton} onClick={() => rotate(1)} aria-label="Rotate">
            &#x21BB;
          </button>
          <button
            type="button"
            className={styles.touchButton}
            onPointerDown={startSoftDrop}
            onPointerUp={endSoftDrop}
            onPointerLeave={endSoftDrop}
            aria-label="Soft drop"
          >
            &#x25BC;
          </button>
          <button type="button" className={styles.touchButton} onClick={hardDrop} aria-label="Hard drop">
            &#x29D7;
          </button>
        </div>
      )}
    </div>
  )
}

registerAppComponent('tetris', Tetris)
