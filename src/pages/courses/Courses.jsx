import { BookOpen } from 'lucide-react'
import Records from '../../components/Records'
import { field, department, optional } from '../../lib/records'

const sections = [
  {
    title: 'Courses',
    singular: 'course',
    endpoint: 'courses',
    id: 'course_id',
    icon: BookOpen,
    extra: ['course-offerings'],
    empty: 'A course becomes a class once someone teaches it in a semester.',
    fields: [
      field('course_name', 'Course', 'text', { length: 120 }),
      field('course_code', 'Code', 'text', { length: 20 }),
      department,
      field('credit_hours', 'Credit hours', 'number', { min: 1, max: 10, whole: true }),
      optional('description', 'Description', 'textarea', { length: 1000 }),
    ],
    columns: [
      'course_name',
      'department_id',
      'credit_hours',
      {
        key: 'classes',
        label: 'Times taught',
        right: true,
        value: (row, data) => data['course-offerings'].filter((item) => Number(item.course_id) === Number(row.course_id)).length,
      },
    ],
    under: (row) => row.course_code,
    filters: ['department_id'],
  },
]

export default function Courses() {
  return <Records title="Courses" text="The catalog: codes, credit hours and when each course was taught." sections={sections} />
}
