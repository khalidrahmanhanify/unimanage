import { useMemo, useState } from 'react'
import { CalendarCheck, History as Clock, PencilLine } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { Button, Card, Empty, IconButton, Pick, Rise, Scroll, Search, Status } from '../../components/ui'
import { cx } from '../../lib/cx'
import { dayOf, localDate, writeDate } from '../../lib/localDate'
import { rowIn } from '../../lib/motion'
import { byId, formatDate, person } from '../../lib/records'
import { useMore } from '../../lib/useMore'

const statuses = ['Present', 'Late', 'Excused', 'Absent']

/** The marks with their student, the newest day first. */
function entriesOf(records, { enrollments, students }) {
  return records
    .map((record) => {
      const enrollment = byId(enrollments, 'enrollment_id', record.enrollment_id)
      const student = byId(students, 'student_id', enrollment.student_id)
      const name = student ? person(student) : 'Student #' + enrollment.student_id
      const day = dayOf(record.attendance_date)
      return {
        record, day, row: { ...enrollment, student, name },
        text: [name, formatDate(day), writeDate(day, { weekday: 'long', month: 'long', day: 'numeric' }), record.remarks].join(' ').toLowerCase(),
      }
    })
    .sort((a, b) => b.day.localeCompare(a.day) || a.row.name.localeCompare(b.row.name))
}

/** Every saved mark of the class, with a way to correct one. */
export default function History({ records, data, onDay, onCorrect }) {
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const entries = useMemo(() => entriesOf(records, data), [data, records])
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const list = entries.filter(({ record, text }) =>
    (status === 'all' || record.status === status) && words.every((word) => text.includes(word)))
  const { limit, end, more, restart } = useMore(list.length)
  if (!entries.length) {
    return (
      <Card>
        <Empty icon={Clock} title="No register is saved for this class yet" action={<Button variant="primary" onClick={() => onDay(localDate())}>Take Attendance</Button>}>
          Every saved mark is listed here.
        </Empty>
      </Card>
    )
  }
  return (
    <Card pad={false}>
      <Rise className="flex flex-wrap items-center gap-3 p-4">
        <Search label="Search by student, day or remark" placeholder="Student, day or remark" value={query} onChange={(text) => { setQuery(text); restart() }} />
        <div className="w-48 max-sm:w-full">
          <Pick
            look="pill" label="Status" value={status} onChange={(next) => { setStatus(next); restart() }}
            choices={[['all', 'Any status'], ...statuses.map((item) => [item, item, entries.filter(({ record }) => record.status === item).length.toLocaleString('en-US') + ' marks'])]}
          />
        </div>
        <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={list.length + ' marks'}><CalendarCheck size={15} />{list.length.toLocaleString('en-US')}</span>
      </Rise>
      {!list.length && (
        <Empty icon={Clock} title="No marks match" action={<Button onClick={() => { setQuery(''); setStatus('all') }}>Clear Search and Filters</Button>}>
          Try another name, day or status.
        </Empty>
      )}
      {list.length > 0 && (
        <Scroll kind="across">
          <div className="px-4 pb-4">
            <table className="table">
              <thead><tr><th>Student</th><th>Day</th><th>Status</th><th>Remarks</th><th><span className="sr-only">Correct</span></th></tr></thead>
              <tbody>
                {list.slice(0, limit).map(({ record, day, row }, index) => (
                  <motion.tr key={record.attendance_id} {...rowIn(index)}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar person={row.student} size={36} />
                        <Link to={'/students/' + row.student_id + '?tab=attendance'} className="font-semibold text-link hover:underline">{row.name}</Link>
                      </div>
                    </td>
                    <td><button type="button" className="num hover:text-link hover:underline" onClick={() => onDay(day)}>{formatDate(day, true)}</button></td>
                    <td><Status>{record.status}</Status></td>
                    <td className={cx('min-w-52 whitespace-normal text-ink-2', !record.remarks && 'text-ink-3')}>{record.remarks || '—'}</td>
                    <td className="right"><IconButton icon={PencilLine} size={32} label={'Correct ' + row.name} onClick={() => onCorrect(row, day, record)} /></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Scroll>
      )}
      {more && <div className="relative"><span ref={end} className="pointer-events-none absolute bottom-0 left-0 h-[900px] w-px" /></div>}
    </Card>
  )
}
