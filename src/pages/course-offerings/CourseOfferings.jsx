import { Presentation } from 'lucide-react'
import Records from '../../components/Records'
import { Meter } from '../../components/ui'
import { currentSemester, membersOf, percent, seatsTaken } from '../../lib/campus'
import { COLORS } from '../../lib/colors'
import { byId, field, optional, person, relation, semester } from '../../lib/records'

const takenIn = (row, data) => seatsTaken(data.enrollments).get(Number(row.offering_id)) ?? 0
const membersIn = (row, data) => membersOf(data.enrollments).get(Number(row.offering_id)) ?? 0
const isFull = (row, data) => takenIn(row, data) >= Number(row.capacity)

function Seats({ row, data }) {
  const members = membersIn(row, data)
  return (
    <span className="flex w-44 items-center gap-3">
      <Meter className="flex-1" value={percent(members, Number(row.capacity))} color={isFull(row, data) ? COLORS.sky : COLORS.leaf} />
      <span className="num w-14 text-right text-[13px] text-ink-2">{members} / {row.capacity}</span>
    </span>
  )
}

const sections = [
  {
    title: 'Classes',
    singular: 'class',
    endpoint: 'course-offerings',
    id: 'offering_id',
    icon: Presentation,
    extra: ['enrollments', 'departments'],
    empty: 'Give a course a teacher, a room and a semester, and students can enroll.',
    fields: [
      relation('course_id', 'Course', 'courses', (row) => row.course_name, { note: (row) => row.course_code, wide: true }),
      relation('teacher_id', 'Teacher', 'teachers', person, {
        note: (row, data) => byId(data.departments, 'department_id', row.department_id)?.department_name,
      }),
      semester,
      optional('classroom', 'Room', 'text', { length: 40 }),
      field('capacity', 'Seats', 'number', { initial: 40, min: 1, max: 9999, whole: true }),
    ],
    columns: [
      'course_id',
      { key: 'teacher_id', label: 'Teacher', who: (row, data) => byId(data.teachers, 'teacher_id', row.teacher_id) },
      'semester_id',
      'classroom',
      {
        key: 'capacity',
        label: 'Seats taken',
        value: (row, data) => percent(membersIn(row, data), Number(row.capacity)),
        Show: Seats,
      },
    ],
    under: (row, data) => byId(data.courses, 'course_id', row.course_id)?.course_code,
    called: (title) => 'the ' + title + ' class',
    views: [
      { key: 'free', text: 'With Seats', test: (data) => (row) => !isFull(row, data) },
      { key: 'full', text: 'Full', badge: true, test: (data) => (row) => isFull(row, data) },
    ],
    filters: [{ key: 'semester_id', start: (data) => currentSemester(data.semesters)?.semester_id }],
    action: (row) => ({ text: 'Open Roster', to: '/enrollments?offering=' + row.offering_id }),
    validate: (next, data, row) => {
      const taken = row ? takenIn(row, data) : 0
      return next.capacity < taken
        ? { capacity: taken + ' students are enrolled. Enter ' + taken + ' or more.' }
        : undefined
    },
  },
]

export default function CourseOfferings() {
  return (
    <Records
      title="Course Offerings"
      text="A course becomes a class once it has a teacher, a room and a semester."
      sections={sections}
    />
  )
}
