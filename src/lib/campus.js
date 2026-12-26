// Facts about the campus that several pages show, worked out from the Oracle rows.
import { isCurrent } from '../services/enrollments.js'
import { dayOf, localDate, parseDate, shortDate } from './localDate.js'
import { byId, money, person } from './records.js'

export const attendanceStatuses = ['Present', 'Absent', 'Late', 'Excused']

export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null)
export const count = (n, one, many = one + 's') => n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many)

// Each table is one array that is replaced, never changed. An answer holds as long as its arrays do.
function remember(work) {
  const known = new WeakMap()
  return (...lists) => {
    if (!lists[0]) return work(...lists)
    const last = known.get(lists[0])
    if (last?.lists.every((list, i) => list === lists[i])) return last.answer
    const answer = work(...lists)
    known.set(lists[0], { lists, answer })
    return answer
  }
}

export const daysUntil = (day, on = localDate()) =>
  Math.round((parseDate(dayOf(day)) - parseDate(on)) / 86400000)

export function inWords(days) {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return days > 0 ? 'In ' + days + ' days' : -days + ' days ago'
}

/** The semester running on that day. Between semesters, the last one that started. */
export function currentSemester(semesters = [], on = localDate()) {
  const byStart = [...semesters].sort((a, b) => dayOf(b.start_date).localeCompare(dayOf(a.start_date)))
  return byStart.find((row) => dayOf(row.start_date) <= on) ?? byStart.at(-1)
}

export const attendanceRate = (records) =>
  percent(records.filter((row) => row.status === 'Present').length, records.length)

export function standing(rate, level) {
  if (rate == null) return { label: 'No classes yet', tone: 'grey' }
  if (rate < level) return { label: 'Below ' + level + '%', tone: 'rose' }
  if (rate < level + 5) return { label: 'Close to limit', tone: 'amber' }
  return { label: 'Safe', tone: 'green' }
}

export const isOverdue = (invoice, on = localDate()) =>
  invoice.status !== 'Paid' && dayOf(invoice.due_date) < on

/** What is still owed, by invoice id. */
export const balances = remember((invoices = [], payments = []) => {
  const owed = new Map(invoices.map((row) => [Number(row.invoice_id), Number(row.amount)]))
  for (const row of payments) {
    const id = Number(row.invoice_id)
    if (owed.has(id)) owed.set(id, owed.get(id) - Number(row.amount_paid))
  }
  for (const [id, amount] of owed) owed.set(id, Math.max(0, Math.round(amount * 100) / 100))
  return owed
})

export const hasLeft = (row) => String(row.status).toLowerCase() === 'withdrawn'
const perClass = (test) => remember((enrollments = []) => {
  const students = new Map()
  for (const row of enrollments) {
    if (!test(row)) continue
    const id = Number(row.offering_id)
    students.set(id, (students.get(id) ?? 0) + 1)
  }
  return students
})
/** Students holding a seat now, by class id. This is what makes a class full. */
export const seatsTaken = perClass(isCurrent)
/** Everyone who takes or took a class, by class id. Students who withdrew do not count. */
export const membersOf = perClass((row) => !hasLeft(row))

/** One entry per day that has a saved register, oldest first. */
export function recentClassDays(records = [], limit = 7) {
  const days = new Map()
  for (const row of records) {
    const date = dayOf(row.attendance_date)
    if (!date) continue
    const day = days.get(date) ?? { date, present: 0, total: 0 }
    day.total += 1
    if (row.status === 'Present') day.present += 1
    days.set(date, day)
  }
  return [...days.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-limit)
    .map((day) => ({ ...day, rate: percent(day.present, day.total) }))
}

const nameClasses = remember((offerings = [], courses, semesters, teachers) => {
  const lookup = (rows, key) => new Map((rows ?? []).map((row) => [Number(row[key]), row]))
  const course = lookup(courses, 'course_id')
  const semester = lookup(semesters, 'semester_id')
  const teacher = lookup(teachers, 'teacher_id')
  return new Map(
    offerings.map((row) => {
      const its = course.get(Number(row.course_id))
      return [Number(row.offering_id), {
        ...row,
        course: its,
        semester: semester.get(Number(row.semester_id)),
        teacher: teacher.get(Number(row.teacher_id)),
        name: its?.course_name ?? 'Class #' + row.offering_id,
        code: its?.course_code ?? '#' + row.offering_id,
      }]
    }),
  )
})
/** Everything a page needs to name a class, by class id. */
export const classIndex = (data) =>
  nameClasses(data['course-offerings'], data.courses, data.semesters, data.teachers)

/** Attendance of each student in each class: enrollment id to its rows. */
export const recordsByEnrollment = remember((attendance = []) => {
  const groups = new Map()
  for (const row of attendance) {
    const id = Number(row.enrollment_id)
    if (groups.has(id)) groups.get(id).push(row)
    else groups.set(id, [row])
  }
  return groups
})

/** Exam results by exam id. */
export const resultsByExam = remember((results = []) => {
  const groups = new Map()
  for (const row of results) {
    const id = Number(row.exam_id)
    if (groups.has(id)) groups.get(id).push(row)
    else groups.set(id, [row])
  }
  return groups
})

/** The average of these results, each as a share of its exam's total. */
export function averageMark(results, exams) {
  const shares = results
    .map((row) => [Number(row.obtained_marks), Number(byId(exams, 'exam_id', row.exam_id)?.total_marks)])
    .filter(([, total]) => total > 0)
    .map(([marks, total]) => marks / total)
  return shares.length ? Math.round((shares.reduce((sum, share) => sum + share, 0) / shares.length) * 100) : null
}

/** Whether an exam took place and nobody has a mark. An empty class has nothing to mark. */
export function waitsForMarks(exam, data, on = localDate()) {
  return dayOf(exam.exam_date) < on
    && !resultsByExam(data['exam-results']).has(Number(exam.exam_id))
    && Boolean(seatsTaken(data.enrollments).get(Number(exam.offering_id)))
}

/** What someone in the office should look at today, most pressing first. */
export function attention(data, { on = localDate(), level = 75 } = {}) {
  const items = []
  const classes = classIndex(data)
  const semester = currentSemester(data.semesters, on)
  const running = [...classes.values()].filter((row) => Number(row.semester_id) === Number(semester?.semester_id))
  const taken = seatsTaken(data.enrollments)

  const late = (data['student-invoices'] ?? []).filter((row) => isOverdue(row, on))
  if (late.length && data.payments) {
    const owed = balances(late, data.payments)
    const oldest = shortDate(late.map((row) => dayOf(row.due_date)).sort()[0], { weekday: false })
    items.push({
      kind: 'overdue',
      tone: 'rose',
      title: count(late.length, 'invoice') + ' past due',
      text: money([...owed.values()].reduce((sum, amount) => sum + amount, 0)) + ' to collect. The oldest was due ' + oldest + '.',
      action: 'Review',
      to: '/finance?tab=student-invoices&view=overdue',
    })
  }

  if (data['exam-results']) {
    const waiting = (data.exams ?? [])
      .filter((row) => waitsForMarks(row, data, on))
      .sort((a, b) => dayOf(b.exam_date).localeCompare(dayOf(a.exam_date)))
    for (const exam of waiting.slice(0, 2)) {
      items.push({
        kind: 'marks',
        tone: 'amber',
        title: exam.exam_name + ' has no marks yet',
        text: 'Held ' + shortDate(exam.exam_date) + ' in ' + classes.get(Number(exam.offering_id))?.name + ', '
          + count(taken.get(Number(exam.offering_id)), 'student') + '.',
        action: 'Enter Marks',
        to: '/exams?tab=exam-results&new=1&exam_id=' + exam.exam_id,
      })
    }
  }

  if (data.attendance) {
    const records = recordsByEnrollment(data.attendance)
    const ids = new Set(running.map((row) => Number(row.offering_id)))
    const low = (data.enrollments ?? [])
      .filter((row) => isCurrent(row) && ids.has(Number(row.offering_id)))
      .map((row) => ({ ...row, days: records.get(Number(row.enrollment_id)) ?? [] }))
      // A couple of absences in the first weeks say little.
      .filter((row) => row.days.length >= 4)
      .map((row) => ({ ...row, rate: attendanceRate(row.days) }))
      .filter((row) => row.rate < level)
      .sort((a, b) => a.rate - b.rate)
    if (low.length) {
      const students = new Set(low.map((row) => Number(row.student_id))).size
      const student = byId(data.students, 'student_id', low[0].student_id)
      items.push({
        kind: 'absence',
        tone: 'plum',
        title: count(students, 'student') + ' below ' + level + '% attendance',
        text: 'Lowest: ' + (student ? person(student) : 'student #' + low[0].student_id) + ', ' + low[0].rate + '% in '
          + classes.get(Number(low[0].offering_id)).name + '.',
        action: 'See Report',
        to: '/attendance?tab=reports&offering=' + low[0].offering_id,
      })
    }
  }

  const full = running.filter((row) => row.capacity != null && (taken.get(Number(row.offering_id)) ?? 0) >= Number(row.capacity))
  if (full.length) {
    items.push({
      kind: 'full',
      tone: 'sky',
      title: full.length === 1 ? full[0].name + ' is full' : count(full.length, 'class', 'classes') + ' are full',
      text: 'All ' + count(Number(full[0].capacity), 'seat') + ' in ' + full[0].code + ' are taken.',
      action: 'Open Class',
      to: '/enrollments?offering=' + full[0].offering_id,
    })
  }
  return items
}
