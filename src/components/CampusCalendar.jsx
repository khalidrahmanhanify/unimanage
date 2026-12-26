import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router-dom'
import { classIndex, count, daysUntil } from '../lib/campus'
import { useCollections } from '../lib/data'
import { dayOf, localDate, parseDate, shortDate } from '../lib/localDate'
import { Calendar, IconButton, Scroll } from './ui'

function ExamDays({ close }) {
  const [day, setDay] = useState(() => localDate())
  const { data } = useCollections(['exams', 'course-offerings', 'courses', 'semesters', 'teachers'])
  const exams = data.exams ?? []
  const classes = classIndex(data)
  const held = exams.filter((exam) => dayOf(exam.exam_date) === day)
  const next = exams
    .filter((exam) => dayOf(exam.exam_date) > day)
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date))[0]
  return (
    <>
      <Calendar
        autoFocus
        defaultMonth={parseDate(day)}
        selected={parseDate(day)}
        onSelect={(date) => date && setDay(localDate(date))}
        marked={new Set(exams.map((exam) => dayOf(exam.exam_date)))}
      />
      <div className="mt-2 border-t border-line px-1 pt-3">
        <p className="display text-base text-leaf-700">{day === localDate() ? 'Today' : shortDate(day)}</p>
        {held.length ? (
          <Scroll kind="list" className="-mx-1 mt-1 max-h-44">
            {held.map((exam) => (
              <Link key={exam.exam_id} to={'/exams?record=' + exam.exam_id} onClick={close} className="block rounded-lg px-2 py-1.5 hover:bg-mist">
                <span className="font-semibold text-link">{exam.exam_name}</span>
                <span className="block text-[12.5px] text-ink-2">{classes.get(Number(exam.offering_id))?.name}</span>
              </Link>
            ))}
          </Scroll>
        ) : (
          <p className="mt-1 max-w-64 text-[13px] text-ink-2">
            No exams.{next && ' The next one is ' + shortDate(next.exam_date) + ', ' + count(daysUntil(next.exam_date, day), 'day') + ' later.'}
          </p>
        )}
      </div>
    </>
  )
}

/** A calendar in the top bar with a dot on every exam day. */
export default function CampusCalendar() {
  const [open, setOpen] = useState(false)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild><IconButton icon={CalendarDays} label="Exam calendar" size={40} /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={10} collisionPadding={12} aria-label="Exam calendar" className="popover p-3">
          <ExamDays close={() => setOpen(false)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
