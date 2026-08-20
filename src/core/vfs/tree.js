/**
 * The static virtual file system tree.
 *
 * This is read-only data at runtime (see rules.md §3) — there are no
 * create/rename/delete APIs anywhere in this module by design.
 *
 * Structure follows design.md §2. Node types follow
 * high_level_architecture.md §3.2: 'drive' | 'folder' | 'file' | 'shortcut'.
 * App launchers are 'shortcut' nodes whose defaultAction opens an app.
 *
 * `icon` values are logical icon keys, not file paths. Phase 3 maps these
 * keys to the actual drawn icon assets.
 */

/**
 * A default action is one of:
 *   { type: 'openFolder' }                     — open this node in Explorer
 *   { type: 'openApp', appId, payload? }       — launch a registered app
 *
 * Shortcut nodes additionally carry `targetId`, the id of the node they
 * point at. Resolving a shortcut is the caller's job via resolveShortcut().
 */

// Bundled as a real static asset (SRS FR-21) — `?url` gives us the built,
// hashed URL Vite emits for it rather than treating this as raw source.
import cvFileUrl from '../../assets/cv/Muhammad_Ali_Ashraf_CV.pdf?url'

export const CV_FILE_NAME = 'Muhammad_Ali_Ashraf_CV.pdf'
export const CV_FILE_PATH = cvFileUrl

const tree = {
  id: 'computer',
  name: 'Computer',
  type: 'folder',
  icon: 'computer',
  defaultAction: { type: 'openFolder' },
  children: [
    {
      id: 'drive-c',
      name: 'Local Disk (C:)',
      type: 'drive',
      icon: 'drive',
      defaultAction: { type: 'openFolder' },
      children: [
        {
          id: 'folder-my-cv',
          name: 'My CV',
          type: 'folder',
          icon: 'folder',
          defaultAction: { type: 'openFolder' },
          children: [
            {
              id: 'file-cv',
              name: CV_FILE_NAME,
              type: 'file',
              icon: 'pdf',
              defaultAction: {
                type: 'openApp',
                appId: 'pdf-viewer',
                payload: { src: CV_FILE_PATH, name: CV_FILE_NAME },
              },
            },
          ],
        },
      ],
    },
  ],
}

/**
 * Desktop-level entries. These are separate from the Computer tree because
 * the desktop is a presentation surface, not a real directory (design.md §2).
 */
const desktop = [
  {
    id: 'desktop-computer',
    name: 'My Computer',
    type: 'shortcut',
    icon: 'computer',
    targetId: 'computer',
    defaultAction: { type: 'openFolder' },
  },
  {
    id: 'desktop-recycle-bin',
    name: 'Recycle Bin',
    type: 'folder',
    icon: 'recycle-bin-empty',
    defaultAction: { type: 'openFolder' },
    children: [],
  },
  {
    id: 'desktop-my-cv',
    name: 'My CV',
    type: 'shortcut',
    icon: 'folder',
    targetId: 'folder-my-cv',
    defaultAction: { type: 'openFolder' },
  },
  {
    id: 'desktop-calculator',
    name: 'Calculator',
    type: 'shortcut',
    icon: 'calculator',
    defaultAction: { type: 'openApp', appId: 'calculator' },
  },
  {
    id: 'desktop-snake',
    name: 'Snake',
    type: 'shortcut',
    icon: 'snake',
    defaultAction: { type: 'openApp', appId: 'snake' },
  },
  {
    id: 'desktop-tetris',
    name: 'Tetris',
    type: 'shortcut',
    icon: 'tetris',
    defaultAction: { type: 'openApp', appId: 'tetris' },
  },
]

export const COMPUTER_ROOT_ID = tree.id

export { tree, desktop }
