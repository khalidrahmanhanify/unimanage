import { UserRoundPlus, Users } from 'lucide-react'
import { choice, contact, department, field, group, optional, personFields } from '../../lib/records'

const number = {
  key: 'student_id',
  label: 'Student #',
  value: (row) => row.student_id,
}

/** The students table: its fields, columns and filters. The list and the profile page share it. */
export const students = {
  title: 'Students',
  singular: 'student',
  endpoint: 'students',
  id: 'student_id',
  icon: Users,
  addIcon: UserRoundPlus,
  page: '/students/',
  empty: 'Add the first one, then enroll them in a class.',
  fields: [
    ...group('Personal', personFields, field('date_of_birth', 'Date of birth', 'date', { openAt: '2005-01-01', past: true })),
    ...group('Contact', contact, optional('address', 'Address', 'textarea', { length: 300 })),
    ...group('Studies', department, choice('student_status', 'Status', ['Active', 'Graduated', 'Suspended', 'Withdrawn'])),
  ],
  columns: ['name', number, 'department_id', 'phone', 'student_status'],
  filters: ['department_id', 'student_status'],
  who: (row) => row,
  under: (row) => row.email,
  cards: (row) => 'Student #' + row.student_id,
  action: (row) => ({ text: 'Enroll in a Class', to: '/enrollments?student=' + row.student_id }),
}
