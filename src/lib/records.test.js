import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  amount, field, department, buildForm, buildPayload, columnsOf, date, fieldErrors, nameOf, optional, options, year,
} from './records.js'

test('preserves Oracle timestamps and numeric foreign keys on student edits', () => {
  const fields = [
    department,
    field('date_of_birth', 'Birthday', 'date'),
    optional('phone', 'Phone'),
  ]
  const form = buildForm(fields, {
    department_id: 2,
    date_of_birth: '2004-02-29T00:00:00Z',
    phone: null,
  })
  assert.equal(form.date_of_birth, '2004-02-29')
  assert.deepEqual(buildPayload(fields, { ...form, department_id: '4' }), {
    department_id: 4,
    date_of_birth: '2004-02-29T00:00:00Z',
    phone: null,
  })
})
test('every date is sent as midnight UTC, the only form ORDS accepts, and zero marks survive', () => {
  const fields = [date('exam_date', 'Date'), optional('held_on', 'Held on', 'date'), field('marks', 'Marks', 'number')]
  const form = buildForm(fields, { exam_date: '2027-05-12T00:00:00Z', held_on: null, marks: 0 })
  assert.deepEqual(form, { exam_date: '2027-05-12', held_on: '', marks: 0 })
  assert.deepEqual(buildPayload(fields, form), { exam_date: '2027-05-12T00:00:00Z', held_on: null, marks: 0 })
})
test('names every field that still needs a value, so the form can point at them', () => {
  const fields = [field('name', 'Name'), date('day', 'Day'), field('marks', 'Marks', 'number', { min: 1, max: 100 }), optional('note', 'Note')]
  assert.deepEqual(fieldErrors(fields, { name: '  ', day: '2027-02-30', marks: 0, note: '' }), {
    name: 'Enter the name.',
    day: 'Enter a real date, like 2026-09-05.',
    marks: 'Enter 1 or more.',
  })
  assert.deepEqual(fieldErrors(fields, { name: 'Quiz', day: '2027-02-28', marks: 100, note: '' }), {})
  assert.equal(fieldErrors(fields, { name: 'Quiz', day: '2027-02-28', marks: 101 }).marks, 'Enter 100 or less.')
  assert.equal(fieldErrors([field('email', 'Email', 'email')], { email: 'nobody' }).email, 'Enter an email address, like name@example.edu.')
})
test('offers choices by name, and years with the newest first', () => {
  const data = {
    departments: [{ department_id: 1, department_name: 'Law' }, { department_id: 2, department_name: 'Economics' }],
    'academic-years': [
      { year_id: 1, year_name: '2025-2026', start_date: '2025-09-01T00:00:00Z' },
      { year_id: 2, year_name: '2026-2027', start_date: '2026-09-01T00:00:00Z' },
    ],
  }
  assert.deepEqual(options(department, data).map(([key, text]) => [key, text]), [[2, 'Economics'], [1, 'Law']])
  assert.deepEqual(options(year, data).map(([key]) => key), [2, 1])
})
test('reads amounts with commas, but only where they separate thousands', () => {
  const fields = [field('amount', 'Amount', 'number', { min: 0.01 })]
  assert.deepEqual(buildPayload(fields, { amount: '1,250.50' }), { amount: 1250.5 })
  assert.deepEqual(fieldErrors(fields, { amount: '12,345,678' }), {})
  assert.equal(fieldErrors(fields, { amount: '1,25' }).amount, 'Enter a number.')
})
test('fills an amount into a form with two decimals, or none', () => {
  const fields = [amount('amount', 'Amount')]
  assert.deepEqual(buildForm(fields, { amount: 1000.5 }), { amount: '1000.50' })
  assert.deepEqual(buildForm(fields, { amount: 35 }), { amount: 35 })
  assert.deepEqual(buildForm(fields), { amount: '' })
})

test('starts new records in the active academic year', () => {
  const data = { 'academic-years': [
    { year_id: 1, year_name: '2025-2026', status: 'Inactive' },
    { year_id: 2, year_name: '2026-2027', status: 'Active' },
  ] }
  assert.deepEqual(buildForm([year], null, data), { year_id: 2 })
  assert.deepEqual(buildForm([year], { year_id: 1 }, data), { year_id: 1 })
  assert.deepEqual(buildForm([year]), { year_id: '' })
})

test('columns take their heading and value from the field, and a record is named by the first one', () => {
  const config = {
    id: 'course_id',
    fields: [field('course_name', 'Name'), field('credit_hours', 'Credits', 'number'), department],
    columns: ['course_name', 'credit_hours', 'department_id'],
    called: (title) => 'the course ' + title,
  }
  const row = { course_id: 7, course_name: 'Networks', credit_hours: 3, department_id: 2 }
  const data = { departments: [{ department_id: 2, department_name: 'Computer Science' }] }
  const columns = columnsOf(config)
  assert.deepEqual(columns.map((column) => [column.label, column.right]), [['Name', false], ['Credits', true], ['Department', false]])
  assert.equal(columns[2].value(row, data), 'Computer Science')
  assert.equal(nameOf(config, row, data), 'the course Networks')
  assert.equal(nameOf({ ...config, called: undefined }, { course_id: 7 }, data), '#7')
})
