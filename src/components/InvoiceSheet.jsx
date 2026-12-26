import { motion } from 'motion/react'
import { balances, isOverdue } from '../lib/campus'
import { cx } from '../lib/cx'
import { shortDate, writeDate } from '../lib/localDate'
import { byId, currency, person, preferences, universityName } from '../lib/records'
import Logo from './Logo'
import { CountUp, Currency, Status } from './ui'

const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function Line({ label, note, amount, strong }) {
  return (
    <div className={cx('flex items-baseline justify-between gap-4 py-2', strong ? 'border-t border-edge font-semibold' : 'border-b border-line last:border-0')}>
      <span>
        {label}
        {note && <span className="ml-2 text-[12.5px] font-normal text-ink-3">{note}</span>}
      </span>
      <span className="num whitespace-nowrap">{cents.format(amount)}</span>
    </div>
  )
}

/** An invoice as it can be handed to the student: what was charged, what came in and what is left. */
export default function InvoiceSheet({ row, data }) {
  const student = byId(data.students, 'student_id', row.student_id)
  const fee = byId(data['fee-types'], 'fee_type_id', row.fee_type_id)?.fee_name ?? 'Fee'
  const payments = data.payments
    .filter((item) => Number(item.invoice_id) === Number(row.invoice_id))
    .sort((a, b) => a.payment_date.localeCompare(b.payment_date))
  const paid = payments.reduce((sum, item) => sum + Number(item.amount_paid), 0)
  const owed = balances(data['student-invoices'], data.payments).get(Number(row.invoice_id)) ?? 0
  const { address, phone, email } = preferences()
  const reach = [address, phone, email].filter(Boolean).join(', ')
  const facts = [
    ['Issued', writeDate(row.issue_date)],
    ['Due', writeDate(row.due_date)],
    ['Academic year', byId(data['academic-years'], 'year_id', row.year_id)?.year_name],
    ['Department', byId(data.departments, 'department_id', student?.department_id)?.department_name],
  ]
  const note = !owed
    ? payments.length ? 'Last payment ' + shortDate(payments.at(-1).payment_date) : 'Nothing left to pay'
    : isOverdue(row) ? 'Past due since ' + shortDate(row.due_date, { weekday: false }) : 'Due ' + shortDate(row.due_date)
  return (
    <div className="print-area rounded-2xl border border-line bg-card p-6 max-sm:p-4">
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div className="min-w-0">
          <Logo size={20} />
          <p className="mt-2 text-[13px] font-semibold text-ink-2">{universityName()}</p>
          {reach && <p className="text-[12.5px] text-ink-3">{reach}</p>}
          <p className="display mt-3 text-xl text-ink">{student ? person(student) : 'Student #' + row.student_id}</p>
          <p className="text-[13px] text-ink-2">Student #{row.student_id}</p>
          <p className="truncate text-[13px] text-ink-3">{student?.email}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="display text-xl text-leaf-700">Invoice #{row.invoice_id}</p>
          <p className="text-[13px] text-ink-2">{fee}</p>
          <p className="mt-1.5"><Status>{row.status}</Status></p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-line py-4 text-[13px] sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}><dt className="text-ink-3">{label}</dt><dd className="text-[14px] font-semibold">{value || '—'}</dd></div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-x-8 gap-y-4 pt-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[13px] font-semibold text-leaf-700">Charged ({currency()})</p>
          <Line label={fee} amount={Number(row.amount)} />
          <Line label="Total" amount={Number(row.amount)} strong />
        </div>
        <div>
          <p className="mb-1 text-[13px] font-semibold text-leaf-700">Paid ({currency()})</p>
          {payments.map((item) => (
            <Line key={item.payment_id} label={shortDate(item.payment_date, { weekday: false })} note={item.payment_method} amount={Number(item.amount_paid)} />
          ))}
          {!payments.length && <p className="border-b border-line py-2 text-ink-3 last:border-0">Nothing yet</p>}
          <Line label="Total" amount={paid} strong />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-brand px-5 py-4 text-white"
      >
        <div>
          <p className="text-[13px] text-white/80">{owed ? 'Still owed' : 'Paid in full'}</p>
          <p className="text-[12.5px] text-white/65">{note}</p>
        </div>
        <p className="display text-[28px]"><Currency /><CountUp value={owed || paid} decimals={2} /></p>
      </motion.div>
    </div>
  )
}
