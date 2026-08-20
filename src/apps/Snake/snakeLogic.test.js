import { describe, it, expect } from 'vitest'
import { stepSnake, isReversal, randomFreeCell, createInitialSnake, GRID_SIZE } from './snakeLogic.js'

describe('stepSnake', () => {
  it('moves the snake one cell in the given direction without growing', () => {
    const snake = createInitialSnake() // [{8,10},{7,10},{6,10}]
    const result = stepSnake({ snake, direction: { x: 1, y: 0 }, food: { x: 19, y: 19 } })
    expect(result.gameOver).toBe(false)
    expect(result.ateFood).toBe(false)
    expect(result.snake).toEqual([{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }])
  })

  it('grows by one segment when it eats food, without dropping the tail', () => {
    const snake = createInitialSnake()
    const result = stepSnake({ snake, direction: { x: 1, y: 0 }, food: { x: 9, y: 10 } })
    expect(result.ateFood).toBe(true)
    expect(result.gameOver).toBe(false)
    expect(result.snake).toEqual([{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }])
  })

  it('is fatal past the right wall', () => {
    const snake = [{ x: GRID_SIZE - 1, y: 5 }, { x: GRID_SIZE - 2, y: 5 }]
    const result = stepSnake({ snake, direction: { x: 1, y: 0 }, food: { x: 0, y: 0 } })
    expect(result.gameOver).toBe(true)
    expect(result.snake).toBe(snake) // unchanged on death
  })

  it('is fatal past the left wall', () => {
    const snake = [{ x: 0, y: 5 }, { x: 1, y: 5 }]
    const result = stepSnake({ snake, direction: { x: -1, y: 0 }, food: { x: 19, y: 19 } })
    expect(result.gameOver).toBe(true)
  })

  it('is fatal past the top and bottom walls', () => {
    const top = stepSnake({
      snake: [{ x: 5, y: 0 }, { x: 5, y: 1 }],
      direction: { x: 0, y: -1 },
      food: { x: 19, y: 19 },
    })
    expect(top.gameOver).toBe(true)

    const bottom = stepSnake({
      snake: [{ x: 5, y: GRID_SIZE - 1 }, { x: 5, y: GRID_SIZE - 2 }],
      direction: { x: 0, y: 1 },
      food: { x: 19, y: 19 },
    })
    expect(bottom.gameOver).toBe(true)
  })

  it('is fatal when the head runs into a non-tail body segment', () => {
    // Curled so moving right hits body[3]; body[4] (the tail) is excluded
    // from the check since it vacates this move.
    const snake = [
      { x: 5, y: 5 }, // head
      { x: 5, y: 4 },
      { x: 6, y: 4 },
      { x: 6, y: 5 }, // struck here
      { x: 6, y: 6 }, // tail — legal to move into, but that's not this move
    ]
    const result = stepSnake({ snake, direction: { x: 1, y: 0 }, food: { x: 0, y: 0 } })
    expect(result.gameOver).toBe(true)
  })

  it('is NOT fatal to move into the current tail cell when not growing', () => {
    // Moving right from {5,5} onto {6,5}, which is the tail about to vacate.
    const snake = [
      { x: 5, y: 5 },
      { x: 5, y: 6 },
      { x: 6, y: 6 },
      { x: 6, y: 5 },
    ]
    const result = stepSnake({ snake, direction: { x: 1, y: 0 }, food: { x: 0, y: 0 } })
    expect(result.gameOver).toBe(false)
    expect(result.snake[0]).toEqual({ x: 6, y: 5 })
  })
})

describe('isReversal', () => {
  it('flags a direct reversal', () => {
    expect(isReversal({ x: 1, y: 0 }, { x: -1, y: 0 })).toBe(true)
    expect(isReversal({ x: 0, y: -1 }, { x: 0, y: 1 })).toBe(true)
  })

  it('does not flag a turn or continuing straight', () => {
    expect(isReversal({ x: 1, y: 0 }, { x: 0, y: -1 })).toBe(false)
    expect(isReversal({ x: 1, y: 0 }, { x: 1, y: 0 })).toBe(false)
  })
})

describe('randomFreeCell', () => {
  it('never returns an occupied cell', () => {
    const occupied = createInitialSnake()
    // Deterministic sequence that would land on an occupied cell first,
    // forcing the retry loop, before finally landing free.
    const points = [
      8 / GRID_SIZE, 10 / GRID_SIZE, // {8,10} - occupied
      3 / GRID_SIZE, 3 / GRID_SIZE, // {3,3} - free
    ]
    let i = 0
    const fakeRandom = () => points[i++]
    const cell = randomFreeCell(occupied, fakeRandom)
    expect(cell).toEqual({ x: 3, y: 3 })
  })

  it('stays within the grid bounds', () => {
    for (let i = 0; i < 50; i++) {
      const cell = randomFreeCell([])
      expect(cell.x).toBeGreaterThanOrEqual(0)
      expect(cell.x).toBeLessThan(GRID_SIZE)
      expect(cell.y).toBeGreaterThanOrEqual(0)
      expect(cell.y).toBeLessThan(GRID_SIZE)
    }
  })
})
