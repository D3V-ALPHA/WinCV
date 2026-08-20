import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { registerAppComponent } from '../../core/appRegistry/index.js'
import { GRID_SIZE, createInitialSnake, randomFreeCell, stepSnake, isReversal } from './snakeLogic.js'
import styles from './Snake.module.css'

const TICK_MS = 150
const SWIPE_THRESHOLD_PX = 24

const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
}

const UP = { x: 0, y: -1 }
const DOWN = { x: 0, y: 1 }
const LEFT = { x: -1, y: 0 }
const RIGHT = { x: 1, y: 0 }

/**
 * Classic grid-based Snake (SRS FR-23/FR-25, design.md §6): constant speed,
 * score per food item, game over on wall/self collision, restart always
 * available. The actual step/collision rules live in the pure `snakeLogic`
 * module (unit tested there — a live browser tick loop can't be verified
 * reliably against real time). This component just holds the mutable game
 * state in refs (so the interval can update it every tick without a
 * re-render per frame) and draws to canvas; React state only tracks
 * score/game-over for the HUD.
 *
 * `isMobile` adds swipe gestures + an on-screen d-pad fallback (design.md
 * §4 — swipe alone was deemed unreliable enough to warrant a fallback).
 * Both funnel through the same requestDirection() the keyboard uses.
 */
export function Snake({ focused, isMobile }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const snakeRef = useRef(createInitialSnake())
  const directionRef = useRef({ x: 1, y: 0 })
  const nextDirectionRef = useRef({ x: 1, y: 0 })
  const foodRef = useRef(randomFreeCell(createInitialSnake()))
  const gameOverRef = useRef(false)
  const touchStartRef = useRef(null)
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [cellPx, setCellPx] = useState(20)

  const requestDirection = useCallback((dir) => {
    if (!isReversal(directionRef.current, dir)) {
      nextDirectionRef.current = dir
    }
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#12261a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = '#d9433a'
    ctx.fillRect(foodRef.current.x * cellPx, foodRef.current.y * cellPx, cellPx, cellPx)

    snakeRef.current.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#8fe07a' : '#6fce5a'
      ctx.fillRect(segment.x * cellPx + 1, segment.y * cellPx + 1, cellPx - 2, cellPx - 2)
    })
  }, [cellPx])

  const resetGame = useCallback(() => {
    const snake = createInitialSnake()
    snakeRef.current = snake
    directionRef.current = { x: 1, y: 0 }
    nextDirectionRef.current = { x: 1, y: 0 }
    foodRef.current = randomFreeCell(snake)
    gameOverRef.current = false
    setScore(0)
    setGameOver(false)
  }, [])

  // Keep the canvas square, fit to whichever dimension of the window's
  // content area is smaller. useLayoutEffect avoids a visible flash at the
  // wrong size before the first real measurement.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    function updateSize() {
      const rect = container.getBoundingClientRect()
      const size = Math.floor(Math.min(rect.width, rect.height))
      setCellPx(Math.max(8, Math.floor(size / GRID_SIZE)))
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      if (gameOverRef.current) return
      directionRef.current = nextDirectionRef.current
      const result = stepSnake({
        snake: snakeRef.current,
        direction: directionRef.current,
        food: foodRef.current,
      })

      if (result.gameOver) {
        gameOverRef.current = true
        setGameOver(true)
        return
      }

      snakeRef.current = result.snake
      if (result.ateFood) {
        setScore((s) => s + 1)
        foodRef.current = randomFreeCell(result.snake)
      }
      draw()
    }, TICK_MS)
    return () => clearInterval(interval)
  }, [draw])

  useEffect(() => {
    draw()
  }, [draw])

  useEffect(() => {
    if (!focused) return undefined
    function handleKeyDown(event) {
      const dir = DIRECTIONS[event.key]
      if (dir) {
        event.preventDefault()
        requestDirection(dir)
        return
      }
      if ((event.key === ' ' || event.key === 'Enter') && gameOverRef.current) {
        event.preventDefault()
        resetGame()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [focused, resetGame, requestDirection])

  function handleTouchStart(event) {
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(event) {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) {
      if (gameOverRef.current) resetGame()
      return
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      requestDirection(dx > 0 ? RIGHT : LEFT)
    } else {
      requestDirection(dy > 0 ? DOWN : UP)
    }
  }

  return (
    <div className={styles.snake}>
      <div className={styles.hud}>
        <span>Score: {score}</span>
        <button type="button" onClick={resetGame}>Restart</button>
      </div>
      <div
        className={styles.canvasWrap}
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <canvas
          ref={canvasRef}
          width={GRID_SIZE * cellPx}
          height={GRID_SIZE * cellPx}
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
      {isMobile && (
        <div className={styles.dpad}>
          <button type="button" className={styles.dpadUp} onClick={() => requestDirection(UP)} aria-label="Up">&#x25B2;</button>
          <button type="button" className={styles.dpadLeft} onClick={() => requestDirection(LEFT)} aria-label="Left">&#x25C0;</button>
          <button type="button" className={styles.dpadRight} onClick={() => requestDirection(RIGHT)} aria-label="Right">&#x25B6;</button>
          <button type="button" className={styles.dpadDown} onClick={() => requestDirection(DOWN)} aria-label="Down">&#x25BC;</button>
        </div>
      )}
    </div>
  )
}

registerAppComponent('snake', Snake)
