import { dayOf, localDate, parseDate, writeDate } from './localDate.js'

export const field = (key, label, type = 'text', settings = {}) => ({ key, label, type, ...settings })
export const optional = (key, label, type = 'text', settings = {}) =>
  field(key, label, type, { optional: true, ...settings })
export const choice = (key, label, values) => field(key, label, 'select', { values, initial: values[0] })
export const relation = (key, label, source, display, settings = {}) =>
  field(key, label, 'select', { source, display, ...settings })
export const person = (row) => [row.first_name, row.last_name].filter(Boolean).join(' ')
export const personFields = [
  field('first_name', 'First name', 'text', { length: 60 }),
  field('last_name', 'Last name', 'text', { length: 60 }),
  choice('gender', 'Gender', ['Male', 'Female']),
]
export const contact = [
  field('email', 'Email', 'email', { length: 120 }),
  optional('phone', 'Phone', 'tel', { length: 30 }),
]
export const department = relation(
  'department_id',
  'Department',
  'departments',
  (row) => row.department_name,
)
/** The academic year chosen in Settings, or else the one marked as active. New records start with it. */
function thisYear(data) {
  const years = data?.['academic-years'] ?? []
  const chosen = preferences().academicYear
  return (years.find((row) => row.year_name === chosen) ?? years.find((row) => row.status === 'Active'))?.year_id
}
export const year = relation(
  'year_id',
  'Academic year',
  'academic-years',
  (row) => row.year_name,
  { newest: (row) => row.start_date, initial: thisYear },
)
export const semester = relation('semester_id', 'Semester', 'semesters', (row) => row.semester_name, { newest: (row) => row.start_date })
export const date = (key, label, today = false) =>
  field(key, label, 'date', { initial: today ? () => localDate() : '' })
export const amount = (key, label) => field(key, label, 'number', { min: 0.01, money: true })
/** Fields that stand under one heading in the form. */
export const group = (title, ...fields) =>
  fields.flat().map((item, index) => (index ? item : { ...item, group: title }))

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
export const titleCase = (text) => text.split(' ').map(capital).join(' ')
const indexes = new WeakMap()
/** The row with that id. Each list is indexed once, so long tables stay quick to sort and search. */
export function byId(list, key, id) {
  if (!list) return undefined
  if (!indexes.has(list)) indexes.set(list, new Map())
  const known = indexes.get(list)
  if (!known.has(key)) known.set(key, new Map(list.map((row) => [String(row[key]), row])))
  return known.get(key).get(String(id))
}
const { compare } = new Intl.Collator('en', { numeric: true })
/** What a field offers, as [key, text, note]: by name, or the newest first where the field has a `newest` day. */
export const options = (field, data, form) => {
  if (field.values) return field.values.map((value) => [value, value])
  return (data[field.source] || [])
    .filter((row) => !field.accept || field.accept(row, data, form))
    .map((row) => [String(field.newest?.(row, data) ?? ''), [row[field.key], field.display(row, data), field.note?.(row, data)]])
    .sort(([a, one], [b, two]) => compare(b, a) || compare(one[1], two[1]))
    .map(([, item]) => item)
}
export function displayValue(field, row, data) {
  const value = row[field.key]
  if (value == null || value === '') return ''
  if (field.source) {
    const record = byId(data[field.source], field.key, value)
    return record ? field.display(record, data) : '#' + value
  }
  if (field.type === 'date') return dayOf(value)
  return value
}
/**
 * The columns of a table. Each is the key of a field, or an object with a `key` and a `label` and one of:
 * `value(row, data)`; `pill(row, data)`, a [text, tone]; `who(row, data)`, a student or teacher.
 * `alert(row)` turns a value red and `Show` draws the cell itself.
 */
export const columnsOf = ({ fields, columns }) =>
  columns.map((column) => {
    if (column === 'name') return { key: 'name', label: 'Name', value: person }
    const its = typeof column === 'string' ? { key: column } : column
    if (its.value) return its
    if (its.pill) return { ...its, value: (row, data) => its.pill(row, data)?.[0] ?? '' }
    if (its.who) return { ...its, value: (row, data) => (its.who(row, data) ? person(its.who(row, data)) : '') }
    const known = fields.find((item) => item.key === its.key)
    return {
      label: known.label,
      right: known.type === 'number',
      field: known,
      value: (row, data) => displayValue(known, row, data),
      ...its,
    }
  })
/** The heading of a record: what stands in the first column. */
export const titleOf = (config, row, data) =>
  String(columnsOf(config)[0].value(row, data) || '#' + row[config.id])
/** The record in a sentence, such as "the payment from Zahra Ahmadi". */
export const nameOf = (config, row, data) => {
  const title = titleOf(config, row, data)
  return config.called ? config.called(title) : title
}
/** "Add Student", or the words the section has for it: ["Schedule Exam", "scheduled"]. */
export const addWords = (config) => config.adding ?? ['Add ' + titleCase(config.singular), 'added']

const pages = {
  students: '/students/',
  teachers: '/teachers/',
  departments: '/departments?record=',
  courses: '/courses?record=',
  'course-offerings': '/course-offerings?record=',
  'academic-years': '/academic-years?record=',
  semesters: '/academic-years?tab=semesters&record=',
  exams: '/exams?record=',
  'fee-types': '/finance?tab=fee-types&record=',
  'student-invoices': '/finance?tab=student-invoices&record=',
  payments: '/finance?tab=payments&record=',
}
/** Where a record of another table opens. */
export const linkTo = (endpoint, id) => (pages[endpoint] && id != null ? pages[endpoint] + id : undefined)

/** An amount as a form shows it: 35, or 1000.50. */
export const cents = (value) => (value === '' || Number.isInteger(Number(value)) ? value : Number(value).toFixed(2))
export function buildForm(fields, row, data) {
  return Object.fromEntries(
    fields.map((f) => {
      const initial = typeof f.initial === 'function' ? f.initial(data) : f.initial
      const value = row ? (row[f.key] ?? '') : (initial ?? '')
      return [f.key, f.type === 'date' ? dayOf(value) : f.money ? cents(value) : value]
    }),
  )
}
/** What was typed as a number. "1,250.50" counts too, because the app writes amounts that way. */
const numberIn = (text) => Number(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) ? text.replaceAll(',', '') : text)
const missing = { select: 'Choose one.', date: 'Pick a date.', number: 'Enter a number.' }
function problem(f, value) {
  if (!value) return f.optional ? '' : missing[f.type] ?? 'Enter the ' + f.label.toLowerCase() + '.'
  if (f.type === 'date' && !parseDate(value)) return 'Enter a real date, like 2026-09-05.'
  if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(value)) return 'Enter an email address, like name@example.edu.'
  if (f.type !== 'number') return ''
  const number = numberIn(value)
  if (!Number.isFinite(number)) return 'Enter a number.'
  if (f.min != null && number < f.min) return 'Enter ' + f.min + ' or more.'
  if (f.max != null && number > f.max) return 'Enter ' + f.max + ' or less.'
  return f.whole && !Number.isInteger(number) ? 'Enter a whole number.' : ''
}
/** A message for every field that cannot be saved yet. Empty when the form is ready. */
export function fieldErrors(fields, form) {
  return Object.fromEntries(
    fields.map((f) => [f.key, problem(f, String(form[f.key] ?? '').trim())]).filter(([, message]) => message),
  )
}
export function buildPayload(fields, form) {
  return Object.fromEntries(
    fields.map((f) => {
      const value = String(form[f.key] ?? '').trim()
      if (!value) return [f.key, null]
      if (f.type === 'number' || f.source) return [f.key, numberIn(value)]
      // ORDS refuses a plain 2026-09-05 for an Oracle DATE.
      return [f.key, f.type === 'date' ? value + 'T00:00:00Z' : value]
    }),
  )
}
export function preferences() {
  try {
    return JSON.parse(localStorage.getItem('universitySettings')) || {}
  } catch {
    return {}
  }
}
export const universityName = () => preferences().universityName || 'University Management System'
export const currency = () => preferences().currency || 'USD'
/** Attendance below this share needs attention. Set in Settings. */
export const attendanceLevel = () => Number(preferences().attendanceLevel) || 75
export function money(value, digits = 2) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency(),
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}
/** 32,570 as "33k", for the axis of a chart. */
export const compact = (value) => (value >= 1000 ? Math.round(value / 1000) + 'k' : String(value))
/** A date the way Settings says: "Dec 26, 2026" or one of the forms with dashes. */
export function formatDate(value, weekday = false) {
  const day = dayOf(value)
  if (!parseDate(day)) return '—'
  const [y, m, d] = day.split('-')
  const dashes = { 'YYYY-MM-DD': [y, m, d], 'DD-MM-YYYY': [d, m, y], 'MM-DD-YYYY': [m, d, y] }[preferences().dateFormat]
  const text = dashes ? dashes.join('-') : writeDate(day)
  return weekday ? writeDate(day, { weekday: 'short' }) + ', ' + text : text
}
