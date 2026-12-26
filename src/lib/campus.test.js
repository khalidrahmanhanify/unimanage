import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  attendanceRate, attention, averageMark, balances, currentSemester, daysUntil, inWords, isOverdue, membersOf, recentClassDays, seatsTaken,
  standing, waitsForMarks,
} from './campus.js'

const semesters = [
  { semester_id: 1, semester_name: 'Spring', start_date: '2026-02-20T00:00:00Z', end_date: '2026-07-10T00:00:00Z' },
  { semester_id: 2, semester_name: 'Fall', start_date: '2026-09-05T00:00:00Z', end_date: '2027-01-28T00:00:00Z' },
]

test('the current semester is the one running today, or the last one that started', () => {
  assert.equal(currentSemester(semesters, '2026-12-26').semester_name, 'Fall')
  assert.equal(currentSemester(semesters, '2026-08-01').semester_name, 'Spring')
  assert.equal(currentSemester(semesters, '2026-09-05').semester_name, 'Fall')
  assert.equal(currentSemester(semesters, '2020-01-01').semester_name, 'Spring')
  assert.equal(currentSemester([], '2026-12-26'), undefined)
})

test('counts days by the calendar, across months and years', () => {
  assert.equal(daysUntil('2027-01-01T00:00:00Z', '2026-12-26'), 6)
  assert.equal(daysUntil('2026-12-26T00:00:00Z', '2026-12-26'), 0)
  assert.equal(daysUntil('2026-12-23', '2026-12-26'), -3)
  assert.deepEqual([0, 1, 5, -1, -3].map(inWords), ['Today', 'Tomorrow', 'In 5 days', 'Yesterday', '3 days ago'])
})

test('attendance counts only students marked present, and an empty register has no rate', () => {
  const rows = ['Present', 'Present', 'Absent', 'Late'].map((status) => ({ status }))
  assert.equal(attendanceRate(rows), 50)
  assert.equal(attendanceRate([]), null)
})

test('standing compares with the level chosen in Settings', () => {
  assert.equal(standing(92, 75).label, 'Safe')
  assert.equal(standing(78, 75).label, 'Close to limit')
  assert.equal(standing(74, 75).label, 'Below 75%')
  assert.equal(standing(null, 75).label, 'No classes yet')
})

test('balances add up payments per invoice, whatever type the ids have', () => {
  const invoices = [
    { invoice_id: 1, amount: 100, due_date: '2026-12-01T00:00:00Z', status: 'Partial' },
    { invoice_id: 2, amount: 50, due_date: '2026-12-26T00:00:00Z', status: 'Unpaid' },
    { invoice_id: 3, amount: 80, due_date: '2026-11-01T00:00:00Z', status: 'Paid' },
  ]
  const owed = balances(invoices, [{ invoice_id: '1', amount_paid: 40 }, { invoice_id: 3, amount_paid: 80 }])
  assert.deepEqual([...owed], [[1, 60], [2, 50], [3, 0]])
  // Due today is not late yet.
  assert.deepEqual(invoices.map((row) => isOverdue(row, '2026-12-26')), [true, false, false])
})

test('withdrawn students free their seat, and a finished class keeps its students', () => {
  const rows = [
    { offering_id: 4, status: 'Enrolled' }, { offering_id: '4', status: 'Withdrawn' }, { offering_id: 5, status: 'Completed' },
  ]
  assert.deepEqual([...seatsTaken(rows)], [[4, 1]])
  assert.deepEqual([...membersOf(rows)], [[4, 1], [5, 1]])
})

test('recent class days are grouped by date and given in order', () => {
  const rows = [
    { attendance_date: '2026-12-22T00:00:00Z', status: 'Present' },
    { attendance_date: '2026-12-20T00:00:00Z', status: 'Absent' },
    { attendance_date: '2026-12-22T00:00:00Z', status: 'Absent' },
    { attendance_date: '2026-12-21T00:00:00Z', status: 'Present' },
  ]
  assert.deepEqual(recentClassDays(rows, 2), [
    { date: '2026-12-21', present: 1, total: 1, rate: 100 },
    { date: '2026-12-22', present: 1, total: 2, rate: 50 },
  ])
})

test('attention lists only what really needs someone', () => {
  const on = '2026-12-26'
  const data = {
    students: [{ student_id: 1, first_name: 'Zahra', last_name: 'Ahmadi' }],
    courses: [{ course_id: 7, course_name: 'Networks', course_code: 'CS-310' }],
    semesters,
    'course-offerings': [{ offering_id: 3, course_id: 7, semester_id: 2, capacity: 1 }],
    enrollments: [{ enrollment_id: 9, student_id: 1, offering_id: 3, status: 'Enrolled' }],
    attendance: ['Absent', 'Absent', 'Present', 'Absent', 'Absent'].map((status, i) => ({
      enrollment_id: 9, status, attendance_date: `2026-12-0${i + 1}T00:00:00Z`,
    })),
    exams: [
      { exam_id: 5, offering_id: 3, exam_name: 'Lab', exam_date: '2026-12-23T00:00:00Z' },
      { exam_id: 6, offering_id: 3, exam_name: 'Final', exam_date: '2027-01-20T00:00:00Z' },
    ],
    'exam-results': [],
    'student-invoices': [{ invoice_id: 1, student_id: 1, amount: 100, due_date: '2026-12-01T00:00:00Z', status: 'Unpaid' }],
    payments: [],
  }
  assert.deepEqual(attention(data, { on, level: 75 }).map((item) => item.kind), ['overdue', 'marks', 'absence', 'full'])
  const calm = {
    ...data,
    attendance: [],
    'exam-results': [{ exam_id: 5, enrollment_id: 9 }],
    'student-invoices': [],
    'course-offerings': [{ offering_id: 3, course_id: 7, semester_id: 2, capacity: 30 }],
  }
  assert.deepEqual(attention(calm, { on, level: 75 }), [])
})

test('the average mark weighs a quiz like an exam, and is unknown without marks', () => {
  const exams = [{ exam_id: 1, total_marks: 20 }, { exam_id: 2, total_marks: 100 }]
  assert.equal(averageMark([{ exam_id: '1', obtained_marks: 20 }, { exam_id: 2, obtained_marks: 50 }], exams), 75)
  assert.equal(averageMark([{ exam_id: 1, obtained_marks: 0 }], exams), 0)
  assert.equal(averageMark([], exams), null)
})

test('an exam waits for marks from the day after it, unless its class is empty', () => {
  const exam = { exam_id: 5, offering_id: 3, exam_date: '2026-12-23T00:00:00Z' }
  const data = { enrollments: [{ enrollment_id: 9, offering_id: 3, status: 'Enrolled' }], 'exam-results': [] }
  assert.equal(waitsForMarks(exam, data, '2026-12-23'), false)
  assert.equal(waitsForMarks(exam, data, '2026-12-24'), true)
  assert.equal(waitsForMarks(exam, { ...data, 'exam-results': [{ exam_id: 5, enrollment_id: 9 }] }, '2026-12-24'), false)
  assert.equal(waitsForMarks(exam, { ...data, enrollments: [] }, '2026-12-24'), false)
})
