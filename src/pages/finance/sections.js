import { Banknote, HandCoins, ReceiptText, Tags } from 'lucide-react'
import { balances, isOverdue } from '../../lib/campus'
import {
  amount, byId, cents, choice, date, field, group, money, optional, person, relation, year,
} from '../../lib/records'

const studentOf = (row, data) => byId(data.students, 'student_id', row?.student_id)
const studentName = (row, data) => {
  const student = studentOf(row, data)
  return student ? person(student) : 'Student #' + row.student_id
}
const invoiceOf = (row, data) => byId(data['student-invoices'], 'invoice_id', row.invoice_id)
const feeOf = (row, data) => byId(data['fee-types'], 'fee_type_id', row?.fee_type_id)?.fee_name ?? 'Fee'
const owedOn = (id, data) => balances(data['student-invoices'], data.payments).get(Number(id)) ?? 0
const invoicesOf = (row, data) => data['student-invoices'].filter((item) => Number(item.fee_type_id) === Number(row.fee_type_id))
const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0)

export const invoices = {
  title: 'Invoices',
  singular: 'invoice',
  endpoint: 'student-invoices',
  id: 'invoice_id',
  icon: ReceiptText,
  adding: ['Create Invoice', 'created'],
  called: (title) => 'the invoice of ' + title,
  extra: ['payments', 'departments'],
  empty: 'An invoice says what a student has to pay, and until when.',
  fields: [
    ...group(
      'Invoice',
      relation('student_id', 'Student', 'students', person, { note: (row) => '#' + row.student_id + ', ' + row.email, wide: true }),
      relation('fee_type_id', 'Fee type', 'fee-types', (row) => row.fee_name),
      year,
    ),
    ...group(
      'Amount and Dates',
      amount('amount', 'Amount'),
      { ...choice('status', 'Status', ['Unpaid', 'Partial', 'Paid']), hint: 'Changes by itself when a payment is recorded.' },
      date('issue_date', 'Issued', true),
      date('due_date', 'Due'),
    ),
  ],
  columns: [
    'student_id',
    'fee_type_id',
    'amount',
    { key: 'owed', label: 'Still owed', right: true, money: true, value: (row, data) => owedOn(row.invoice_id, data) },
    { key: 'due_date', alert: (row) => isOverdue(row) },
    'status',
  ],
  who: studentOf,
  under: (row) => 'Invoice #' + row.invoice_id,
  order: ['due_date', -1],
  views: [
    { key: 'open', text: 'Open', test: () => (row) => row.status !== 'Paid' },
    { key: 'overdue', text: 'Past Due', order: ['due_date', 1], badge: true, test: () => (row) => isOverdue(row) },
  ],
  filters: ['fee_type_id', 'status'],
  keep: ['fee_type_id', 'year_id', 'amount', 'issue_date', 'due_date'],
  action: (row, data) => owedOn(row.invoice_id, data) > 0
    && { text: 'Record Payment', to: '/finance?tab=payments&new=1&invoice_id=' + row.invoice_id },
  validate: (next) => (next.due_date < next.issue_date ? { due_date: 'Choose the issue date or a later day.' } : undefined),
}

export const payments = {
  title: 'Payments',
  singular: 'payment',
  endpoint: 'payments',
  id: 'payment_id',
  icon: Banknote,
  addIcon: HandCoins,
  adding: ['Record Payment', 'recorded'],
  called: (title) => 'the payment from ' + title,
  extra: ['students', 'fee-types'],
  empty: 'Record the first one and its invoice changes to Partial or Paid.',
  fields: [
    relation('invoice_id', 'Invoice', 'student-invoices', studentName, {
      wide: true,
      note: (row, data) => {
        const owed = owedOn(row.invoice_id, data)
        return feeOf(row, data) + ', invoice #' + row.invoice_id + ', ' + (owed ? money(owed) + ' owed' : 'paid')
      },
      accept: (row, data, form) => String(row.invoice_id) === String(form.invoice_id) || owedOn(row.invoice_id, data) > 0,
      empty: 'Every invoice is paid',
      then: (id, data) => ({ amount_paid: cents(owedOn(id, data) || '') }),
    }),
    {
      ...amount('amount_paid', 'Amount'),
      hint: (form, data) => {
        const invoice = byId(data['student-invoices'], 'invoice_id', form.invoice_id)
        return invoice && money(owedOn(invoice.invoice_id, data)) + ' of ' + money(invoice.amount) + ' is still owed on invoice #' + invoice.invoice_id + '.'
      },
    },
    date('payment_date', 'Paid on', true),
    choice('payment_method', 'Method', ['Cash', 'Bank Transfer', 'Card', 'Online']),
    optional('reference_number', 'Reference', 'text', { length: 60 }),
  ],
  columns: ['invoice_id', 'amount_paid', 'payment_date', 'payment_method', 'reference_number'],
  who: (row, data) => studentOf(invoiceOf(row, data), data),
  under: (row, data) => feeOf(invoiceOf(row, data), data) + ', invoice #' + row.invoice_id,
  order: ['payment_date', -1],
  filters: ['payment_method'],
}

export const feeTypes = {
  title: 'Fee Types',
  singular: 'fee type',
  endpoint: 'fee-types',
  id: 'fee_type_id',
  icon: Tags,
  empty: 'Tuition, registration and other things students pay for.',
  fields: [
    field('fee_name', 'Fee type', 'text', { length: 80, wide: true }),
    optional('description', 'Description', 'textarea', { length: 500 }),
  ],
  columns: [
    'fee_name',
    { key: 'invoices', label: 'Invoices', right: true, value: (row, data) => invoicesOf(row, data).length },
    { key: 'billed', label: 'Billed', right: true, money: true, value: (row, data) => sum(invoicesOf(row, data), 'amount') },
    {
      key: 'owed',
      label: 'Still owed',
      right: true,
      money: true,
      value: (row, data) => invoicesOf(row, data).reduce((total, item) => total + owedOn(item.invoice_id, data), 0),
    },
  ],
  under: (row) => row.description,
}
