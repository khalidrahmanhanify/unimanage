import { useMemo, useState } from 'react'
import {
  Banknote, BookOpen, Building2, CalendarCheck, CalendarDays, CalendarRange, HandCoins, Hash, History, MapPin, Medal,
  Phone, Presentation, ReceiptText, TriangleAlert, UserCheck, UserPlus, Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import MonthGrid from '../../components/MonthGrid'
import Profile, { Details, EmailRow, PersonLink, VitalRow, Vitals } from '../../components/Profile'
import RecordDialogs from '../../components/RecordDialogs'
import {
  Button, Card, CountUp, Currency, Empty, IconTile, ListRow, MeterCard, Money, MonthPicker, Notice, Pill, Scroll, SectionTitle,
  Status,
} from '../../components/ui'
import {
  attendanceRate, averageMark, balances, classIndex, count, currentSemester, daysUntil, isOverdue, percent, recordsByEnrollment,
  standing,
} from '../../lib/campus'
import { ATTENDANCE_COLORS, ATTENDANCE_TONES, TONE_COLORS } from '../../lib/colors'
import { dayOf, localDate, shortDate, writeDate } from '../../lib/localDate'
import { attendanceLevel, byId, person } from '../../lib/records'
import { isCurrent } from '../../services/enrollments'
import FeeDialogs from '../finance/FeeDialogs'
import { results as resultsTable } from '../exams/sections'
import { students } from './section'

const needs = [
  'students', 'departments', 'enrollments', 'course-offerings', 'courses', 'semesters', 'teachers', 'attendance', 'exams',
  'exam-results', 'student-invoices', 'payments', 'fee-types', 'academic-years',
]

/** The classes of a student with everything known about them, the newest semester first. */
function studiesOf(row, data) {
  const classes = classIndex(data)
  const records = recordsByEnrollment(data.attendance)
  const semester = currentSemester(data.semesters)
  const all = data.enrollments
    .filter((item) => Number(item.student_id) === Number(row.student_id))
    .map((item) => ({
      ...item,
      its: classes.get(Number(item.offering_id)),
      days: records.get(Number(item.enrollment_id)) ?? [],
      marks: data['exam-results'].filter((mark) => Number(mark.enrollment_id) === Number(item.enrollment_id)),
    }))
    .filter((item) => item.its)
    .sort((a, b) => dayOf(b.its.semester?.start_date).localeCompare(dayOf(a.its.semester?.start_date)))
  const now = all.filter((item) => isCurrent(item) && item.its.semester === semester)
  return { all, now, earlier: all.filter((item) => !now.includes(item)), semester }
}

function Side({ row, data }) {
  const { now, semester } = studiesOf(row, data)
  const teachers = [...new Map(now.filter(({ its }) => its.teacher).map(({ its }) => [its.teacher.teacher_id, its])).values()]
  return (
    <>
      <Vitals title="Vitals">
        {row.phone && <VitalRow icon={Phone}><span className="num">{row.phone}</span></VitalRow>}
        {row.email && <EmailRow>{row.email}</EmailRow>}
        <VitalRow icon={Building2}>{byId(data.departments, 'department_id', row.department_id)?.department_name}</VitalRow>
        {row.address && <VitalRow icon={MapPin}>{row.address}</VitalRow>}
        <VitalRow icon={Hash}>{row.student_id}</VitalRow>
      </Vitals>
      {now.length > 0 && (
        <Vitals title="This Semester">
          <VitalRow icon={CalendarDays} note={count(now.reduce((sum, { its }) => sum + Number(its.course?.credit_hours ?? 0), 0), 'credit hour')}>
            {semester.semester_name}, {count(now.length, 'class', 'classes')}
          </VitalRow>
        </Vitals>
      )}
      {teachers.length > 0 && (
        <Vitals title="Teachers">
          {teachers.map((its) => (
            <PersonLink key={its.teacher.teacher_id} row={its.teacher} to={'/teachers/' + its.teacher.teacher_id} note={its.name} />
          ))}
        </Vitals>
      )}
    </>
  )
}

const EnrollButton = ({ row, ...look }) => (
  <Button icon={UserPlus} to={'/enrollments?student=' + row.student_id} {...look}>Enroll in a Class</Button>
)

function Personal({ row, data }) {
  const { now, semester } = studiesOf(row, data)
  return (
    <>
      {semester && row.student_status === 'Active' && !now.length && (
        <Notice tone="amber" className="flex-wrap" action={<EnrollButton row={row} size="sm" />}>
          {row.first_name} is not in a class in {semester.semester_name} yet.
        </Notice>
      )}
      <Details config={students} row={row} data={data} groups={['Personal', 'Contact', 'Studies']} />
    </>
  )
}

// ------------------------------------------------------------------ Classes
function Classes({ row, data }) {
  const { now, earlier, semester } = studiesOf(row, data)
  const level = attendanceLevel()
  return (
    <>
      <SectionTitle
        icon={Presentation}
        className="!mb-0"
        action={row.student_status === 'Active' && <EnrollButton row={row} variant="primary" />}
      >
        {semester ? semester.semester_name : 'Classes'}
      </SectionTitle>
      {now.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {now.map(({ enrollment_id, its, days }, index) => {
            const rate = attendanceRate(days)
            return (
              <MeterCard
                key={enrollment_id}
                index={index}
                icon={BookOpen}
                label={<Link className="hover:text-link hover:underline" to={'/enrollments?offering=' + its.offering_id}>{its.name}</Link>}
                share={rate ?? 0}
                color={TONE_COLORS[standing(rate, level).tone]}
                note={
                  <>
                    {days.length ? 'Present on ' + days.filter((day) => day.status === 'Present').length + ' of ' + count(days.length, 'day') : 'No attendance yet'}
                    <br />{[its.code, its.classroom].filter(Boolean).join(', ')}
                  </>
                }
              >
                {rate == null ? '—' : <><CountUp value={rate} />%</>}
              </MeterCard>
            )
          })}
        </div>
      ) : (
        <Card><Empty icon={Presentation} title="Not in a class this semester">Classes show up here after an enrollment.</Empty></Card>
      )}
      <Card>
        <SectionTitle icon={History}>Earlier Classes</SectionTitle>
        {!earlier.length && <p className="py-1 text-ink-3">Nothing yet.</p>}
        <ul>
          {earlier.map(({ enrollment_id, status, its, marks }) => {
            const mark = averageMark(marks, data.exams)
            return (
              <ListRow
                key={enrollment_id}
                mark={<Avatar person={its.teacher} size={40} />}
                title={its.name}
                note={[its.semester?.semester_name, its.code, its.teacher && person(its.teacher)].filter(Boolean).join(', ')}
                to={'/enrollments?offering=' + its.offering_id}
              >
                {mark != null && <span className="num text-[13px] font-semibold max-sm:hidden">{mark}%</span>}
                <Status>{status}</Status>
              </ListRow>
            )
          })}
        </ul>
      </Card>
    </>
  )
}

// ------------------------------------------------------------------ Attendance
const statuses = ['Present', 'Late', 'Excused', 'Absent']
const worstFirst = Object.keys(ATTENDANCE_TONES)

function Attendance({ row, data }) {
  const records = useMemo(
    () => studiesOf(row, data).all.flatMap(({ its, days }) => days.map((day) => ({ ...day, day: dayOf(day.attendance_date), code: its.code }))),
    [row, data],
  )
  const months = records.map(({ day }) => day.slice(0, 7)).sort()
  const [chosen, setChosen] = useState(null)
  const month = chosen ?? months.at(-1) ?? localDate().slice(0, 7)
  const shown = records.filter(({ day }) => day.startsWith(month))
  const entries = useMemo(() => {
    const days = new Map()
    for (const { attendance_id, day, status, code, remarks } of records) {
      if (!days.has(day)) days.set(day, [])
      days.get(day).push({ key: attendance_id, text: status, note: remarks ? code + ', ' + remarks : code, tone: ATTENDANCE_TONES[status] ?? 'grey' })
    }
    for (const list of days.values()) list.sort((a, b) => worstFirst.indexOf(a.text) - worstFirst.indexOf(b.text))
    return days
  }, [records])
  const rate = attendanceRate(shown)
  const tones = { Present: 'text-leaf-700', Late: 'text-amber-deep', Excused: 'text-sky-deep', Absent: 'text-rose-deep' }
  return (
    <>
      <SectionTitle icon={CalendarCheck} className="!mb-0">Attendance</SectionTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker value={month} onChange={setChosen} min={months[0]} max={localDate().slice(0, 7)} />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-2">
          {statuses.map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: ATTENDANCE_COLORS[status] }} />{status}
            </li>
          ))}
        </ul>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {statuses.map((status) => (
          <div key={status} className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-card px-4 py-3">
            <dt className="text-[12.5px] text-ink-2">{status}</dt>
            <dd className={'display text-2xl ' + tones[status]}><CountUp value={shown.filter((item) => item.status === status).length} duration={0.6} /></dd>
          </div>
        ))}
        <div className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-card px-4 py-3 max-sm:col-span-2">
          <dt className="text-[12.5px] text-ink-2">Attendance this month</dt>
          <dd className="display text-2xl text-ink">{rate == null ? '—' : <><CountUp value={rate} duration={0.6} />%</>}</dd>
        </div>
      </dl>
      <MonthGrid month={month} entries={entries} />
    </>
  )
}

// ------------------------------------------------------------------ Marks
function Marks({ row, data }) {
  const [at, setAt] = useState(null)
  const { all, now } = studiesOf(row, data)
  const list = all
    .flatMap(({ its, marks }) => marks.map((mark) => ({ ...mark, its, exam: byId(data.exams, 'exam_id', mark.exam_id) })))
    .filter(({ exam }) => exam)
    .sort((a, b) => dayOf(b.exam.exam_date).localeCompare(dayOf(a.exam.exam_date)))
  const passed = list.filter(({ obtained_marks, exam }) => Number(obtained_marks) >= Number(exam.passing_marks)).length
  const ids = new Set(now.map(({ offering_id }) => Number(offering_id)))
  const ahead = data.exams
    .filter((exam) => ids.has(Number(exam.offering_id)) && daysUntil(exam.exam_date) >= 0)
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date))
  const average = averageMark(list, data.exams)
  return (
    <>
      <SectionTitle icon={Medal} className="!mb-0">Marks</SectionTitle>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MeterCard index={0} icon={Medal} label="Average mark" share={average ?? 0} note={'Over ' + count(list.length, 'exam')}>
          {average == null ? '—' : <><CountUp value={average} />%</>}
        </MeterCard>
        <MeterCard index={1} icon={UserCheck} label="Exams passed" share={percent(passed, list.length) ?? 0} note={list.length - passed ? list.length - passed + ' not passed' : 'None failed'}>
          <CountUp value={passed} /> <span className="text-[16px] text-ink-3">of {list.length}</span>
        </MeterCard>
        <MeterCard index={2} icon={CalendarRange} label={ahead.length === 1 ? 'Exam ahead' : 'Exams ahead'} note={ahead.length ? 'Next: ' + ahead[0].exam_name + ', ' + shortDate(ahead[0].exam_date) : 'Nothing is scheduled'}>
          <CountUp value={ahead.length} />
        </MeterCard>
      </div>
      <Card pad={false}>
        {!list.length && <Empty icon={Medal} title="No marks yet">They show up here after an exam.</Empty>}
        {list.length > 0 && (
          <Scroll kind="across">
            <div className="p-4">
              <table className="table">
                <thead><tr><th>Exam</th><th>Class</th><th>Date</th><th className="right">Marks</th><th>Grade</th><th>Result</th></tr></thead>
                <tbody>
                  {list.map((mark) => (
                    <tr key={mark.result_id} className="cursor-pointer transition-colors hover:bg-mist" onClick={() => setAt({ id: mark.result_id })}>
                      <td><button type="button" className="text-left font-semibold text-link hover:underline">{mark.exam.exam_name}</button></td>
                      <td>{mark.its.name}<span className="block text-[12.5px] text-ink-3">{mark.its.semester?.semester_name}</span></td>
                      <td className="num whitespace-nowrap">{writeDate(mark.exam.exam_date)}</td>
                      <td className="right num whitespace-nowrap"><span className="font-semibold">{mark.obtained_marks}</span><span className="text-ink-3"> / {mark.exam.total_marks}</span></td>
                      <td className="font-semibold">{mark.grade}</td>
                      <td><Status>{Number(mark.obtained_marks) >= Number(mark.exam.passing_marks) ? 'Passed' : 'Failed'}</Status></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Scroll>
        )}
      </Card>
      <RecordDialogs config={resultsTable} data={data} at={at} onMove={setAt} />
    </>
  )
}

// ------------------------------------------------------------------ Fees
function Fees({ row, data }) {
  const [at, setAt] = useState(null)
  const owed = balances(data['student-invoices'], data.payments)
  const list = data['student-invoices']
    .filter((item) => Number(item.student_id) === Number(row.student_id))
    .map((item) => ({ ...item, owed: owed.get(Number(item.invoice_id)), fee: byId(data['fee-types'], 'fee_type_id', item.fee_type_id)?.fee_name ?? 'Fee' }))
    .sort((a, b) => b.due_date.localeCompare(a.due_date))
  const known = new Map(list.map((item) => [Number(item.invoice_id), item]))
  const paid = data.payments
    .filter((item) => known.has(Number(item.invoice_id)))
    .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.payment_id - a.payment_id)
  const open = list.filter((item) => item.owed > 0)
  const late = open.filter((item) => isOverdue(item))
  const total = (rows, key) => rows.reduce((sum, item) => sum + Number(item[key]), 0)
  const billed = total(list, 'amount')
  return (
    <>
      <SectionTitle
        icon={Wallet}
        className="!mb-0"
        action={open.length > 0 && (
          <Button variant="primary" icon={HandCoins} onClick={() => setAt({ payment: { preset: { invoice_id: open.at(-1).invoice_id } } })}>Record Payment</Button>
        )}
      >
        Fees
      </SectionTitle>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MeterCard index={0} icon={Wallet} label="Still owed" share={percent(total(open, 'owed'), billed) ?? 0} color={TONE_COLORS[open.length ? 'amber' : 'green']} note={open.length ? 'On ' + count(open.length, 'invoice') : 'Everything is paid'}>
          <Currency /><CountUp value={total(open, 'owed')} />
        </MeterCard>
        <MeterCard index={1} icon={Banknote} label="Paid" share={percent(total(paid, 'amount_paid'), billed) ?? 0} note={'In ' + count(paid.length, 'payment')}>
          <Currency /><CountUp value={total(paid, 'amount_paid')} />
        </MeterCard>
        <MeterCard index={2} icon={TriangleAlert} label="Past due" share={percent(total(late, 'owed'), billed) ?? 0} color={TONE_COLORS.rose} note={late.length ? 'Since ' + writeDate(late.at(-1).due_date) : 'No invoice is late'}>
          <Currency /><CountUp value={total(late, 'owed')} />
        </MeterCard>
      </div>
      <Card>
        <SectionTitle icon={ReceiptText}>Invoices</SectionTitle>
        {!list.length && <p className="py-1 text-ink-3">No invoice yet.</p>}
        <ul>
          {list.map((item) => (
            <ListRow
              key={item.invoice_id}
              mark={<IconTile icon={ReceiptText} />}
              title={item.fee}
              note={'Invoice #' + item.invoice_id + ', due ' + writeDate(item.due_date)}
              onOpen={() => setAt({ invoice: { id: item.invoice_id } })}
            >
              <Money value={item.amount} className="font-semibold max-sm:hidden" />
              {isOverdue(item) ? <Pill tone="rose" dot>Past due</Pill> : <Status>{item.status}</Status>}
            </ListRow>
          ))}
        </ul>
      </Card>
      <Card>
        <SectionTitle icon={History}>Payments</SectionTitle>
        {!paid.length && <p className="py-1 text-ink-3">Nothing has been paid yet.</p>}
        <ul>
          {paid.map((item) => (
            <ListRow
              key={item.payment_id}
              mark={<IconTile icon={Banknote} />}
              title={known.get(Number(item.invoice_id)).fee}
              note={writeDate(item.payment_date) + ', ' + item.payment_method}
              onOpen={() => setAt({ payment: { id: item.payment_id } })}
            >
              <Money value={item.amount_paid} className="font-semibold" />
            </ListRow>
          ))}
        </ul>
      </Card>
      <FeeDialogs data={data} at={at} onMove={setAt} />
    </>
  )
}

// ------------------------------------------------------------------ page
const tabs = [
  { value: 'personal', label: 'Personal', Show: Personal },
  { value: 'classes', label: 'Classes', Show: Classes },
  { value: 'attendance', label: 'Attendance', Show: Attendance },
  { value: 'marks', label: 'Marks', Show: Marks },
  { value: 'fees', label: 'Fees', Show: Fees },
]

export default function Student() {
  return (
    <Profile
      config={students}
      needs={needs}
      tabs={tabs}
      Side={Side}
      sub={(row, data) => 'Student, ' + (byId(data.departments, 'department_id', row.department_id)?.department_name ?? 'no department')}
      badge={(row) => row.student_status !== 'Active' && <Status>{row.student_status}</Status>}
      menu={(row) => [{ text: 'Enroll in a Class', icon: UserPlus, to: '/enrollments?student=' + row.student_id }]}
    />
  )
}
