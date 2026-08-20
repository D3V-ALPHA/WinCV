import { useEffect, useReducer } from 'react'
import { registerAppComponent } from '../../core/appRegistry/index.js'
import { calculatorReducer, initialCalculatorState } from './calculatorReducer.js'
import styles from './Calculator.module.css'

const OPERATOR_KEYS = { '+': '+', '-': '-', '*': '*', '/': '/' }

/** Maps a keyboard event to a dispatchable action, or null if it's not handled. */
function actionForKey(event) {
  if (event.key >= '0' && event.key <= '9') return { type: 'DIGIT', digit: event.key }
  if (event.key === '.') return { type: 'DECIMAL' }
  if (event.key in OPERATOR_KEYS) return { type: 'OPERATOR', op: OPERATOR_KEYS[event.key] }
  if (event.key === 'Enter' || event.key === '=') return { type: 'EQUALS' }
  if (event.key === 'Backspace') return { type: 'BACKSPACE' }
  if (event.key === 'Escape') return { type: 'CLEAR' }
  if (event.key === '%') return { type: 'PERCENT' }
  return null
}

/** Standard-mode calculator (SRS FR-22), styled to evoke the Windows 7 Calculator. */
export function Calculator({ focused }) {
  const [state, dispatch] = useReducer(calculatorReducer, initialCalculatorState)

  useEffect(() => {
    if (!focused) return undefined
    function handleKeyDown(event) {
      const action = actionForKey(event)
      if (action) {
        event.preventDefault()
        dispatch(action)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [focused])

  return (
    <div className={styles.calculator}>
      <div className={styles.display}>
        <span className={styles.memoryIndicator}>{state.hasMemory ? 'M' : ''}</span>
        <span className={styles.displayValue}>{state.display}</span>
      </div>

      <div className={styles.memoryRow}>
        <button type="button" onClick={() => dispatch({ type: 'MEMORY_CLEAR' })} disabled={!state.hasMemory}>MC</button>
        <button type="button" onClick={() => dispatch({ type: 'MEMORY_RECALL' })} disabled={!state.hasMemory}>MR</button>
        <button type="button" onClick={() => dispatch({ type: 'MEMORY_STORE' })}>MS</button>
        <button type="button" onClick={() => dispatch({ type: 'MEMORY_ADD' })}>M+</button>
        <button type="button" onClick={() => dispatch({ type: 'MEMORY_SUBTRACT' })}>M-</button>
      </div>

      <div className={styles.clearRow}>
        <button type="button" onClick={() => dispatch({ type: 'BACKSPACE' })}>&larr;</button>
        <button type="button" onClick={() => dispatch({ type: 'CLEAR_ENTRY' })}>CE</button>
        <button type="button" onClick={() => dispatch({ type: 'CLEAR' })}>C</button>
      </div>

      <div className={styles.keypad}>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '7' })}>7</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '8' })}>8</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '9' })}>9</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'OPERATOR', op: '/' })}>/</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'SQRT' })}>&radic;</button>

        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '4' })}>4</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '5' })}>5</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '6' })}>6</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'OPERATOR', op: '*' })}>&times;</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'PERCENT' })}>%</button>

        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '1' })}>1</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '2' })}>2</button>
        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '3' })}>3</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'OPERATOR', op: '-' })}>&minus;</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'RECIPROCAL' })}>1/x</button>

        <button type="button" onClick={() => dispatch({ type: 'DIGIT', digit: '0' })}>0</button>
        <button type="button" onClick={() => dispatch({ type: 'TOGGLE_SIGN' })}>&plusmn;</button>
        <button type="button" onClick={() => dispatch({ type: 'DECIMAL' })}>.</button>
        <button type="button" className={styles.opButton} onClick={() => dispatch({ type: 'OPERATOR', op: '+' })}>+</button>
        <button type="button" className={styles.equalsButton} onClick={() => dispatch({ type: 'EQUALS' })}>=</button>
      </div>
    </div>
  )
}

registerAppComponent('calculator', Calculator)
