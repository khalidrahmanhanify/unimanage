import { useCallback, useMemo, useState } from 'react'
import { CalendarDays, History as Clock, PieChart, Presentation, Table2 } from 'lucide-react'
import {
  Button, Card, DateField, DayStepper, Empty, LoadingRows, Page, PageHeader, Pick, Pill, Problem, Rise, Segmented, Swap,
} from '../../components/ui'
import { attendanceStatuses as statuses, classIndex, count, currentSemester } from '../../lib/campus'
import { confirmAction } from '../../lib/confirm'
import { refreshData, useCollections } from '../../lib/data'
import { dayOf, localDate, parseDate, shortDate } from '../../lib/localDate'
import { notify } from '../../lib/notify'
import { byId, person } from '../../lib/records'
import { useUnsaved } from '../../lib/unsaved'
import { useUrl } from '../../lib/useUrl'
import { classRows, isCurrent } from '../../services/enrollments'
import { saveItem } from '../../services/ords'
import AllDays from './AllDays'
import History from './History'
import MarkDialog from './MarkDialog'
import Register from './Register'
import Reports from './Reports'

const tabs = [
  { value: 'day', label: 'By Day', icon: CalendarDays },
  { value: 'days', label: 'All Days', icon: Table2 },
  { value: 'reports', label: 'Reports', icon: PieChart },
  { value: 'history', label: 'History', icon: Clock },
]

/** The classes to choose from: this semester's by name, then the earlier ones. */
function choicesOf(classes, semesters) {
  const now = currentSemester(semesters)
  const order = (row) => (row.semester === now ? 0 : 1)
  return [...classes.values()].sort((a, b) =>
    order(a) - order(b) || dayOf(b.semester?.start_date).localeCompare(dayOf(a.semester?.start_date)) || a.name.localeCompare(b.name))
}

function rosterOf(offering, { enrollments = [], students }) {
  return classRows(enrollments, offering?.offering_id)
    .filter(isCurrent)
    .map((row) => {
      const student = byId(students, 'student_id', row.student_id)
      return { ...row, student, name: student ? person(student) : 'Student #' + row.student_id }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Every saved mark of this class, also of students who left it since. */
function recordsOf(offering, { enrollments = [], attendance = [] }) {
  const ids = new Set(classRows(enrollments, offering?.offering_id).map((row) => Number(row.enrollment_id)))
  return attendance.filter((row) => ids.has(Number(row.enrollment_id)))
}

export default function Attendance() {
  const [params, change] = useUrl()
  const { data, ready, loading, error } = useCollections([
    'attendance', 'enrollments', 'students', 'course-offerings', 'courses', 'semesters', 'teachers',
  ])
  const today = localDate()
  const asked = params.get('day')
  const day = parseDate(asked) && asked <= today ? asked : today
  const [changes, setChanges] = useState({})
  const [saving, setSaving] = useState('')
  const [problem, setProblem] = useState('')
  const [correcting, setCorrecting] = useState(null)
  const tab = tabs.find(({ value }) => value === params.get('tab'))?.value ?? 'day'
  const dirty = Object.keys(changes).length > 0
  const busy = Boolean(saving)

  const classes = classIndex(data)
  const choices = useMemo(() => choicesOf(classes, data.semesters), [classes, data.semesters])
  const offering = classes.get(Number(params.get('offering'))) ?? choices[0]
  const roster = useMemo(() => rosterOf(offering, data), [data, offering])
  const records = useMemo(() => recordsOf(offering, data), [data, offering])
  const days = useMemo(() => new Set(records.map((row) => dayOf(row.attendance_date))), [records])
  const saved = useMemo(
    () => new Map(records.filter((row) => dayOf(row.attendance_date) === day).map((row) => [Number(row.enrollment_id), row])),
    [day, records],
  )
  const savedOf = (row) => saved.get(Number(row.enrollment_id))
  const statusOf = (row) => changes[row.enrollment_id] ?? savedOf(row)?.status ?? 'Absent'
  const waiting = roster.filter((row) => savedOf(row)?.status !== statusOf(row))

  const sure = useCallback(async () => {
    const yes = await confirmAction('Leave without saving?', {
      body: 'The marks you changed for ' + shortDate(day) + ' will be lost.',
      confirmLabel: 'Leave',
      cancelLabel: 'Keep Editing',
    })
    if (yes) setChanges({})
    return yes
  }, [day])
  useUnsaved(dirty ? sure : null)
  async function leave(values) {
    if (dirty && !(await sure())) return
    setProblem('')
    change(values)
  }
  const openDay = (next) => leave({ day: next === today ? null : next, tab: null })

  async function save() {
    const total = (status) => roster.filter((row) => statusOf(row) === status).length
    const agreed = await confirmAction('Save attendance for ' + shortDate(day) + '?', {
      confirmLabel: 'Save Attendance',
      tone: 'primary',
      body: offering.name + ': ' + statuses.map((status) => total(status) + ' ' + status.toLowerCase()).join(', ') + '.',
    })
    if (!agreed) return
    setProblem('')
    let done = 0
    try {
      for (const row of waiting) {
        setSaving('Saving ' + (done + 1) + ' of ' + waiting.length)
        const old = savedOf(row)
        await saveItem('attendance', old?.attendance_id, {
          enrollment_id: Number(row.enrollment_id),
          attendance_date: day + 'T00:00:00Z',
          status: statusOf(row),
          remarks: old?.remarks || null,
        }, 'Saving attendance for ' + row.name)
        done += 1
      }
      await refreshData()
      setChanges({})
      notify('Attendance for ' + shortDate(day) + ' is saved.\n' + offering.name + ', ' + count(roster.length, 'student'))
    } catch (failure) {
      // Read what did get saved, so that saving again sends only the rest.
      await refreshData()
      setProblem(failure.message + (done ? ' ' + done + ' of ' + waiting.length + ' marks are saved.' : '') + ' Save again to send the rest.')
    }
    setSaving('')
  }

  const enrollTo = '/enrollments' + (offering ? '?offering=' + offering.offering_id : '')
  const note = saving
    || (!saved.size && (dirty ? 'Not saved yet' : 'Not saved yet. Everyone starts as absent.'))
    || (waiting.length ? count(waiting.length, 'mark is', 'marks are') + ' not saved yet' : 'Every mark is saved')
  return (
    <Page>
      <PageHeader title="Attendance" sub="Mark a class, see who is falling behind, or look up a past day.">
        <Segmented id="attendance-tab" label="Attendance" value={tab} disabled={busy} onChange={(key) => change({ tab: key === 'day' ? null : key })} items={tabs} />
      </PageHeader>
      <Problem error={error} stale={ready} />
      {!ready && loading && <Card pad={false}><LoadingRows /></Card>}
      {ready && !offering && (
        <Card>
          <Empty icon={Presentation} title="There are no classes yet" action={<Button variant="primary" to="/course-offerings?new=1">Add Class</Button>}>
            A class needs a course, a teacher and a semester. Then its students can be marked.
          </Empty>
        </Card>
      )}
      {ready && offering && (
        <>
          <Rise className="mb-5 flex flex-wrap items-center gap-3">
            <div className="w-80 max-sm:w-full">
              <Pick
                search label="Class" disabled={busy} value={offering.offering_id}
                choices={choices.map((row) => [row.offering_id, row.name, [row.code, row.classroom, row.semester?.semester_name].filter(Boolean).join(', ')])}
                onChange={(id) => leave({ offering: id })}
              />
            </div>
            {tab === 'day' && (
              <>
                <DayStepper value={day} max={today} disabled={busy} onChange={openDay} />
                <div className="w-56 max-sm:w-full"><DateField label="Day" value={day} max={today} marked={days} disabled={busy} onChange={openDay} /></div>
                {roster.length > 0 && (saved.size
                  ? <Pill tone={waiting.length ? 'amber' : 'green'} dot>{waiting.length ? 'Changed' : 'Saved'}</Pill>
                  : <Pill tone="grey">No register yet</Pill>)}
              </>
            )}
          </Rise>
          <Swap id={tab + offering.offering_id + (tab === 'day' ? day : '')}>
            {tab === 'day' && (
              <Register
                roster={roster}
                records={records}
                statusOf={statusOf}
                savedOf={savedOf}
                changed={waiting.length}
                note={note}
                busy={busy}
                problem={problem}
                disabled={Boolean(error)}
                enrollTo={enrollTo}
                onMark={(rows, status) => setChanges({ ...changes, ...Object.fromEntries(rows.map((row) => [row.enrollment_id, status])) })}
                onCorrect={(row) => setCorrecting({ row, day, record: savedOf(row), shown: statusOf(row) })}
                onDiscard={dirty ? () => setChanges({}) : undefined}
                onSave={save}
              />
            )}
            {tab === 'days' && (
              <AllDays roster={roster} records={records} onDay={openDay} onCorrect={(row, on, record) => setCorrecting({ row, day: on, record })} />
            )}
            {tab === 'reports' && <Reports roster={roster} records={records} onDay={openDay} enrollTo={enrollTo} />}
            {tab === 'history' && <History records={records} data={data} onDay={openDay} onCorrect={(row, on, record) => setCorrecting({ row, day: on, record })} />}
          </Swap>
        </>
      )}
      <MarkDialog
        target={correcting}
        onClose={() => setCorrecting(null)}
        // What the dialog saved is no longer an open change.
        onSaved={(row) => setChanges(Object.fromEntries(Object.entries(changes).filter(([id]) => id !== String(row.enrollment_id))))}
      />
    </Page>
  )
}
