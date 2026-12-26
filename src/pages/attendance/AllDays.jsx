import { useMemo } from 'react'
import { CalendarCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { Button, Card, Empty, Rise, Scroll } from '../../components/ui'
import { attendanceRate, count } from '../../lib/campus'
import { ATTENDANCE_COLORS } from '../../lib/colors'
import { cx } from '../../lib/cx'
import { dayOf, localDate, shortDate, writeDate } from '../../lib/localDate'
import { attendanceLevel } from '../../lib/records'

const statuses = ['Present', 'Late', 'Excused', 'Absent']

/** Every register of the class side by side: a row per student, a column per day, a square per mark. */
export default function AllDays({ roster, records, onDay, onCorrect }) {
  const level = attendanceLevel()
  const { days, months, marks } = useMemo(() => {
    const all = [...new Set(records.map((row) => dayOf(row.attendance_date)))].sort()
    const spans = new Map()
    for (const day of all) spans.set(day.slice(0, 7), (spans.get(day.slice(0, 7)) ?? 0) + 1)
    return {
      days: all,
      months: [...spans],
      marks: new Map(records.map((row) => [Number(row.enrollment_id) + ' ' + dayOf(row.attendance_date), row])),
    }
  }, [records])
  if (!days.length || !roster.length) {
    return (
      <Card>
        <Empty icon={CalendarCheck} title="No register is saved for this class yet" action={<Button variant="primary" onClick={() => onDay(localDate())}>Take Attendance</Button>}>
          Every saved day adds a column here.
        </Empty>
      </Card>
    )
  }
  const total = 'pb-2 pl-3 text-right align-bottom font-semibold text-ink-2'
  return (
    <div className="grid grid-cols-1 gap-4">
      <Rise className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-2">{count(days.length, 'register')}, {writeDate(days[0])} to {writeDate(days.at(-1))}. Click a mark to correct it, or a date to open that day.</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-2">
          {statuses.map((status) => <li key={status} className="flex items-center gap-1.5"><span className="size-3 rounded-[4px]" style={{ background: ATTENDANCE_COLORS[status] }} />{status}</li>)}
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-[4px] border border-dashed border-edge-2" />No record</li>
        </ul>
      </Rise>
      <Card pad={false}>
        <Scroll kind="across">
          <div className="p-4">
            <table className="w-full border-separate border-spacing-0 text-[12.5px]">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card" />
                  {months.map(([month, length], index) => (
                    <th key={month} colSpan={length} className={cx('pb-1 text-left text-[13px] font-semibold text-leaf-700', index > 0 && 'pl-2')}>{writeDate(month, { month: 'short' })}</th>
                  ))}
                  <th colSpan={6} />
                </tr>
                <tr>
                  <th className="sticky left-0 z-10 min-w-52 bg-card pb-2 text-left align-bottom text-[13px] font-semibold text-ink-2">{count(roster.length, 'student')}</th>
                  {days.map((day, index) => (
                    <th key={day} className={cx('pb-2 font-medium text-ink-2', index > 0 && days[index - 1].slice(0, 7) !== day.slice(0, 7) && 'pl-2')}>
                      <button type="button" title={'Open ' + shortDate(day)} onClick={() => onDay(day)} className="num w-7 rounded-md py-0.5 text-center transition-colors hover:bg-fog hover:text-ink">
                        <span className="block text-[10.5px] leading-none text-ink-3">{writeDate(day, { weekday: 'narrow' })}</span>{Number(day.slice(8))}
                      </button>
                    </th>
                  ))}
                  <th className="w-full" />
                  {statuses.map((status) => <th key={status} className={total}>{status}</th>)}
                  <th className={total}>Share</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((row, line) => {
                  const own = days.map((day) => marks.get(Number(row.enrollment_id) + ' ' + day))
                  const known = own.filter(Boolean)
                  const rate = attendanceRate(known)
                  return (
                    <motion.tr key={row.enrollment_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(line * 0.012, 0.3) }} className="group">
                      <td className="sticky left-0 z-10 rounded-l-lg bg-card py-0.5 pr-3 group-hover:bg-mist">
                        <Link to={'/students/' + row.student_id + '?tab=attendance'} className="flex items-center gap-2.5">
                          <Avatar person={row.student} size={26} />
                          <span className="truncate text-[13px] font-medium hover:text-link">{row.name}</span>
                        </Link>
                      </td>
                      {days.map((day, index) => {
                        const record = own[index]
                        return (
                          <td key={day} className={cx('p-[2px] group-hover:bg-mist', index > 0 && days[index - 1].slice(0, 7) !== day.slice(0, 7) && 'pl-[10px]')}>
                            <button
                              type="button"
                              title={row.name + ', ' + shortDate(day) + ': ' + (record?.status ?? 'No record')}
                              aria-label={row.name + ', ' + shortDate(day) + ': ' + (record?.status ?? 'No record')}
                              onClick={() => onCorrect(row, day, record)}
                              className={cx('block size-6 rounded-[6px] transition-transform hover:scale-125 hover:shadow-card', !record && 'border border-dashed border-edge-2')}
                              style={record ? { background: ATTENDANCE_COLORS[record.status] } : undefined}
                            />
                          </td>
                        )
                      })}
                      <td className="group-hover:bg-mist" />
                      {statuses.map((status) => {
                        const number = known.filter((item) => item.status === status).length
                        const tone = status === 'Late' ? 'text-amber-deep' : status === 'Absent' ? 'text-rose-deep' : 'text-ink'
                        return <td key={status} className={cx('num pl-3 text-right group-hover:bg-mist', number ? 'font-semibold ' + tone : 'text-ink-3')}>{number}</td>
                      })}
                      <td className={cx('num rounded-r-lg pr-1 pl-3 text-right font-semibold group-hover:bg-mist', rate != null && rate < level ? 'text-rose-deep' : 'text-leaf-700')}>
                        {rate == null ? '—' : rate + '%'}
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Scroll>
      </Card>
    </div>
  )
}
