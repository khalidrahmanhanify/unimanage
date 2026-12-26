import { ClipboardList, ClipboardPlus, Medal } from 'lucide-react'
import { classIndex, count, daysUntil, inWords, percent, resultsByExam, waitsForMarks } from '../../lib/campus'
import { shortDate } from '../../lib/localDate'
import { byId, date, field, group, optional, person, relation } from '../../lib/records'
import { isCurrent } from '../../services/enrollments'

const classOf = (row, data) => classIndex(data).get(Number(row?.offering_id))
const examOf = (row, data) => byId(data.exams, 'exam_id', row.exam_id)
const resultsOf = (row, data) => resultsByExam(data['exam-results']).get(Number(row?.exam_id)) ?? []
const studentOf = (row, data) => byId(data.students, 'student_id', row?.student_id)
const studentName = (row, data) => {
  const student = studentOf(row, data)
  return student ? person(student) : 'Student #' + row.student_id
}
const enrollmentOf = (row, data) => byId(data.enrollments, 'enrollment_id', row.enrollment_id)
const inThisExam = (row, data, form) => {
  const exam = byId(data.exams, 'exam_id', form.exam_id)
  return exam && Number(row.offering_id) === Number(exam.offering_id)
}
const passed = (row, data) => Number(row.obtained_marks) >= Number(examOf(row, data)?.passing_marks)

/** How far an exam is: coming up, waiting for marks, or marked. */
export function stateOf(row, data) {
  const days = daysUntil(row.exam_date)
  if (days >= 0) return [inWords(days), days < 7 ? 'green' : 'sky']
  if (waitsForMarks(row, data)) return ['No marks yet', 'amber']
  return resultsOf(row, data).length ? ['Marked', 'grey'] : ['Held', 'grey']
}

export const exams = {
  title: 'Exams',
  singular: 'exam',
  endpoint: 'exams',
  id: 'exam_id',
  icon: ClipboardList,
  addIcon: ClipboardPlus,
  adding: ['Schedule Exam', 'scheduled'],
  extra: ['courses', 'semesters', 'teachers', 'enrollments', 'exam-results'],
  empty: 'Schedule one for a class, then record a mark for each student.',
  fields: [
    ...group(
      'Exam',
      field('exam_name', 'Exam', 'text', { length: 100 }),
      date('exam_date', 'Date'),
      relation('offering_id', 'Class', 'course-offerings', (row, data) => classOf(row, data).name, {
        plural: 'classes',
        wide: true,
        newest: (row, data) => classOf(row, data).semester?.start_date,
        note: (row, data) => {
          const { code, semester } = classOf(row, data)
          return [code, semester?.semester_name, row.classroom].filter(Boolean).join(', ')
        },
      }),
    ),
    ...group(
      'Marks',
      field('total_marks', 'Total marks', 'number', { min: 0.01, max: 9999, initial: 100 }),
      field('passing_marks', 'Marks to pass', 'number', { min: 0, max: 9999, initial: 50 }),
    ),
  ],
  columns: [
    'exam_name',
    'offering_id',
    'exam_date',
    'total_marks',
    { key: 'state', label: 'Status', pill: stateOf },
  ],
  under: (row, data) => [classOf(row, data)?.code, classOf(row, data)?.semester?.semester_name].filter(Boolean).join(', '),
  order: ['exam_date', -1],
  view: 'next',
  views: [
    { key: 'next', text: 'Upcoming', order: ['exam_date', 1], test: () => (row) => daysUntil(row.exam_date) >= 0 },
    { key: 'held', text: 'Held', test: () => (row) => daysUntil(row.exam_date) < 0 },
    { key: 'unmarked', text: 'Without Marks', badge: true, test: (data) => (row) => waitsForMarks(row, data) },
  ],
  filters: ['offering_id'],
  keep: ['offering_id'],
  action: (row, data) => daysUntil(row.exam_date) <= 0
    && resultsOf(row, data).length < data.enrollments.filter((item) => isCurrent(item) && Number(item.offering_id) === Number(row.offering_id)).length
    && { text: 'Record Marks', to: '/exams?tab=exam-results&new=1&exam_id=' + row.exam_id },
  // The same rules as trg_exam_with_results: Oracle refuses these, and ORDS does not pass on why.
  validate: (next, data, row) => {
    if (next.passing_marks > next.total_marks) return { passing_marks: 'Enter ' + next.total_marks + ' or less, the exam total.' }
    const results = resultsOf(row, data)
    if (results.length && next.offering_id !== Number(row.offering_id)) {
      return { offering_id: 'This exam has ' + count(results.length, 'result') + ', so it cannot move to another class.' }
    }
    const top = Math.max(0, ...results.map((item) => Number(item.obtained_marks)))
    return next.total_marks < top ? { total_marks: 'A student already has ' + top + ' marks. Enter ' + top + ' or more.' } : undefined
  },
}

export const results = {
  title: 'Results',
  singular: 'result',
  endpoint: 'exam-results',
  id: 'result_id',
  icon: Medal,
  adding: ['Record Marks', 'recorded'],
  called: (title) => 'the result of ' + title,
  extra: ['students'],
  empty: 'Marks show up here once an exam has been held.',
  fields: [
    relation('exam_id', 'Exam', 'exams', (row, data) => row.exam_name + ', ' + (classOf(row, data)?.code ?? ''), {
      wide: true,
      note: (row, data) => (classOf(row, data)?.name ?? '') + ', ' + shortDate(row.exam_date),
      newest: (row) => row.exam_date,
      then: () => ({ enrollment_id: '' }),
    }),
    {
      ...relation('enrollment_id', 'Student', 'enrollments', studentName, {
        wide: true,
        note: (row) => 'Student #' + row.student_id,
        empty: 'Choose an exam first',
      }),
      // Students of that class who have no mark in it yet.
      accept: (row, data, form) =>
        String(row.enrollment_id) === String(form.enrollment_id) ||
        (inThisExam(row, data, form) && isCurrent(row) &&
          !resultsOf(form, data).some((item) => Number(item.enrollment_id) === Number(row.enrollment_id))),
    },
    field('obtained_marks', 'Marks', 'number', {
      min: 0,
      hint: (form, data) => {
        const exam = byId(data.exams, 'exam_id', form.exam_id)
        return exam && 'Out of ' + exam.total_marks + '. ' + exam.passing_marks + ' to pass.'
      },
    }),
    field('grade', 'Grade', 'text', { length: 5 }),
    optional('remarks', 'Remarks', 'textarea', { length: 500 }),
  ],
  columns: [
    'enrollment_id',
    'exam_id',
    'obtained_marks',
    {
      key: 'share',
      label: 'Share',
      right: true,
      value: (row, data) => {
        const its = percent(Number(row.obtained_marks), Number(examOf(row, data)?.total_marks))
        return its == null ? '' : its + '%'
      },
    },
    'grade',
    { key: 'passed', label: 'Result', pill: (row, data) => (passed(row, data) ? ['Passed', 'green'] : ['Failed', 'rose']) },
  ],
  who: (row, data) => studentOf(enrollmentOf(row, data), data),
  under: (row, data) => 'Student #' + (enrollmentOf(row, data)?.student_id ?? ''),
  order: ['result_id', -1],
  views: [
    { key: 'passed', text: 'Passed', test: (data) => (row) => passed(row, data) },
    { key: 'failed', text: 'Failed', test: (data) => (row) => !passed(row, data) },
  ],
  filters: ['exam_id'],
  keep: ['exam_id'],
  validate: (next, data) => {
    const student = byId(data.enrollments, 'enrollment_id', next.enrollment_id)
    if (!student || !inThisExam(student, data, next)) return { enrollment_id: 'Choose a student from the class that takes this exam.' }
    const total = Number(byId(data.exams, 'exam_id', next.exam_id).total_marks)
    return next.obtained_marks > total ? { obtained_marks: 'Enter ' + total + ' or less, the exam total.' } : undefined
  },
}
