import { registerAppComponent } from '../../core/appRegistry/index.js'
import styles from './PdfViewer.module.css'

/**
 * Renders the CV inside a themed in-app window (SRS FR-19) with a working
 * download button (FR-20). The PDF itself is rendered via the browser's
 * native PDF viewer (`<iframe>`) rather than a PDF.js dependency — every
 * browser in NFR-3's support matrix renders PDFs natively, so this needs no
 * new runtime dependency (rules.md §1).
 *
 * `payload.name` is the real file name from the VFS node (core/vfs/tree.js),
 * not derived from the built/hashed asset URL — keeps the toolbar label and
 * the downloaded file's name clean regardless of Vite's content hash.
 */
export function PdfViewer({ payload }) {
  const src = payload?.src
  const fileName = payload?.name ?? 'document.pdf'

  if (!src) {
    return (
      <div className={styles.empty}>
        <p>No PDF was provided to open.</p>
      </div>
    )
  }

  return (
    <div className={styles.viewer}>
      <div className={styles.toolbar}>
        <span className={styles.fileName}>{fileName}</span>
        <a className={styles.downloadButton} href={src} download={fileName}>
          Download
        </a>
      </div>
      <iframe className={styles.frame} src={src} title={fileName} />
    </div>
  )
}

registerAppComponent('pdf-viewer', PdfViewer)
