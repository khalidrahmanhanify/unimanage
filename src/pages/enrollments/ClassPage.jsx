import { useState } from 'react'
import { AlarmClock, ArrowLeft, CalendarCheck, Medal, UserPlus, UserSearch, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import {
  Button, Card, CountUp, Empty, Menu, Meter, MeterCard, MoreButton, PageHeader, Pill, Rise, Scroll, Search, Segmented,
  Status,
} from '../../components/ui'
import {
  attendanceRate, averageMark, count, currentSemester, daysUntil, hasLeft, percent, recordsByEnrollment, resultsByExam,
  standing,
} from '../../lib/campus'
import { COLORS, TONE_COLORS } from '../../lib/colors'
import { cx } from '../../lib/cx'
import { dayOf, shortDate } from '../../lib/localDate'
import { rowIn } from '../../lib/motion'
import { attendanceLevel, byId, formatDate, person } from '../../lib/records'
import { useUrl } from '../../lib/useUrl'
import { classRows, isCurrent } from '../../services/enrollments'
import { rosterMenu } from './rosterMenu'

function Figures({ data, offering, roster, records }) {
  const days = new Set(records.map((row) => dayOf(row.attendance_date))).size
  const rate = attendanceRate(records)
  const level = attendanceLevel()
  const exams = data.exams.filter((row) => Number(row.offering_id) === Number(offering.offering_id))
  const [next] = exams.filter((row) => daysUntil(row.exam_date) >= 0).sort((a, b) => a.exam_date.localeCompare(b.exam_date))
  const marked = exams.map((row) => resultsByExam(data['exam-results']).get(Number(row.exam_id))).filter(Boolean)
  const average = averageMark(marked.flat(), data.exams)
  const seats = roster.length
  const left = Math.max(0, Number(offering.capacity) - seats)
  const until = next && daysUntil(next.exam_date)
  const running = offering.semester === currentSemester(data.semesters)
  return (
    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MeterCard index={0} icon={Users} label="Seats taken" share={percent(seats, Number(offering.capacity)) ?? 0} color={left ? undefined : COLORS.rose} note={left ? count(left, 'seat') + ' left' : 'Every seat is taken'}>
        <CountUp value={seats} /> <span className="text-[16px] text-ink-3">of {offering.capacity}</span>
      </MeterCard>
      <MeterCard
        index={1}
        icon={CalendarCheck}
        label="Attendance"
        share={rate ?? 0}
        color={TONE_COLORS[standing(rate, level).tone]}
        note={days ? count(days, 'register') + ' saved' : 'No register yet'}
        action={running && <Button size="sm" to={'/attendance?offering=' + offering.offering_id}>Take Attendance</Button>}
      >
        {rate == null ? '—' : <><CountUp value={rate} />%</>}
      </MeterCard>
      <MeterCard
        index={2}
        icon={Medal}
        label="Average mark"
        share={average ?? 0}
        note={exams.length ? marked.length + ' of ' + count(exams.length, 'exam') + ' marked' : 'No exams yet'}
        action={exams.length > 0 && <Button size="sm" to={'/exams?view=all&offering_id=' + offering.offering_id}>See Exams</Button>}
      >
        {average == null ? '—' : <><CountUp value={average} />%</>}
      </MeterCard>
      <MeterCard
        index={3}
        icon={AlarmClock}
        label={next ? 'Until ' + next.exam_name : 'Exams ahead'}
        note={next ? shortDate(next.exam_date) + ', ' + next.total_marks + ' marks' : 'Nothing is scheduled.'}
        action={running && !next && <Button size="sm" to={'/exams?new=1&offering_id=' + offering.offering_id}>Schedule Exam</Button>}
      >
        {!next ? 'None' : until === 0 ? 'Today' : <><CountUp value={until} /> {until === 1 ? 'Day' : 'Days'}</>}
      </MeterCard>
    </div>
  )
}

/** One class: how full it is, how it is going, and everyone on its roster. */
export default function ClassPage({ data, offering, fresh, onEnroll }) {
  const navigate = useNavigate()
  const [params, change] = useUrl()
  const [query, setQuery] = useState('')
  const level = attendanceLevel()
  const groups = recordsByEnrollment(data.attendance)
  const all = classRows(data.enrollments, offering.offering_id).map((row) => {
    const student = byId(data.students, 'student_id', row.student_id)
    return {
      ...row, student,
      name: student ? person(student) : 'Student #' + row.student_id,
      office: byId(data.departments, 'department_id', student?.department_id)?.department_name,
      days: groups.get(Number(row.enrollment_id)) ?? [],
    }
  })
  const roster = all.filter((row) => !hasLeft(row))
  const gone = all.length - roster.length
  const view = gone && params.get('view') === 'left' ? 'left' : 'in'
  const setView = (next) => change({ view: next === 'left' ? next : null })
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const visible = all
    .filter((row) => hasLeft(row) === (view === 'left'))
    .filter((row) => words.every((word) => [row.name, '#' + row.student_id, row.student?.email, row.office].join(' ').toLowerCase().includes(word)))
    .sort((a, b) => a.name.localeCompare(b.name))
  const { teacher, semester } = offering
  return (
    <>
      <PageHeader
        title={offering.name}
        sub={
          <>
            {offering.code}{offering.classroom && ' in ' + offering.classroom}{semester && ', ' + semester.semester_name}
            {teacher && <>, taught by <Link className="link" to={'/teachers/' + teacher.teacher_id}>{person(teacher)}</Link></>}
          </>
        }
      >
        <Button icon={ArrowLeft} to="/enrollments">All Classes</Button>
        <Button variant="primary" icon={UserPlus} onClick={onEnroll}>Enroll a Student</Button>
      </PageHeader>
      <Figures data={data} offering={offering} roster={roster} records={roster.flatMap((row) => row.days)} />
      <Card pad={false}>
        <Rise className="flex flex-wrap items-center gap-3 p-4">
          <Search label="Search the roster" value={query} onChange={setQuery} />
          <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={visible.length + ' students'}><Users size={15} />{visible.length}</span>
          {gone > 0 && (
            <div className="ml-auto max-md:ml-0">
              <Segmented
                id="roster" label="Which students" value={view} onChange={setView}
                items={[{ value: 'in', label: 'On the Roster' }, { value: 'left', label: 'Withdrawn', count: gone }]}
              />
            </div>
          )}
        </Rise>
        {visible.length > 0 && (
          <Scroll kind="across">
            <div className="px-4 pb-4">
              <table className="table">
                <thead><tr><th>Student</th><th>Phone</th><th>Enrolled</th><th>Attendance</th><th>Standing</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {visible.map((row, index) => {
                    const rate = attendanceRate(row.days)
                    const { label, tone } = standing(rate, level)
                    return (
                      <motion.tr
                        key={row.enrollment_id}
                        {...rowIn(index)}
                        onClick={() => navigate('/students/' + row.student_id)}
                        className={cx('cursor-pointer transition-colors hover:bg-mist', fresh === row.enrollment_id && 'animate-fresh')}
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <Avatar person={row.student} size={40} />
                            <div className="min-w-0">
                              <Link to={'/students/' + row.student_id} onClick={(event) => event.stopPropagation()} className="font-semibold text-link hover:underline">{row.name}</Link>
                              <p className="truncate text-[13px] text-ink-2">{row.office ?? '#' + row.student_id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="num text-ink-2">{row.student?.phone || '—'}</td>
                        <td className="num">{formatDate(row.enrollment_date)}</td>
                        <td>
                          <span className="flex min-w-36 items-center gap-3">
                            <Meter className="flex-1" value={rate ?? 0} color={TONE_COLORS[tone]} />
                            <span className="num w-10 text-right font-semibold">{rate == null ? '—' : rate + '%'}</span>
                          </span>
                        </td>
                        <td>{isCurrent(row) ? <Pill tone={tone} dot={tone !== 'grey'}>{label}</Pill> : <Status>{row.status}</Status>}</td>
                        <td className="right" onClick={(event) => event.stopPropagation()}>
                          <Menu trigger={<MoreButton label={'Actions for ' + row.name} />} items={rosterMenu(row)} />
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Scroll>
        )}
        {!visible.length && (all.length ? (
          <Empty icon={UserSearch} title="No students match" action={<Button onClick={() => { setQuery(''); setView('in') }}>Show the Whole Roster</Button>} />
        ) : (
          <Empty icon={Users} title="Nobody is enrolled yet" action={<Button variant="primary" onClick={onEnroll}>Enroll a Student</Button>}>
            Add the first student to this class.
          </Empty>
        ))}
      </Card>
    </>
  )
}
