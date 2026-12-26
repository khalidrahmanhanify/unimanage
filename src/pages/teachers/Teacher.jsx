import {
  Award, Building2, CalendarDays, Hash, History, Phone, Presentation, UsersRound, Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Profile, { Details, EmailRow, VitalRow, Vitals } from '../../components/Profile'
import { Button, Card, CountUp, Empty, IconTile, Info, ListRow, MeterCard, Money, Pill, SectionTitle } from '../../components/ui'
import { averageMark, classIndex, count, currentSemester, membersOf, percent } from '../../lib/campus'
import { COLORS } from '../../lib/colors'
import { dayOf, timeSince, writeDate } from '../../lib/localDate'
import { byId } from '../../lib/records'
import { teachers } from './section'

const needs = ['teachers', 'departments', 'course-offerings', 'courses', 'semesters', 'enrollments', 'exams', 'exam-results']

/** The classes someone teaches, the newest semester first. */
function teaching(row, data) {
  const semester = currentSemester(data.semesters)
  const members = membersOf(data.enrollments)
  const all = [...classIndex(data).values()]
    .filter((item) => Number(item.teacher_id) === Number(row.teacher_id))
    .map((item) => ({ ...item, taken: members.get(Number(item.offering_id)) ?? 0 }))
    .sort((a, b) => dayOf(b.semester?.start_date).localeCompare(dayOf(a.semester?.start_date)))
  return {
    semester,
    now: all.filter((item) => item.semester === semester),
    earlier: all.filter((item) => item.semester !== semester),
  }
}

function Side({ row, data }) {
  const { now, semester } = teaching(row, data)
  return (
    <>
      <Vitals title="Vitals">
        {row.phone && <VitalRow icon={Phone}><span className="num">{row.phone}</span></VitalRow>}
        {row.email && <EmailRow>{row.email}</EmailRow>}
        {row.qualification && <VitalRow icon={Award}>{row.qualification}</VitalRow>}
        <VitalRow icon={Building2}>{byId(data.departments, 'department_id', row.department_id)?.department_name}</VitalRow>
        <VitalRow icon={Hash}>{row.teacher_id}</VitalRow>
      </Vitals>
      {row.hire_date && (
        <Vitals title="Hire Date">
          <VitalRow icon={CalendarDays} note={timeSince(row.hire_date)}>{writeDate(row.hire_date)}</VitalRow>
        </Vitals>
      )}
      {now.length > 0 && (
        <Vitals title={semester.semester_name}>
          <VitalRow icon={Presentation}>{count(now.length, 'class', 'classes')}</VitalRow>
          <VitalRow icon={UsersRound}>{count(now.reduce((sum, item) => sum + item.taken, 0), 'student')}</VitalRow>
        </Vitals>
      )}
    </>
  )
}

const Personal = ({ row, data }) => <Details config={teachers} row={row} data={data} groups={['Personal', 'Contact']} />

function Job({ row, data }) {
  return (
    <>
      <Details config={{ ...teachers, fields: teachers.fields.filter(({ key }) => key !== 'salary') }} row={row} data={data} groups={['Job']} />
      <Card>
        <SectionTitle icon={Wallet}>Compensation</SectionTitle>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
          <Info label="Salary">{row.salary != null && <Money value={row.salary} className="display text-2xl text-leaf-700" />}</Info>
          <Info label="At the university">{timeSince(row.hire_date)}</Info>
        </dl>
      </Card>
    </>
  )
}

function Classes({ row, data }) {
  const { now, earlier, semester } = teaching(row, data)
  const averageOf = (id) => {
    const exams = new Set(data.exams.filter((exam) => Number(exam.offering_id) === Number(id)).map((exam) => Number(exam.exam_id)))
    return averageMark(data['exam-results'].filter((mark) => exams.has(Number(mark.exam_id))), data.exams)
  }
  return (
    <>
      <SectionTitle
        icon={Presentation}
        className="!mb-0"
        action={<Button variant="primary" to={'/course-offerings?new=1&teacher_id=' + row.teacher_id}>Add Class</Button>}
      >
        {semester ? semester.semester_name : 'Classes'}
      </SectionTitle>
      {now.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {now.map((item, index) => (
            <MeterCard
              key={item.offering_id}
              index={index}
              icon={Presentation}
              label={<Link className="hover:text-link hover:underline" to={'/enrollments?offering=' + item.offering_id}>{item.name}</Link>}
              share={percent(item.taken, Number(item.capacity)) ?? 0}
              color={item.taken >= Number(item.capacity) ? COLORS.sky : undefined}
              note={<>{item.taken} of {count(Number(item.capacity), 'seat')} taken<br />{[item.code, item.classroom].filter(Boolean).join(', ')}</>}
            >
              <CountUp value={item.taken} /> {item.taken === 1 ? 'Student' : 'Students'}
            </MeterCard>
          ))}
        </div>
      ) : (
        <Card><Empty icon={Presentation} title="No class this semester">Give this teacher a class and it shows up here.</Empty></Card>
      )}
      <Card>
        <SectionTitle icon={History}>Other Semesters</SectionTitle>
        {!earlier.length && <p className="py-1 text-ink-3">Nothing yet.</p>}
        <ul>
          {earlier.map((item) => (
            <ListRow
              key={item.offering_id}
              mark={<IconTile icon={Presentation} />}
              title={item.name}
              note={[item.semester?.semester_name, item.code, count(item.taken, 'student')].filter(Boolean).join(', ')}
              to={'/enrollments?offering=' + item.offering_id}
            >
              {averageOf(item.offering_id) != null && <Pill>Average mark {averageOf(item.offering_id)}%</Pill>}
            </ListRow>
          ))}
        </ul>
      </Card>
    </>
  )
}

const tabs = [
  { value: 'personal', label: 'Personal', Show: Personal },
  { value: 'job', label: 'Job', Show: Job },
  { value: 'classes', label: 'Classes', Show: Classes },
]

export default function Teacher() {
  return (
    <Profile
      config={teachers}
      needs={needs}
      tabs={tabs}
      Side={Side}
      sub={(row, data) => 'Teacher, ' + (byId(data.departments, 'department_id', row.department_id)?.department_name ?? 'no department')}
      menu={(row) => [{ text: 'Give a Class', icon: Presentation, to: '/course-offerings?new=1&teacher_id=' + row.teacher_id }]}
    />
  )
}
