import { Building2 } from 'lucide-react'
import Records from '../../components/Records'
import { field, optional } from '../../lib/records'

const inside = (endpoint) => (row, data) =>
  data[endpoint].filter((item) => Number(item.department_id) === Number(row.department_id)).length

const sections = [
  {
    title: 'Departments',
    singular: 'department',
    endpoint: 'departments',
    id: 'department_id',
    icon: Building2,
    extra: ['students', 'teachers', 'courses'],
    empty: 'Students, teachers and courses all belong to a department.',
    fields: [
      field('department_name', 'Department', 'text', { length: 100 }),
      field('department_code', 'Code', 'text', { length: 10 }),
      optional('office_location', 'Office', 'text', { length: 100 }),
      optional('phone', 'Phone', 'tel', { length: 30 }),
      optional('email', 'Email', 'email', { length: 120 }),
      optional('established_date', 'Established', 'date', { openAt: '2010-01-01' }),
    ],
    columns: [
      'department_name',
      'office_location',
      'phone',
      { key: 'teachers', label: 'Teachers', right: true, value: inside('teachers') },
      { key: 'courses', label: 'Courses', right: true, value: inside('courses') },
      { key: 'students', label: 'Students', right: true, value: inside('students') },
    ],
    under: (row) => row.department_code,
  },
]

export default function Departments() {
  return <Records title="Departments" text="Offices, contacts and the people in each department." sections={sections} />
}
