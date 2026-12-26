import { useState } from 'react'
import {
  Banknote, BookOpen, CalendarCheck, CalendarDays, CalendarRange, ChartPie, CheckCheck, CircleDollarSign, ClipboardCheck,
  ClipboardList, GraduationCap, Medal, Presentation, TrendingUp, UserRoundPlus, UserRoundX, Users,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { Donut, Legend, Ring, TrendChart } from '../components/charts'
import {
  Button, Card, CardTitle, CountUp, Empty, IconButton, IconTile, ListRow, Money, Page, Pick, Pill, Problem, Rise, Segmented,
  Skeleton, StatTile, Swap,
} from '../components/ui'
import { attentionIcons, waitingIn } from '../lib/attention'
import {
  attendanceRate, averageMark, balances, classIndex, count, currentSemester, daysUntil, inWords, isOverdue, percent,
  recentClassDays, recordsByEnrollment,
} from '../lib/campus'
import { CHART_COLORS, COLORS } from '../lib/colors'
import { useCollections } from '../lib/data'
import { addMonths, dayOf, localDate, shortDate, writeDate } from '../lib/localDate'
import { spring } from '../lib/motion'
import { attendanceLevel, byId, compact, currency, person, universityName } from '../lib/records'
import { isCurrent } from '../services/enrollments'

const sources = [
  'students', 'teachers', 'departments', 'courses', 'course-offerings', 'semesters', 'enrollments', 'attendance',
  'exams', 'exam-results', 'student-invoices', 'payments', 'fee-types',
]

function greeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
}

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0)

function Opening() {
  return (
    <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-5" role="status" aria-label="Loading">
      <div className="flex items-center gap-5">
        <Skeleton className="size-[88px] !rounded-3xl" />
        <div><Skeleton className="mb-2 h-9 w-56" /><Skeleton className="h-4 w-36" /></div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Skeleton className="h-[440px] !rounded-2xl" />
        <Skeleton className="h-[440px] !rounded-2xl" />
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ left column
function NowCard({ rate, mark }) {
  const figures = [
    ['Attendance', CalendarCheck, rate, 'of students present', '/attendance?tab=reports'],
    ['Average mark', Medal, mark, 'over all exams', '/exams?tab=exam-results'],
  ]
  return (
    <Card>
      <CardTitle icon={TrendingUp}>This Semester</CardTitle>
      <div className="grid grid-cols-2 gap-2 pt-1 pb-5">
        {figures.map(([label, Icon, value, note, to]) => (
          <Link key={label} to={to} className="group rounded-2xl py-2 text-center transition-colors hover:bg-mist">
            <span className="text-[13px] text-ink-2">{label}</span>
            <span className="display mt-1 flex items-center justify-center gap-2 text-[30px] text-leaf-700">
              <Icon size={22} strokeWidth={2.2} className="transition-transform group-hover:-rotate-12" />
              <span>{value == null ? '—' : <><CountUp value={value} />%</>}</span>
            </span>
            <span className="text-[12.5px] text-ink-3">{note}</span>
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-2.5">
        <Button icon={CalendarCheck} grow to="/attendance">Take Attendance</Button>
        <IconButton icon={ChartPie} label="Attendance reports" tone="outline" size={40} to="/attendance?tab=reports" />
      </div>
    </Card>
  )
}

function SemesterCard({ semester }) {
  if (!semester) {
    return (
      <Card>
        <CardTitle icon={CalendarRange}>Semester</CardTitle>
        <p className="mb-4 text-ink-2">No semester has been added yet.</p>
        <Button variant="primary" full to="/academic-years?tab=semesters&new=1">Add Semester</Button>
      </Card>
    )
  }
  const total = daysUntil(semester.end_date, dayOf(semester.start_date))
  const left = daysUntil(semester.end_date)
  const running = left >= 0 && left <= total
  return (
    <Card>
      <CardTitle icon={CalendarRange} action={<Pill tone={running ? 'green' : 'grey'} dot>{running ? 'Running' : left < 0 ? 'Finished' : 'Not started'}</Pill>}>
        {semester.semester_name}
      </CardTitle>
      <div className="flex items-center gap-5">
        <Ring value={(total - left) / total} size={112} stroke={10}>
          <div>
            <p className="display text-[26px] leading-none text-leaf-700"><CountUp value={Math.max(0, left)} /></p>
            <p className="mt-1 text-[11.5px] text-ink-3">{left === 1 ? 'day left' : 'days left'}</p>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13.5px]">
            <dt className="text-ink-2">Starts</dt><dd className="font-semibold">{writeDate(semester.start_date)}</dd>
            <dt className="text-ink-2">Ends</dt><dd className="font-semibold">{writeDate(semester.end_date)}</dd>
          </dl>
          <Button full className="mt-3.5" icon={CalendarRange} to="/academic-years?tab=semesters">Semesters</Button>
        </div>
      </div>
    </Card>
  )
}

// ------------------------------------------------------------------ the card with tabs
function Feed({ data, items, exams, classes }) {
  const [tab, setTab] = useState(items.length ? 'todo' : 'exams')
  const latest = [...data.payments]
    .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.payment_id - a.payment_id)
    .slice(0, 6)
  const all = { exams: ['/exams', 'See all'], payments: ['/finance?tab=payments', 'See all'] }[tab]
  return (
    <Card className="flex min-h-[420px] flex-col">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="home-feed"
          label="What to show"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'todo', label: 'To Do', icon: ClipboardCheck, count: items.length },
            { value: 'exams', label: 'Next Exams', icon: CalendarDays, count: exams.length },
            { value: 'payments', label: 'Payments', icon: Banknote },
          ]}
        />
        {all && <Link to={all[0]} className="text-[13px] font-semibold text-link hover:underline">{all[1]}</Link>}
      </div>

      <Swap id={tab} className="flex-1">
        {tab === 'todo' && (items.length ? (
          <ul>
            {items.map((item) => (
              <li key={item.title} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-b border-line py-4 last:border-0">
                <IconTile icon={attentionIcons[item.kind]} tone={item.tone} size={44} />
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-[13px] text-ink-2">{item.text}</p>
                </div>
                <Button size="sm" variant="primary" to={item.to} className="max-sm:ml-[58px]">{item.action}</Button>
              </li>
            ))}
          </ul>
        ) : <Empty icon={CheckCheck} title="Nothing is waiting">Fees, marks and attendance are all in order.</Empty>)}

        {tab === 'exams' && (exams.length ? (
          <ul>
            {exams.slice(0, 6).map((exam) => {
              const its = classes.get(Number(exam.offering_id))
              const days = daysUntil(exam.exam_date)
              return (
                <ListRow
                  key={exam.exam_id}
                  mark={<IconTile icon={ClipboardList} size={40} />}
                  title={exam.exam_name}
                  note={[its?.name, its?.teacher && person(its.teacher)].filter(Boolean).join(', ')}
                  to={'/exams?record=' + exam.exam_id}
                >
                  <div className="text-right max-sm:hidden">
                    <p className="text-[13.5px] font-medium">{shortDate(exam.exam_date)}</p>
                    <p className="text-[12.5px] text-ink-3">{its?.classroom || 'No room yet'}</p>
                  </div>
                  <Pill tone={days <= 1 ? 'rose' : days <= 3 ? 'amber' : 'grey'}>{inWords(days)}</Pill>
                </ListRow>
              )
            })}
          </ul>
        ) : (
          <Empty icon={ClipboardList} title="No exam is scheduled" action={<Button variant="primary" to="/exams?new=1">Schedule Exam</Button>}>
            Exams of every class show up here, the next one first.
          </Empty>
        ))}

        {tab === 'payments' && (latest.length ? (
          <ul>
            {latest.map((row) => {
              const invoice = byId(data['student-invoices'], 'invoice_id', row.invoice_id)
              const student = byId(data.students, 'student_id', invoice?.student_id)
              return (
                <ListRow
                  key={row.payment_id}
                  mark={<Avatar person={student} size={40} />}
                  title={student ? person(student) : 'Invoice #' + row.invoice_id}
                  note={byId(data['fee-types'], 'fee_type_id', invoice?.fee_type_id)?.fee_name}
                  to={student && '/students/' + student.student_id + '?tab=fees'}
                >
                  <div className="text-right">
                    <Money value={row.amount_paid} className="font-semibold" />
                    <p className="text-[12.5px] text-ink-3">{shortDate(row.payment_date)}</p>
                  </div>
                  <span className="w-28 text-right max-sm:hidden"><Pill>{row.payment_method}</Pill></span>
                </ListRow>
              )
            })}
          </ul>
        ) : <Empty icon={Banknote} title="No payments yet">Payments of student invoices show up here.</Empty>)}
      </Swap>
    </Card>
  )
}

// ------------------------------------------------------------------ further down
function NewStudents({ data }) {
  const newest = [...data.students].sort((a, b) => b.student_id - a.student_id).slice(0, 8)
  if (!newest.length) return null
  return (
    <Card>
      <CardTitle icon={UserRoundPlus} action={<Link to="/students" className="text-[13px] font-semibold text-link hover:underline">All students</Link>}>
        Newest Students
      </CardTitle>
      <div className="flex flex-wrap justify-between gap-x-2 gap-y-5 pb-1 max-md:justify-start">
        {newest.map((row, index) => (
          <motion.div key={row.student_id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.25 + index * 0.05 }}>
            <Link to={'/students/' + row.student_id} className="group flex w-[132px] flex-col items-center text-center">
              <motion.span whileHover={{ y: -5, rotate: -2 }} transition={spring}><Avatar person={row} size={76} /></motion.span>
              <span className="mt-2.5 text-[13.5px] font-semibold group-hover:text-link">{person(row)}</span>
              <span className="text-[12px] leading-tight text-ink-3">{byId(data.departments, 'department_id', row.department_id)?.department_name}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </Card>
  )
}

function Trend({ data }) {
  const [kind, setKind] = useState('attendance')
  const month = localDate().slice(0, 7)
  const attendance = kind === 'attendance'
  let rows, chart
  if (attendance) {
    rows = recentClassDays(data.attendance, 10).map((day) => ({ ...day, x: shortDate(day.date, { weekday: false }) }))
    const lowest = Math.min(100, ...rows.map((row) => row.rate))
    chart = {
      yKey: 'rate',
      label: 'Present',
      color: COLORS.leaf,
      format: (value) => value + '%',
      domain: [Math.max(0, Math.floor((lowest - 10) / 10) * 10), 100],
      title: (row) => shortDate(row?.date),
      note: (row) => row.present + ' of ' + row.total + ' students',
    }
  } else {
    rows = Array.from({ length: 8 }, (_, index) => addMonths(month, index - 7)).map((key) => ({
      x: writeDate(key, { month: 'short' }),
      key,
      paid: sum(data.payments.filter((row) => row.payment_date.startsWith(key)), 'amount_paid'),
    }))
    chart = {
      yKey: 'paid',
      label: 'Received',
      color: COLORS.sky,
      format: compact,
      title: (row) => writeDate(row?.key, { month: 'long', year: 'numeric' }),
    }
  }
  return (
    <Card>
      <CardTitle icon={TrendingUp}>Over Time</CardTitle>
      <Pick
        label="What to show"
        value={kind}
        onChange={setKind}
        choices={[
          ['attendance', 'Attendance by class day', undefined, <CalendarCheck key="a" size={16} className="text-leaf-600" />],
          ['payments', 'Payments by month', undefined, <Banknote key="p" size={16} className="text-leaf-600" />],
        ]}
      />
      <div className="mt-3"><TrendChart key={kind} data={rows} xKey="x" height={190} yWidth={attendance ? 42 : 34} {...chart} /></div>
      <p className="mt-1 text-[12.5px] text-ink-3">
        {attendance ? 'Share of students marked present, all classes together.' : 'In ' + currency() + ', up to today.'}
      </p>
    </Card>
  )
}

function DepartmentCard({ data }) {
  const slices = data.departments
    .map((row, index) => ({
      label: row.department_name,
      value: data.students.filter((item) => Number(item.department_id) === Number(row.department_id)).length,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value)
  return (
    <Card>
      <CardTitle icon={Users}>Departments</CardTitle>
      <div className="flex flex-col items-center gap-5">
        <Donut
          data={slices}
          size={176}
          thickness={26}
          center={
            <div>
              <Users size={20} className="mx-auto text-ink-3" />
              <p className="display mt-0.5 text-2xl text-ink">{data.students.length}</p>
              <p className="text-[11.5px] text-ink-3">students</p>
            </div>
          }
        />
        <Legend className="grid w-full grid-cols-2 gap-x-4 gap-y-1.5" items={slices} />
      </div>
    </Card>
  )
}

function FeesCard({ data }) {
  const invoices = data['student-invoices']
  const owed = balances(invoices, data.payments)
  const left = (rows) => rows.reduce((total, row) => total + owed.get(Number(row.invoice_id)), 0)
  const open = invoices.filter((row) => row.status !== 'Paid')
  const late = open.filter((row) => isOverdue(row))
  const month = localDate().slice(0, 7)
  const lines = [
    ['Past due', left(late), late.length > 0 && 'text-rose-deep'],
    ['Received in ' + writeDate(month, { month: 'long' }), sum(data.payments.filter((row) => row.payment_date.startsWith(month)), 'amount_paid')],
  ]
  return (
    <Card className="flex flex-col">
      <CardTitle icon={CircleDollarSign} action={<Pill tone={late.length ? 'rose' : 'green'} dot>{late.length ? late.length + ' past due' : 'All on time'}</Pill>}>
        Fees
      </CardTitle>
      <Money value={left(open)} className="display text-[26px] text-leaf-700" />
      <p className="mt-0.5 text-[13.5px] text-ink-2">still owed on {count(open.length, 'open invoice')}</p>
      <div className="my-5 grid gap-3 rounded-2xl bg-mist p-4">
        {lines.map(([label, value, tone]) => (
          <div key={label} className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-ink-2">{label}</span>
            <Money value={value} className={'font-semibold ' + (tone || '')} />
          </div>
        ))}
        <p className="text-[12.5px] text-ink-3">{percent(invoices.length - open.length, invoices.length) ?? 0}% of {count(invoices.length, 'invoice')} are paid in full</p>
      </div>
      <Button className="mt-auto" full to="/finance">Open Finance</Button>
    </Card>
  )
}

export default function Dashboard() {
  const { data, ready, loading, error } = useCollections(sources)
  if (!ready) return loading ? <Opening /> : <Page><Problem error={error} /></Page>

  const classes = classIndex(data)
  const semester = currentSemester(data.semesters)
  const running = [...classes.values()].filter((row) => Number(row.semester_id) === Number(semester?.semester_id))
  const ids = new Set(running.map((row) => Number(row.offering_id)))
  const mine = data.enrollments.filter((row) => ids.has(Number(row.offering_id)))
  const here = new Set(mine.map((row) => Number(row.enrollment_id)))
  const level = attendanceLevel()
  const records = recordsByEnrollment(data.attendance)
  const low = new Set(
    mine
      .filter((row) => isCurrent(row) && (records.get(Number(row.enrollment_id)) ?? []).length >= 4 &&
        attendanceRate(records.get(Number(row.enrollment_id))) < level)
      .map((row) => Number(row.student_id)),
  ).size
  const exams = data.exams.filter((row) => daysUntil(row.exam_date) >= 0).sort((a, b) => a.exam_date.localeCompare(b.exam_date))
  const active = data.students.filter((row) => row.student_status === 'Active').length

  return (
    <Page>
      <Problem error={error} stale />
      <Rise className="mb-6 flex flex-wrap items-center gap-5">
        <motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          <Avatar office size={88} className="block" />
        </motion.div>
        <div className="min-w-0 flex-1">
          <h1 className="display text-[38px] text-leaf-700 max-sm:text-[30px]">{greeting()}</h1>
          <p className="text-ink-2">{universityName()}</p>
        </div>
        <div className="text-right max-sm:w-full max-sm:text-left">
          <p className="display text-lg text-ink">{writeDate(localDate(), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <p className="text-[13px] text-ink-2">{semester ? semester.semester_name : 'No semester yet'}</p>
        </div>
      </Rise>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="grid grid-cols-1 content-start gap-5">
          <NowCard
            rate={attendanceRate(data.attendance.filter((row) => here.has(Number(row.enrollment_id))))}
            mark={averageMark(data['exam-results'].filter((row) => here.has(Number(row.enrollment_id))), data.exams)}
          />
          <SemesterCard semester={semester} />
        </div>
        <Feed data={data} items={waitingIn(data)} exams={exams} classes={classes} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label="Active students" to="/students?student_status=Active"><CountUp value={active} /></StatTile>
        <StatTile icon={GraduationCap} label="Teachers" to="/teachers"><CountUp value={data.teachers.length} /></StatTile>
        <StatTile icon={running.length ? Presentation : BookOpen} label="Classes this semester" to="/course-offerings"><CountUp value={running.length} /></StatTile>
        <StatTile icon={UserRoundX} label={'Below ' + level + '% attendance'} tone={low ? 'rose' : undefined} to="/attendance?tab=reports"><CountUp value={low} /></StatTile>
      </div>

      <div className="mt-5"><NewStudents data={data} /></div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Trend data={data} />
        <DepartmentCard data={data} />
        <FeesCard data={data} />
      </div>
    </Page>
  )
}
