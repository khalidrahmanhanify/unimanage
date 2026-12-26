import { CircleCheck, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { removeRecord } from '../../lib/changes'
import { confirmAction } from '../../lib/confirm'
import { queryClient, refreshData } from '../../lib/data'
import { notify } from '../../lib/notify'
import { isCurrent } from '../../services/enrollments'
import { saveItem } from '../../services/ords'

const enrollments = {
  endpoint: 'enrollments',
  id: 'enrollment_id',
  singular: 'enrollment',
  columns: [{ key: 'name', label: 'Student', value: (row) => row.name }],
  called: (name) => 'the enrollment of ' + name,
}

/** Gives an enrollment another status. Its date, attendance and marks stay as they are. */
async function move(row, status, message) {
  const { enrollment_id, student_id, offering_id, enrollment_date } = row
  try {
    await saveItem('enrollments', enrollment_id, { student_id, offering_id, enrollment_date, status })
  } catch (error) {
    notify('Could not change the enrollment of ' + row.name + '.\n' + error.reason)
    return
  }
  queryClient.setQueryData(['enrollments'], (rows = []) =>
    rows.map((item) => (item.enrollment_id === enrollment_id ? { ...item, status } : item)))
  refreshData()
  notify(row.name + message)
}

async function withdraw(row) {
  const sure = await confirmAction('Withdraw ' + row.name + '?', {
    body: 'The seat becomes free. Attendance and marks stay on record.',
    confirmLabel: 'Withdraw',
  })
  if (sure) await move(row, 'Withdrawn', ' has withdrawn from the class.')
}

/** What can be done with one student on a roster, as items of a menu. */
export const rosterMenu = (row) => [
  ...(isCurrent(row)
    ? [
      { text: 'Mark as Completed', icon: CircleCheck, onSelect: () => move(row, 'Completed', ' has completed the class.') },
      { text: 'Withdraw', icon: UserMinus, onSelect: () => withdraw(row) },
    ]
    : [{ text: 'Enroll Again', icon: UserPlus, onSelect: () => move(row, 'Enrolled', ' is enrolled again.') }]),
  null,
  { text: 'Delete', icon: Trash2, danger: true, onSelect: () => removeRecord(enrollments, row) },
]
