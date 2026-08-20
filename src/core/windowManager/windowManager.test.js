import { describe, it, expect, beforeEach } from 'vitest'
import { useWindowStore, getWindow } from './index.js'
import { getApp } from '../appRegistry/index.js'

const store = () => useWindowStore.getState()

beforeEach(() => {
  store().reset()
})

describe('openWindow', () => {
  it('creates a focused window using the app registry defaults', () => {
    const id = store().openWindow('explorer')
    const win = getWindow(id)
    const app = getApp('explorer')

    expect(win.appId).toBe('explorer')
    expect(win.title).toBe(app.title)
    expect(win.width).toBe(app.defaultSize.width)
    expect(win.height).toBe(app.defaultSize.height)
    expect(win.minimized).toBe(false)
    expect(win.maximized).toBe(false)
    expect(store().focusedId).toBe(id)
  })

  it('accepts overrides and a payload', () => {
    const id = store().openWindow('pdf-viewer', {
      title: 'My CV',
      x: 10,
      y: 20,
      payload: { src: '/assets/cv/x.pdf' },
    })
    const win = getWindow(id)

    expect(win.title).toBe('My CV')
    expect(win.x).toBe(10)
    expect(win.y).toBe(20)
    expect(win.payload).toEqual({ src: '/assets/cv/x.pdf' })
  })

  it('rejects an unregistered appId', () => {
    expect(store().openWindow('not-an-app')).toBeNull()
    expect(store().windows).toHaveLength(0)
  })

  it('cascades new windows so they do not stack exactly', () => {
    const first = getWindow(store().openWindow('explorer'))
    const second = getWindow(store().openWindow('explorer'))

    expect(second.x).toBeGreaterThan(first.x)
    expect(second.y).toBeGreaterThan(first.y)
  })

  it('allows multiple instances where the app permits it', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')

    expect(a).not.toBe(b)
    expect(store().windows).toHaveLength(2)
  })

  it('focuses the existing window instead of opening a second single-instance app', () => {
    const first = store().openWindow('calculator')
    store().openWindow('explorer')
    const second = store().openWindow('calculator')

    expect(second).toBe(first)
    expect(store().windows).toHaveLength(2)
    expect(store().focusedId).toBe(first)
  })

  it('restores a minimized single-instance app when reopened', () => {
    const id = store().openWindow('calculator')
    store().minimizeWindow(id)
    store().openWindow('calculator')

    expect(getWindow(id).minimized).toBe(false)
    expect(store().focusedId).toBe(id)
  })
})

describe('focus and z-order', () => {
  it('raises a window above the others when focused', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')
    expect(store().focusedId).toBe(b)

    store().focusWindow(a)

    expect(store().focusedId).toBe(a)
    expect(getWindow(a).zIndex).toBeGreaterThan(getWindow(b).zIndex)
  })

  it('ignores focus for an unknown window id', () => {
    const a = store().openWindow('explorer')
    store().focusWindow('ghost-window')

    expect(store().focusedId).toBe(a)
  })
})

describe('minimize, restore and close', () => {
  it('moves focus to the topmost visible window when the focused one minimizes', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')

    store().minimizeWindow(b)

    expect(getWindow(b).minimized).toBe(true)
    expect(store().focusedId).toBe(a)
  })

  it('leaves focus alone when a background window minimizes', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')

    store().minimizeWindow(a)

    expect(store().focusedId).toBe(b)
  })

  it('clears focus when the last visible window minimizes', () => {
    const a = store().openWindow('explorer')
    store().minimizeWindow(a)

    expect(store().focusedId).toBeNull()
  })

  it('restores and focuses a minimized window', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')
    store().minimizeWindow(a)

    store().restoreWindow(a)

    expect(getWindow(a).minimized).toBe(false)
    expect(store().focusedId).toBe(a)
    expect(getWindow(a).zIndex).toBeGreaterThan(getWindow(b).zIndex)
  })

  it('removes a closed window and refocuses the topmost remaining one', () => {
    const a = store().openWindow('explorer')
    const b = store().openWindow('explorer')

    store().closeWindow(b)

    expect(store().windows).toHaveLength(1)
    expect(getWindow(b)).toBeUndefined()
    expect(store().focusedId).toBe(a)
  })

  it('clears focus when the last window closes', () => {
    const a = store().openWindow('explorer')
    store().closeWindow(a)

    expect(store().windows).toHaveLength(0)
    expect(store().focusedId).toBeNull()
  })
})

describe('maximize', () => {
  it('saves the pre-maximize rect and restores it on toggle back', () => {
    const id = store().openWindow('explorer', {
      x: 30,
      y: 40,
      width: 800,
      height: 600,
    })

    store().toggleMaximize(id)
    expect(getWindow(id).maximized).toBe(true)
    expect(getWindow(id).restoreRect).toEqual({
      x: 30,
      y: 40,
      width: 800,
      height: 600,
    })

    store().toggleMaximize(id)
    const win = getWindow(id)
    expect(win.maximized).toBe(false)
    expect(win.restoreRect).toBeNull()
    expect({ x: win.x, y: win.y, width: win.width, height: win.height }).toEqual({
      x: 30,
      y: 40,
      width: 800,
      height: 600,
    })
  })

  it('refuses to maximize an app flagged non-resizable', () => {
    const id = store().openWindow('calculator')
    store().toggleMaximize(id)

    expect(getWindow(id).maximized).toBe(false)
  })
})

describe('geometry updates', () => {
  it('moves and resizes a window', () => {
    const id = store().openWindow('explorer')

    store().updatePosition(id, { x: 120, y: 90 })
    store().updateSize(id, { width: 900, height: 700 })

    const win = getWindow(id)
    expect({ x: win.x, y: win.y }).toEqual({ x: 120, y: 90 })
    expect({ width: win.width, height: win.height }).toEqual({
      width: 900,
      height: 700,
    })
  })

  it('clamps a resize to the app minimum size', () => {
    const id = store().openWindow('explorer')
    const min = getApp('explorer').minSize

    store().updateSize(id, { width: 10, height: 10 })

    const win = getWindow(id)
    expect(win.width).toBe(min.width)
    expect(win.height).toBe(min.height)
  })

  it('ignores move and resize while maximized', () => {
    const id = store().openWindow('explorer', { x: 30, y: 40 })
    store().toggleMaximize(id)

    store().updatePosition(id, { x: 500, y: 500 })
    store().updateSize(id, { width: 1000, height: 1000 })

    const win = getWindow(id)
    expect({ x: win.x, y: win.y }).toEqual({ x: 30, y: 40 })
  })

  it('ignores a resize for an app flagged non-resizable', () => {
    const id = store().openWindow('calculator')
    const { width, height } = getWindow(id)

    store().updateSize(id, { width: 900, height: 900 })

    expect(getWindow(id).width).toBe(width)
    expect(getWindow(id).height).toBe(height)
  })
})
