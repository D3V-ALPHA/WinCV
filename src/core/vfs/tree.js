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

// Served straight out of public/ rather than imported as a `src/` module
// asset: Vite content-hashes module assets (`?url` imports), which breaks
// SRS FR-33's "stable, directly linkable public URL" the moment the CV's
// content ever changes — and CLAUDE.md says the owner updates it
// periodically. public/ files are copied through as-is, so this path
// never changes across rebuilds or CV updates. (Resolved in Phase 11 —
// see CLAUDE.md's Progress Log; this file used a `?url` import through
// Phase 6-10.)
export const CV_FILE_NAME = 'Muhammad_Ali_Ashraf_CV.pdf'
export const CV_FILE_PATH = '/cv/Muhammad_Ali_Ashraf_CV.pdf'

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
    type: 'shortcut',
    icon: 'recycle-bin-full',
    defaultAction: { type: 'openApp', appId: 'recycle-bin' },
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
