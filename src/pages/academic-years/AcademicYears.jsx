import { CalendarDays, CalendarRange } from 'lucide-react'
import Records from '../../components/Records'
import { currentSemester } from '../../lib/campus'
import { dayOf, localDate } from '../../lib/localDate'
import { choice, date, field, year } from '../../lib/records'

const dates = [date('start_date', 'Starts'), date('end_date', 'Ends')]
const validate = (row) =>
  row.end_date < row.start_date ? { end_date: 'Choose the start date or a later day.' } : undefined
const within = (endpoint, key) => (row, data) =>
  data[endpoint].filter((item) => Number(item[key]) === Number(row[key])).length

function stateOf(row, data) {
  const today = localDate()
  if (dayOf(row.start_date) > today) return ['Not started', 'grey']
  if (dayOf(row.end_date) < today) return ['Finished', 'grey']
  return currentSemester(data.semesters)?.semester_id === row.semester_id ? ['Running', 'green'] : ['Ending', 'amber']
}

const sections = [
  {
    title: 'Academic Years',
    singular: 'academic year',
    endpoint: 'academic-years',
    id: 'year_id',
    icon: CalendarDays,
    validate,
    empty: 'Semesters and invoices belong to an academic year.',
    fields: [
      field('year_name', 'Academic year', 'text', { length: 30 }),
      choice('status', 'Status', ['Active', 'Inactive']),
      ...dates,
    ],
    columns: [
      'year_name', 'start_date', 'end_date',
      { key: 'semesters', label: 'Semesters', right: true, value: within('semesters', 'year_id') },
      'status',
    ],
    order: ['start_date', -1],
  },
  {
    title: 'Semesters',
    singular: 'semester',
    endpoint: 'semesters',
    id: 'semester_id',
    icon: CalendarRange,
    extra: ['course-offerings'],
    validate,
    empty: 'Classes are taught in a semester.',
    fields: [field('semester_name', 'Semester', 'text', { length: 50 }), year, ...dates],
    columns: [
      'semester_name', 'year_id', 'start_date', 'end_date',
      { key: 'classes', label: 'Classes', right: true, value: within('course-offerings', 'semester_id') },
      { key: 'state', label: 'Status', pill: stateOf },
    ],
    order: ['start_date', -1],
    filters: ['year_id'],
  },
]

export default function AcademicYears() {
  return <Records title="Academic Years" text="When each year and semester starts and ends." sections={sections} />
}
