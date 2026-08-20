import { describe, it, expect } from 'vitest'
import { calculatorReducer, initialCalculatorState } from './calculatorReducer.js'

function run(actions) {
  return actions.reduce(calculatorReducer, initialCalculatorState)
}

describe('digit entry', () => {
  it('builds a multi-digit number and replaces the leading zero', () => {
    const state = run([{ type: 'DIGIT', digit: '1' }, { type: 'DIGIT', digit: '2' }])
    expect(state.display).toBe('12')
  })

  it('only allows one decimal point', () => {
    const state = run([
      { type: 'DIGIT', digit: '1' },
      { type: 'DECIMAL' },
      { type: 'DIGIT', digit: '5' },
      { type: 'DECIMAL' },
    ])
    expect(state.display).toBe('1.5')
  })

  it('starts a fresh number after an operator instead of appending', () => {
    const state = run([
      { type: 'DIGIT', digit: '5' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '3' },
    ])
    expect(state.display).toBe('3')
  })
})

describe('arithmetic', () => {
  it('adds two numbers', () => {
    const state = run([
      { type: 'DIGIT', digit: '2' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '3' },
      { type: 'EQUALS' },
    ])
    expect(state.display).toBe('5')
  })

  it('chains operators without pressing equals (running total)', () => {
    const state = run([
      { type: 'DIGIT', digit: '2' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '3' },
      { type: 'OPERATOR', op: '*' },
      { type: 'DIGIT', digit: '4' },
      { type: 'EQUALS' },
    ])
    // (2 + 3) * 4 = 20, matching a running-total four-function calculator
    expect(state.display).toBe('20')
  })

  it('avoids floating-point noise', () => {
    const state = run([
      { type: 'DIGIT', digit: '0' },
      { type: 'DECIMAL' },
      { type: 'DIGIT', digit: '1' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '0' },
      { type: 'DECIMAL' },
      { type: 'DIGIT', digit: '2' },
      { type: 'EQUALS' },
    ])
    expect(state.display).toBe('0.3')
  })

  it('errors on divide by zero and locks input until Clear', () => {
    const errored = run([
      { type: 'DIGIT', digit: '5' },
      { type: 'OPERATOR', op: '/' },
      { type: 'DIGIT', digit: '0' },
      { type: 'EQUALS' },
    ])
    expect(errored.display).toBe('Cannot divide by zero')
    expect(errored.error).toBe(true)

    const stillErrored = calculatorReducer(errored, { type: 'DIGIT', digit: '7' })
    expect(stillErrored).toBe(errored)

    const cleared = calculatorReducer(errored, { type: 'CLEAR' })
    expect(cleared.display).toBe('0')
    expect(cleared.error).toBe(false)
  })
})

describe('unary operators', () => {
  it('computes a square root', () => {
    const state = run([{ type: 'DIGIT', digit: '9' }, { type: 'SQRT' }])
    expect(state.display).toBe('3')
  })

  it('errors on square root of a negative number', () => {
    const state = run([
      { type: 'DIGIT', digit: '9' },
      { type: 'TOGGLE_SIGN' },
      { type: 'SQRT' },
    ])
    expect(state.error).toBe(true)
  })

  it('computes a reciprocal', () => {
    const state = run([{ type: 'DIGIT', digit: '4' }, { type: 'RECIPROCAL' }])
    expect(state.display).toBe('0.25')
  })

  it('computes percent relative to the pending accumulator', () => {
    // 200 + 10% = 220, matching Windows Calculator's percent behavior.
    const state = run([
      { type: 'DIGIT', digit: '2' },
      { type: 'DIGIT', digit: '0' },
      { type: 'DIGIT', digit: '0' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '1' },
      { type: 'DIGIT', digit: '0' },
      { type: 'PERCENT' },
    ])
    expect(state.display).toBe('20')
  })

  it('toggles sign', () => {
    const state = run([{ type: 'DIGIT', digit: '5' }, { type: 'TOGGLE_SIGN' }])
    expect(state.display).toBe('-5')
  })
})

describe('clear and backspace', () => {
  it('CE resets the current entry but keeps the pending operation', () => {
    const state = run([
      { type: 'DIGIT', digit: '2' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '9' },
      { type: 'CLEAR_ENTRY' },
    ])
    expect(state.display).toBe('0')
    expect(state.pendingOp).toBe('+')
    expect(state.accumulator).toBe(2)
  })

  it('C resets everything except memory', () => {
    const state = run([
      { type: 'DIGIT', digit: '7' },
      { type: 'MEMORY_STORE' },
      { type: 'DIGIT', digit: '2' },
      { type: 'OPERATOR', op: '+' },
      { type: 'DIGIT', digit: '9' },
      { type: 'CLEAR' },
    ])
    expect(state.display).toBe('0')
    expect(state.pendingOp).toBeNull()
    expect(state.hasMemory).toBe(true)
    expect(state.memory).toBe(7)
  })

  it('backspace removes the last digit', () => {
    const state = run([
      { type: 'DIGIT', digit: '1' },
      { type: 'DIGIT', digit: '2' },
      { type: 'DIGIT', digit: '3' },
      { type: 'BACKSPACE' },
    ])
    expect(state.display).toBe('12')
  })

  it('backspace on a single digit resets to 0', () => {
    const state = run([{ type: 'DIGIT', digit: '5' }, { type: 'BACKSPACE' }])
    expect(state.display).toBe('0')
  })
})

describe('memory', () => {
  it('stores, recalls, adds to, and subtracts from memory', () => {
    let state = run([{ type: 'DIGIT', digit: '5' }, { type: 'MEMORY_STORE' }])
    expect(state.memory).toBe(5)
    expect(state.hasMemory).toBe(true)

    state = calculatorReducer(state, { type: 'CLEAR_ENTRY' })
    state = calculatorReducer(state, { type: 'DIGIT', digit: '3' })
    state = calculatorReducer(state, { type: 'MEMORY_ADD' })
    expect(state.memory).toBe(8)

    state = calculatorReducer(state, { type: 'CLEAR_ENTRY' })
    state = calculatorReducer(state, { type: 'DIGIT', digit: '2' })
    state = calculatorReducer(state, { type: 'MEMORY_SUBTRACT' })
    expect(state.memory).toBe(6)

    state = calculatorReducer(state, { type: 'MEMORY_RECALL' })
    expect(state.display).toBe('6')
  })

  it('MC clears memory', () => {
    let state = run([{ type: 'DIGIT', digit: '5' }, { type: 'MEMORY_STORE' }])
    state = calculatorReducer(state, { type: 'MEMORY_CLEAR' })
    expect(state.hasMemory).toBe(false)
    expect(state.memory).toBe(0)
  })

  it('MR is a no-op when memory is empty', () => {
    const state = calculatorReducer(initialCalculatorState, { type: 'MEMORY_RECALL' })
    expect(state).toBe(initialCalculatorState)
  })
})
