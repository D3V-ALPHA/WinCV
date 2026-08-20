/**
 * Standard four-function calculator state machine (SRS FR-22): digit entry,
 * the four basic operators, memory (MC/MR/MS/M+/M-), and clear — plus the
 * unary operators (%, sqrt, 1/x, +/-) the real Windows 7 Calculator's
 * standard mode has. Kept as a plain reducer, independent of React, so it's
 * cheap to unit test.
 */

export const initialCalculatorState = {
  display: '0',
  accumulator: null,
  pendingOp: null,
  waitingForOperand: false,
  memory: 0,
  hasMemory: false,
  error: false,
}

const MAX_DIGITS = 16

function compute(a, b, op) {
  switch (op) {
    case '+':
      return a + b
    case '-':
      return a - b
    case '*':
      return a * b
    case '/':
      return b === 0 ? null : a / b
    default:
      return b
  }
}

/** Rounds away floating-point noise (0.1 + 0.2 → "0.3", not "0.30000000000000004"). */
function formatNumber(value) {
  if (!Number.isFinite(value)) return 'Error'
  if (Number.isInteger(value)) return String(value)
  return String(parseFloat(value.toPrecision(12)))
}

function toError(state, message) {
  return {
    ...state,
    display: message,
    accumulator: null,
    pendingOp: null,
    waitingForOperand: true,
    error: true,
  }
}

export function calculatorReducer(state, action) {
  if (state.error && !['CLEAR', 'CLEAR_ENTRY', 'MEMORY_CLEAR'].includes(action.type)) {
    return state
  }

  switch (action.type) {
    case 'DIGIT': {
      const { digit } = action
      if (state.waitingForOperand) {
        return { ...state, display: digit, waitingForOperand: false }
      }
      if (state.display === '0') {
        return { ...state, display: digit }
      }
      const digitCount = state.display.replace(/[-.]/g, '').length
      if (digitCount >= MAX_DIGITS) return state
      return { ...state, display: state.display + digit }
    }

    case 'DECIMAL': {
      if (state.waitingForOperand) {
        return { ...state, display: '0.', waitingForOperand: false }
      }
      if (state.display.includes('.')) return state
      return { ...state, display: state.display + '.' }
    }

    case 'TOGGLE_SIGN': {
      if (state.display === '0') return state
      return {
        ...state,
        display: state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}`,
      }
    }

    case 'OPERATOR': {
      const value = parseFloat(state.display)
      if (state.pendingOp && !state.waitingForOperand) {
        const result = compute(state.accumulator, value, state.pendingOp)
        if (result === null) return toError(state, 'Cannot divide by zero')
        return {
          ...state,
          accumulator: result,
          display: formatNumber(result),
          pendingOp: action.op,
          waitingForOperand: true,
        }
      }
      return {
        ...state,
        accumulator: value,
        pendingOp: action.op,
        waitingForOperand: true,
      }
    }

    case 'EQUALS': {
      if (state.pendingOp == null) return state
      const value = parseFloat(state.display)
      const result = compute(state.accumulator, value, state.pendingOp)
      if (result === null) return toError(state, 'Cannot divide by zero')
      return {
        ...state,
        display: formatNumber(result),
        accumulator: null,
        pendingOp: null,
        waitingForOperand: true,
      }
    }

    case 'PERCENT': {
      const value = parseFloat(state.display)
      const base = state.accumulator ?? value
      const result = state.pendingOp ? (base * value) / 100 : value / 100
      return { ...state, display: formatNumber(result), waitingForOperand: true }
    }

    case 'SQRT': {
      const value = parseFloat(state.display)
      if (value < 0) return toError(state, 'Invalid input')
      return { ...state, display: formatNumber(Math.sqrt(value)), waitingForOperand: true }
    }

    case 'RECIPROCAL': {
      const value = parseFloat(state.display)
      if (value === 0) return toError(state, 'Cannot divide by zero')
      return { ...state, display: formatNumber(1 / value), waitingForOperand: true }
    }

    case 'BACKSPACE': {
      if (state.waitingForOperand) return state
      const next = state.display.length > 1 ? state.display.slice(0, -1) : '0'
      return { ...state, display: next === '-' ? '0' : next }
    }

    case 'CLEAR_ENTRY':
      return { ...state, display: '0', waitingForOperand: false, error: false }

    case 'CLEAR':
      return {
        ...state,
        display: '0',
        accumulator: null,
        pendingOp: null,
        waitingForOperand: false,
        error: false,
      }

    case 'MEMORY_CLEAR':
      return { ...state, memory: 0, hasMemory: false }

    case 'MEMORY_RECALL':
      if (!state.hasMemory) return state
      return { ...state, display: formatNumber(state.memory), waitingForOperand: true }

    case 'MEMORY_STORE':
      return { ...state, memory: parseFloat(state.display), hasMemory: true }

    case 'MEMORY_ADD':
      return {
        ...state,
        memory: (state.hasMemory ? state.memory : 0) + parseFloat(state.display),
        hasMemory: true,
      }

    case 'MEMORY_SUBTRACT':
      return {
        ...state,
        memory: (state.hasMemory ? state.memory : 0) - parseFloat(state.display),
        hasMemory: true,
      }

    default:
      return state
  }
}
