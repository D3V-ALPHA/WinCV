/**
 * Pure Snake step logic (SRS FR-23/FR-25, design.md §6), split out of the
 * component so it's deterministically testable — a live browser can't be
 * timed precisely enough (real per-tool-call latency dwarfs any tick
 * interval) to verify a running interval-driven game reliably.
 */

export const GRID_SIZE = 20

export function createInitialSnake() {
  const y = Math.floor(GRID_SIZE / 2)
  return [
    { x: 8, y },
    { x: 7, y },
    { x: 6, y },
  ]
}

export function randomFreeCell(occupied, random = Math.random) {
  let cell
  do {
    cell = { x: Math.floor(random() * GRID_SIZE), y: Math.floor(random() * GRID_SIZE) }
  } while (occupied.some((c) => c.x === cell.x && c.y === cell.y))
  return cell
}

/**
 * Advances the snake one cell in `direction`. Returns the new snake body,
 * whether food was eaten (caller regenerates food's position — kept out of
 * this function so it stays deterministic/pure), and whether the move was
 * fatal. On a fatal move, `snake` is returned unchanged.
 */
export function stepSnake({ snake, direction, food }, gridSize = GRID_SIZE) {
  const head = snake[0]
  const newHead = { x: head.x + direction.x, y: head.y + direction.y }

  const hitWall = newHead.x < 0 || newHead.x >= gridSize || newHead.y < 0 || newHead.y >= gridSize
  if (hitWall) {
    return { snake, ateFood: false, gameOver: true }
  }

  const ateFood = newHead.x === food.x && newHead.y === food.y
  // If the snake isn't growing, its tail vacates this move — moving into
  // the current tail cell is legal, so exclude it from the check.
  const bodyToCheck = ateFood ? snake : snake.slice(0, -1)
  const hitSelf = bodyToCheck.some((seg) => seg.x === newHead.x && seg.y === newHead.y)
  if (hitSelf) {
    return { snake, ateFood: false, gameOver: true }
  }

  const newSnake = [newHead, ...snake]
  if (!ateFood) newSnake.pop()
  return { snake: newSnake, ateFood, gameOver: false }
}

/** True if `next` is a direct reversal of `current` (disallowed mid-game). */
export function isReversal(current, next) {
  return next.x === -current.x && next.y === -current.y
}
