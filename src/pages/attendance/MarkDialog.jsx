import { useState } from 'react'
import { PencilLine } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { Button, Field, Modal } from '../../components/ui'
import { confirmAction } from '../../lib/confirm'
import { refreshData } from '../../lib/data'
import { shortDate, writeDate } from '../../lib/localDate'
import { notify } from '../../lib/notify'
import { deleteItem, saveItem } from '../../services/ords'
import StatusChips from './StatusChips'

const LONG = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }

function Mark({ target: { row, day, record, shown }, onClose, onSaved }) {
  const [status, setStatus] = useState(shown ?? record?.status ?? 'Present')
  const [remarks, setRemarks] = useState(record?.remarks ?? '')
  const [busy, setBusy] = useState('')
  const [problem, setProblem] = useState('')

  async function run(kind, work, message) {
    setBusy(kind)
    setProblem('')
    try {
      await work()
      await refreshData()
      notify(message)
      onSaved?.(row)
      onClose()
    } catch (error) {
      setProblem(error.message)
      setBusy('')
    }
  }
  const save = () => run('save', () => saveItem('attendance', record?.attendance_id, {
    enrollment_id: Number(row.enrollment_id),
    attendance_date: day + 'T00:00:00Z',
    status,
    remarks: remarks.trim() || null,
  }, 'Saving attendance for ' + row.name), row.name + ' is marked ' + status.toLowerCase() + ' on ' + shortDate(day) + '.')

  async function remove() {
    const sure = await confirmAction('Remove this record?', {
      body: row.name + ' will have no attendance for ' + shortDate(day) + '.',
      confirmLabel: 'Remove Record',
    })
    if (sure) run('remove', () => deleteItem('attendance', record.attendance_id), 'The record of ' + row.name + ' for ' + shortDate(day) + ' was removed.')
  }

  return (
    <Modal
      width={520}
      icon={PencilLine}
      title={row.name}
      sub={writeDate(day, LONG)}
      focus="mark-remarks"
      onClose={() => !busy && onClose()}
      footer={
        <>
          {record && <Button variant="danger" className="mr-auto" loading={busy === 'remove'} disabled={Boolean(busy)} onClick={remove}>Remove Record</Button>}
          <Button variant="ghost" disabled={Boolean(busy)} onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={busy === 'save'} disabled={Boolean(busy)} onClick={save}>Save</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink-2">That day they were</p>
          <StatusChips label={row.name} value={status} onChange={setStatus} disabled={Boolean(busy)} />
        </div>
        <Field id="mark-remarks" label="Remarks" optional>
          <input
            id="mark-remarks"
            className="field"
            maxLength={500}
            autoComplete="off"
            disabled={Boolean(busy)}
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && save()}
          />
        </Field>
        {problem && <p role="alert" className="text-[13px] font-medium text-rose-deep">{problem}</p>}
      </div>
    </Modal>
  )
}

/** Sets or corrects one day of one student. `target` is null or { row, day, record, shown }, where `shown` is the status to start with. */
export default function MarkDialog({ target, ...rest }) {
  return (
    <AnimatePresence>
      {target && <Mark key={target.row.enrollment_id + target.day} target={target} {...rest} />}
    </AnimatePresence>
  )
}
