import { GraduationCap, UserRoundPlus } from 'lucide-react'
import { contact, department, group, optional, personFields } from '../../lib/records'

const number = {
  key: 'teacher_id',
  label: 'Teacher #',
  value: (row) => row.teacher_id,
}

/** The teachers table: its fields, columns and filters. The list and the profile page share it. */
export const teachers = {
  title: 'Teachers',
  singular: 'teacher',
  endpoint: 'teachers',
  id: 'teacher_id',
  icon: GraduationCap,
  addIcon: UserRoundPlus,
  page: '/teachers/',
  empty: 'Add the first one, then give them a class.',
  fields: [
    ...group('Personal', personFields),
    ...group('Contact', contact),
    ...group(
      'Job',
      department,
      optional('qualification', 'Qualification', 'text', { length: 120 }),
      optional('hire_date', 'Hire date', 'date'),
      optional('salary', 'Salary', 'number', { min: 0, money: true }),
    ),
  ],
  columns: ['name', number, 'department_id', 'hire_date', 'salary'],
  filters: ['department_id'],
  who: (row) => row,
  under: (row) => row.qualification || row.email,
  cards: (row) => row.qualification || 'Teacher',
}
