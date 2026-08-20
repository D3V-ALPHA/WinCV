import { describe, it, expect } from 'vitest'
import {
  getNode,
  getChildren,
  getParent,
  getPath,
  resolveShortcut,
  getDesktopNodes,
  COMPUTER_ROOT_ID,
} from './index.js'
import { CV_FILE_PATH, CV_FILE_NAME } from './tree.js'

describe('vfs lookups', () => {
  it('finds nodes by id', () => {
    expect(getNode(COMPUTER_ROOT_ID)?.name).toBe('Computer')
    expect(getNode('drive-c')?.type).toBe('drive')
    expect(getNode('does-not-exist')).toBeUndefined()
  })

  it('returns children, and an empty array for leaf nodes', () => {
    expect(getChildren('folder-my-cv').map((n) => n.id)).toEqual(['file-cv'])
    expect(getChildren('file-cv')).toEqual([])
    expect(getChildren('nope')).toEqual([])
  })

  it('walks back up to the parent', () => {
    expect(getParent('file-cv')?.id).toBe('folder-my-cv')
    expect(getParent(COMPUTER_ROOT_ID)).toBeUndefined()
  })

  it('builds the full breadcrumb path root-first', () => {
    expect(getPath('file-cv').map((n) => n.id)).toEqual([
      'computer',
      'drive-c',
      'folder-my-cv',
      'file-cv',
    ])
  })
})

describe('shortcuts', () => {
  it('resolves a shortcut to its target node', () => {
    expect(resolveShortcut(getNode('desktop-my-cv'))?.id).toBe('folder-my-cv')
    expect(resolveShortcut(getNode('desktop-computer'))?.id).toBe('computer')
  })

  it('returns app-launcher shortcuts unchanged (they have no target node)', () => {
    const calculator = getNode('desktop-calculator')
    expect(resolveShortcut(calculator)).toBe(calculator)
  })

  it('returns non-shortcut nodes unchanged', () => {
    const file = getNode('file-cv')
    expect(resolveShortcut(file)).toBe(file)
  })
})

describe('default actions', () => {
  it('opens the CV in the pdf viewer with the bundled asset path', () => {
    expect(getNode('file-cv').defaultAction).toEqual({
      type: 'openApp',
      appId: 'pdf-viewer',
      payload: { src: CV_FILE_PATH, name: CV_FILE_NAME },
    })
  })

  it('gives every desktop app shortcut an openApp action', () => {
    for (const id of ['desktop-calculator', 'desktop-snake', 'desktop-tetris']) {
      expect(getNode(id).defaultAction.type).toBe('openApp')
    }
  })
})

describe('desktop', () => {
  it('exposes every desktop entry through the same index', () => {
    const desktopNodes = getDesktopNodes()
    expect(desktopNodes.length).toBeGreaterThan(0)
    for (const node of desktopNodes) {
      expect(getNode(node.id)).toBe(node)
    }
  })
})
