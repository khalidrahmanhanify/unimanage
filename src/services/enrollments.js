import { fetchItems, saveItem } from './ords.js'

export const isCurrent = row => ['', 'enrolled', 'active'].includes(
  String(row.status ?? '').trim().toLowerCase()
)

export const classRows = (rows, id) => rows.filter(row => String(row.offering_id) === String(id))

export function enrollmentIssue(student, offering, rows) {
  if (!student || !offering) return 'Choose a student and a course offering.'
  const roster = classRows(rows, offering.offering_id)
  const previous = roster.find(row => String(row.student_id) === String(student.student_id))
  if (previous) return isCurrent(previous)
    ? 'Already enrolled in this class.'
    : 'An enrollment already exists with status ' + previous.status + '. Review it before re-enrolling.'
  if (offering.capacity != null && offering.capacity !== '' && roster.filter(isCurrent).length >= Number(offering.capacity))
    return 'This class is full.'
  return ''
}

export async function enroll(student, offering) {
  const student_id = Number(student.student_id)
  const offering_id = Number(offering.offering_id)
  const [rows, offerings] = await Promise.all([fetchItems('enrollments'), fetchItems('course-offerings')])
  const current = offerings.find(row => Number(row.offering_id) === offering_id)
  const issue = enrollmentIssue(student, current, rows)
  if (issue) throw new Error(issue)
  await saveItem('enrollments', null, { student_id, offering_id }, 'Enrollment')
  const updated = await fetchItems('enrollments')
  const saved = updated.find(row => Number(row.student_id) === student_id && Number(row.offering_id) === offering_id)
  if (!saved || saved.enrollment_id == null) throw new Error('Enrollment could not be confirmed. Refresh the roster before retrying.')
  return { updated, saved }
}
