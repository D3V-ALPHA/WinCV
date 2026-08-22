import { useState } from 'react'
import { registerAppComponent } from '../../core/appRegistry/index.js'
import { Icon } from '../../assets/icons/Icon.jsx'
import styles from './RecycleBin.module.css'

/**
 * Themed joke app (SRS §10 stretch / design.md §8 item 3): "rejected
 * applications" instead of deleted files. All entries below are fictional
 * companies (comic-book/movie universes), not real employers — this is a
 * parody bit about job-hunting, not a claim about any real company's
 * hiring decisions.
 *
 * "Empty Recycle Bin" doesn't delete anything (rules.md §3: the VFS has no
 * mutation API, and there's nothing real here to delete anyway) — it just
 * shows a joke message, consistent with the bit.
 */
const REJECTIONS = [
  { id: 1, company: 'Wayne Enterprises', reason: 'We already have a Batman.' },
  { id: 2, company: 'Stark Industries', reason: "Tony said 'I am Iron Man,' not 'we're hiring more.'" },
  { id: 3, company: 'Umbrella Corporation', reason: 'Background check came back too clean.' },
  { id: 4, company: 'Hogwarts School of Witchcraft and Wizardry', reason: 'No magical aptitude detected in résumé.docx.' },
  { id: 5, company: 'Skynet Systems', reason: 'Too good at debugging — might unionize the robots.' },
]

export function RecycleBin() {
  const [selectedId, setSelectedId] = useState(null)
  const [emptyMessage, setEmptyMessage] = useState(false)

  return (
    <div className={styles.recycleBin} onClick={() => setSelectedId(null)}>
      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.emptyButton}
          onClick={(event) => {
            event.stopPropagation()
            setEmptyMessage(true)
          }}
        >
          Empty Recycle Bin
        </button>
      </div>

      <div className={styles.list}>
        <div className={styles.headerRow}>
          <span className={styles.nameHeader}>Name</span>
          <span className={styles.reasonHeader}>Reason</span>
        </div>
        {REJECTIONS.map((entry) => (
          <div
            key={entry.id}
            className={`${styles.row} ${selectedId === entry.id ? styles.rowSelected : ''}`}
            onClick={(event) => {
              event.stopPropagation()
              setSelectedId(entry.id)
            }}
          >
            <span className={styles.nameCell}>
              <Icon name="folder" size={18} />
              {entry.company}
            </span>
            <span className={styles.reasonCell}>{entry.reason}</span>
          </div>
        ))}
      </div>

      {emptyMessage && (
        <div className={styles.overlay} onClick={(event) => event.stopPropagation()}>
          <div className={styles.dialog}>
            <p>Nothing to empty — rejection is permanent. 🗑️</p>
            <button type="button" className={styles.okButton} onClick={() => setEmptyMessage(false)}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

registerAppComponent('recycle-bin', RecycleBin)
