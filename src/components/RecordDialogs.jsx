import { AnimatePresence } from 'motion/react'
import { removeRecord, showSaved } from '../lib/changes'
import { byId } from '../lib/records'
import Editor from './Editor'
import RecordDialog from './RecordDialog'

/**
 * The dialogs of a table. `at` says which one is open: { id } shows a record, { id, editing } changes it
 * and { preset } adds one. `onMove` gets the next `at`, null once everything is closed.
 */
export default function RecordDialogs({ config, data, at, onMove, onSaved }) {
  const row = at?.id == null ? undefined : byId(data[config.endpoint], config.id, at.id)
  const editing = Boolean(at?.preset || (row && at.editing))

  function saved(record, another) {
    showSaved(config, record, data, !row)
    if (onSaved) onSaved(record, another)
    else if (!another) onMove(row ? { id: at.id } : null)
  }

  return (
    <>
      <AnimatePresence>
        {row && !editing && (
          <RecordDialog
            key={at.id}
            config={config}
            data={data}
            row={row}
            onClose={() => onMove(null)}
            onEdit={() => onMove({ id: at.id, editing: true })}
            onDelete={async () => { if (await removeRecord(config, row, data)) onMove(null) }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {editing && (
          <Editor
            key={at.id ?? 'new'}
            config={config}
            data={data}
            row={row}
            preset={at.preset}
            onSaved={saved}
            onClose={() => onMove(row && at.id != null ? { id: at.id } : null)}
          />
        )}
      </AnimatePresence>
    </>
  )
}
