import { useState } from 'react'
import { AlarmClock, CalendarCheck, DoorOpen, PencilLine, Save, UserRoundCheck, UserRoundX, UserSearch, Users } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { Button, Card, CountUp, Empty, IconButton, IconTile, Meter, Notice, Pick, Rise, Search } from '../../components/ui'
import { attendanceRate, recordsByEnrollment, standing } from '../../lib/campus'
import { TONE_COLORS } from '../../lib/colors'
import { rowIn } from '../../lib/motion'
import { attendanceLevel } from '../../lib/records'
import StatusChips from './StatusChips'

const tiles = [['Present', UserRoundCheck], ['Late', AlarmClock], ['Excused', DoorOpen], ['Absent', UserRoundX]]
const everybody = ['all', 'Everybody']
const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_180px_auto_32px]'

/** The class on one day: a line per student with the four choices, and the bar that saves them. */
export default function Register({ roster, records, statusOf, savedOf, changed, note, busy, problem, disabled, enrollTo, onMark, onCorrect, onDiscard, onSave }) {
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState('all')
  const level = attendanceLevel()
  const soFar = recordsByEnrollment(records)
  const marked = roster.map((row) => ({ status: statusOf(row) }))
  const rate = attendanceRate(marked)
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const visible = roster.filter((row) =>
    (only === 'all' || statusOf(row) === only) &&
    words.every((word) => (row.name + ' #' + row.student_id + ' ' + row.student?.email).toLowerCase().includes(word)))

  if (!roster.length) {
    return (
      <Card>
        <Empty icon={Users} title="Nobody is enrolled in this class" action={<Button variant="primary" to={enrollTo}>Enroll a Student</Button>}>
          The register lists the students of the class.
        </Empty>
      </Card>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {tiles.map(([status, icon]) => (
          <Rise key={status} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3.5 shadow-card">
            <IconTile icon={icon} size={40} className="md:max-lg:hidden" />
            <div>
              <p className="display text-2xl text-leaf-700"><CountUp value={marked.filter((row) => row.status === status).length} duration={0.6} /></p>
              <p className="text-[12.5px] text-ink-2">{status}</p>
            </div>
          </Rise>
        ))}
        <Rise className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3.5 shadow-card max-md:col-span-2">
          <IconTile icon={CalendarCheck} size={40} className="md:max-lg:hidden" />
          <div>
            <p className="display text-2xl text-leaf-700"><CountUp value={rate} duration={0.6} />%</p>
            <p className="text-[12.5px] text-ink-2">Attendance</p>
          </div>
        </Rise>
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Search label="Search by name" value={query} onChange={setQuery} className="w-60 max-sm:w-full" />
          <div className="w-48 max-sm:w-full">
            <Pick look="pill" label="Status" value={only} onChange={setOnly} choices={[everybody, ...tiles.map(([status]) => [status, status])]} />
          </div>
          <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={visible.length + ' students'}><Users size={15} />{visible.length}</span>
          <div className="ml-auto flex gap-2 max-sm:ml-0">
            {['Present', 'Absent'].map((status) => (
              <Button key={status} size="sm" disabled={busy || disabled} onClick={() => onMark(roster, status)}>All {status}</Button>
            ))}
          </div>
        </div>
        <div className="px-4 pb-2">
          <div className={COLUMNS + ' rounded-xl bg-mist px-3.5 py-2.5 text-[13px] font-semibold text-ink-2 max-lg:hidden'}>
            <span>Name</span><span>Attendance so far</span><span className="w-[368px]">Status</span><span />
          </div>
          <ul>
            {visible.map((row, index) => {
              const own = attendanceRate(soFar.get(Number(row.enrollment_id)) ?? [])
              const record = savedOf(row)
              return (
                <motion.li key={row.enrollment_id} {...rowIn(index)} className={COLUMNS + ' border-b border-line px-3.5 py-3 last:border-0'}>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar person={row.student} size={36} />
                    <div className="min-w-0">
                      <Link to={'/students/' + row.student_id + '?tab=attendance'} className="font-semibold text-link hover:underline">{row.name}</Link>
                      <p className="truncate text-[12.5px] text-ink-2">{record?.remarks || 'Student #' + row.student_id}</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-3 max-lg:hidden">
                    <Meter className="flex-1" value={own ?? 0} color={TONE_COLORS[standing(own, level).tone]} />
                    <span className="num w-10 text-right text-[13px] text-ink-2">{own == null ? '—' : own + '%'}</span>
                  </span>
                  <span className="max-lg:order-last max-lg:col-span-2 lg:w-[368px]">
                    <StatusChips small label={row.name} value={statusOf(row)} disabled={busy || disabled} onChange={(status) => onMark([row], status)} />
                  </span>
                  <IconButton icon={PencilLine} size={32} label={'Remarks for ' + row.name} disabled={busy || disabled} onClick={() => onCorrect(row)} />
                </motion.li>
              )
            })}
          </ul>
          {!visible.length && (
            <Empty icon={UserSearch} title="Nobody to show" action={<Button onClick={() => { setQuery(''); setOnly('all') }}>Show Everybody</Button>}>
              Try another name or status.
            </Empty>
          )}
        </div>
        <footer className="sticky bottom-0 z-10 rounded-b-2xl border-t border-line bg-card/95 px-5 py-4 backdrop-blur-sm">
          <AnimatePresence initial={false}>
            {problem && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <Notice tone="rose" role="alert" className="mb-3">{problem}</Notice>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="mr-auto text-[13px] text-ink-2" role="status">{note}</p>
            {onDiscard && <Button variant="ghost" disabled={busy} onClick={onDiscard}>Discard</Button>}
            <Button variant="primary" icon={Save} loading={busy} disabled={disabled || !changed} onClick={onSave}>Save Attendance</Button>
          </div>
        </footer>
      </Card>
    </div>
  )
}
