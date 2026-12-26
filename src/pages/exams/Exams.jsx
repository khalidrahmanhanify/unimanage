import { AlarmClock, CalendarDays, ClipboardCheck, ClipboardList, Medal } from 'lucide-react'
import Records from '../../components/Records'
import { Button, CountUp, MeterCard } from '../../components/ui'
import { averageMark, classIndex, count, currentSemester, daysUntil, percent, resultsByExam, waitsForMarks } from '../../lib/campus'
import { TONE_COLORS } from '../../lib/colors'
import { shortDate } from '../../lib/localDate'
import { byId } from '../../lib/records'
import ExamCalendar from './ExamCalendar'
import { exams, results } from './sections'

const sections = [
  exams,
  results,
  { key: 'calendar', title: 'Calendar', icon: CalendarDays, Page: ExamCalendar, adds: 'exams' },
]

/** How the exams of this semester are going. */
function ThisSemester({ data }) {
  const semester = currentSemester(data.semesters)
  const classes = classIndex(data)
  const all = data.exams.filter((row) => classes.get(Number(row.offering_id))?.semester === semester)
  if (!all.length) return null
  const ahead = all.filter((row) => daysUntil(row.exam_date) >= 0).sort((a, b) => a.exam_date.localeCompare(b.exam_date))
  const held = all.filter((row) => daysUntil(row.exam_date) < 0)
  const waiting = held.filter((row) => waitsForMarks(row, data))
  const marks = all.flatMap((row) => resultsByExam(data['exam-results']).get(Number(row.exam_id)) ?? [])
  const passed = marks.filter((row) => Number(row.obtained_marks) >= Number(byId(data.exams, 'exam_id', row.exam_id).passing_marks)).length
  const average = averageMark(marks, data.exams)
  const [next] = ahead
  const days = next && daysUntil(next.exam_date)
  return (
    <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MeterCard
        index={0}
        icon={AlarmClock}
        label={next ? 'Until ' + next.exam_name : 'Exams ahead'}
        note={next ? classes.get(Number(next.offering_id)).name + ', ' + shortDate(next.exam_date) : 'Nothing is scheduled.'}
        action={next && <Button size="sm" to={'/enrollments?offering=' + next.offering_id}>Open Class</Button>}
      >
        {!next ? 'None' : days === 0 ? 'Today' : <><CountUp value={days} /> {days === 1 ? 'Day' : 'Days'}</>}
      </MeterCard>
      <MeterCard index={1} icon={ClipboardList} label={'Exams held in ' + semester.semester_name} share={percent(held.length, all.length)} note={ahead.length ? count(ahead.length, 'exam') + ' to come' : 'All exams are over'}>
        <CountUp value={held.length} /> <span className="text-[16px] text-ink-3">of {all.length}</span>
      </MeterCard>
      <MeterCard
        index={2}
        icon={ClipboardCheck}
        label="Exams with marks"
        share={percent(held.length - waiting.length, held.length) ?? 0}
        color={waiting.length ? TONE_COLORS.amber : undefined}
        note={waiting.length ? count(waiting.length, 'exam') + ' without marks' : 'Nothing to catch up on'}
        action={waiting.length > 0 && <Button size="sm" to={'/exams?tab=exam-results&new=1&exam_id=' + waiting[0].exam_id}>Record Marks</Button>}
      >
        <CountUp value={held.length - waiting.length} /> <span className="text-[16px] text-ink-3">of {held.length}</span>
      </MeterCard>
      <MeterCard index={3} icon={Medal} label="Average mark" share={average ?? 0} note={marks.length ? percent(passed, marks.length) + '% of all results are a pass' : 'No marks yet'}>
        {average == null ? '—' : <><CountUp value={average} />%</>}
      </MeterCard>
    </div>
  )
}

export default function Exams() {
  return <Records title="Exams" text="Schedule an exam, then record the marks of the class." sections={sections} summary={ThisSemester} />
}
