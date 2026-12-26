import { ClipboardList, Presentation, Receipt, UserX } from 'lucide-react'
import { attention } from './campus'
import { useCollections } from './data'
import { attendanceLevel, preferences } from './records'

export const attentionIcons = { overdue: Receipt, marks: ClipboardList, absence: UserX, full: Presentation }
// The switches in Settings that hide a kind.
const switches = { absence: 'attendanceNotifications', marks: 'examNotifications' }

/** What needs someone today. The inbox of the bar and the first card of the home page show the same list. */
export function waitingIn(data) {
  const wanted = preferences()
  return attention(data, { level: attendanceLevel() }).filter(({ kind }) => wanted[switches[kind]] !== false)
}

export function useAttention() {
  const { data } = useCollections([
    'students', 'courses', 'course-offerings', 'semesters', 'enrollments', 'attendance', 'exams', 'exam-results',
    'student-invoices', 'payments',
  ])
  return waitingIn(data)
}
