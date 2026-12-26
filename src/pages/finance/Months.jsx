import { Fragment, useMemo, useState } from 'react'
import {
  AlarmClock, BadgeCheck, Banknote, CalendarClock, CalendarRange, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Coins,
  Download, Info, ReceiptText, Users,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import {
  Button, Card, CountUp, Empty, Fact, IconTile, Money, Pick, Pill, Rise, Scroll, Search, Status, Swap,
} from '../../components/ui'
import { balances, count, isOverdue } from '../../lib/campus'
import { saveCsv } from '../../lib/csv'
import { cx } from '../../lib/cx'
import { dateRange, dayOf, shortDate, writeDate } from '../../lib/localDate'
import { rowIn, spring } from '../../lib/motion'
import { byId, currency, person } from '../../lib/records'
import { useActiveInView } from '../../lib/useActiveInView'
import { useMore } from '../../lib/useMore'
import { useUrl } from '../../lib/useUrl'
import FeeDialogs from './FeeDialogs'

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0)
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const monthName = (month) => writeDate(month, { month: 'long', year: 'numeric' })

/** The invoices of every month they were issued in, oldest month first. */
function byMonth(data) {
  const owed = balances(data['student-invoices'], data.payments)
  const months = new Map()
  for (const invoice of data['student-invoices']) {
    const month = dayOf(invoice.issue_date).slice(0, 7)
    const student = byId(data.students, 'student_id', invoice.student_id)
    const left = owed.get(Number(invoice.invoice_id))
    if (!months.has(month)) months.set(month, [])
    months.get(month).push({
      ...invoice,
      student,
      name: student ? person(student) : 'Student #' + invoice.student_id,
      department: byId(data.departments, 'department_id', student?.department_id)?.department_name ?? '',
      fee: byId(data['fee-types'], 'fee_type_id', invoice.fee_type_id)?.fee_name ?? 'Fee',
      owed: left,
      paid: Number(invoice.amount) - left,
    })
  }
  return [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, rows]) => ({
    month,
    rows: rows.sort((a, b) => a.fee.localeCompare(b.fee) || a.name.localeCompare(b.name)),
    open: rows.filter((row) => row.status !== 'Paid'),
    late: rows.filter((row) => isOverdue(row)),
  }))
}

// ------------------------------------------------------------------ the row of months
function MonthTiles({ months, value, onChange }) {
  const scroller = useActiveInView(value)
  const arrow = (label, Icon, way) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => scroller.current.scrollBy({ left: way * 360, behavior: 'smooth' })}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-card text-ink-2 shadow-card hover:bg-fog"
    >
      <Icon size={18} />
    </button>
  )
  const many = months.length > 7
  return (
    <Rise className="flex items-center gap-2">
      {many && arrow('Earlier months', ChevronLeft, -1)}
      <div ref={scroller} className={cx('flex flex-1 gap-3 overflow-x-auto py-2 [scrollbar-width:none]', many ? 'px-1' : '-mx-1 px-1')}>
        {months.map(({ month, open, late }, index) => {
          const active = month === value
          return (
            <motion.button
              key={month}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(month)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: index * 0.04 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              className="relative flex w-[132px] shrink-0 flex-col items-start rounded-2xl bg-card p-3.5 text-left shadow-card"
            >
              {active && <motion.span layoutId="month-ring" transition={spring} className="absolute inset-0 rounded-2xl ring-2 ring-leaf-600" />}
              <span className={cx('display grid h-[52px] w-[60px] place-items-center rounded-xl text-[19px] transition-colors', active ? 'bg-brand text-white' : 'bg-mist text-ink')}>
                {writeDate(month, { month: 'short' })}
              </span>
              <span className="mt-2.5 text-[13.5px] font-semibold text-leaf-700">{writeDate(month, { month: 'long' })}</span>
              <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                <span className={cx('size-1.5 rounded-full', late.length ? 'bg-rose' : open.length ? 'bg-sun' : 'bg-leaf')} />
                {month.slice(0, 4)}, {open.length ? open.length + ' open' : 'all paid'}
              </span>
            </motion.button>
          )
        })}
      </div>
      {many && arrow('Later months', ChevronRight, 1)}
    </Rise>
  )
}

// ------------------------------------------------------------------ what needs attention
function reminders({ rows, open, late }) {
  const waiting = open.filter((row) => !late.includes(row))
  const partly = open.filter((row) => row.paid > 0)
  const next = waiting.map((row) => row.due_date).sort()[0]
  return [
    late.length
      ? { tone: 'warn', text: count(late.length, 'invoice is', 'invoices are') + ' past due', to: '/finance?tab=student-invoices&view=overdue', action: 'Review' }
      : { tone: 'done', text: 'No invoice of this month is past due' },
    waiting.length > 0 && { tone: 'info', text: count(waiting.length, 'invoice is', 'invoices are') + ' still open, the first ' + (waiting.length === 1 ? 'is' : 'are') + ' due ' + shortDate(next) },
    partly.length > 0 && { tone: 'info', text: count(partly.length, 'invoice has', 'invoices have') + ' a first payment and a rest to pay' },
    open.length === 0 && { tone: 'done', text: 'All ' + count(rows.length, 'invoice') + ' of this month are paid' },
  ].filter(Boolean)
}
const LOOK = { warn: [CircleAlert, 'text-amber-deep'], info: [Info, 'text-sky'], done: [CircleCheck, 'text-leaf-600'] }

function Reminders({ month }) {
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-[14.5px] font-semibold text-leaf-700"><AlarmClock size={16} />Where this month stands</h3>
      <ul>
        {reminders(month).map(({ tone, text, to, action }, index) => {
          const [Icon, color] = LOOK[tone]
          return (
            <motion.li
              key={text}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + index * 0.05 }}
              className="flex items-center gap-3 border-b border-line py-2.5 last:border-0"
            >
              <Icon size={18} className={cx('shrink-0', color)} />
              <span className={cx('flex-1 text-[13.5px]', tone === 'done' && 'text-ink-3 line-through decoration-edge')}>{text}</span>
              {to && <Link to={to} className="link text-[13px] font-semibold">{action}</Link>}
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}

function SideFact({ icon, label, children }) {
  return (
    <li className="flex items-center gap-3">
      <IconTile icon={icon} size={34} />
      <span>
        <span className="block text-[13.5px] font-semibold">{children}</span>
        <span className="block text-[12px] text-ink-3">{label}</span>
      </span>
    </li>
  )
}

// ------------------------------------------------------------------ the sheet
function exportSheet(month, rows) {
  saveCsv('invoices-' + month, [
    ['Invoice #', 'Student #', 'Student', 'Department', 'Fee type', 'Issued', 'Due', 'Status', 'Billed', 'Paid', 'Still owed'],
    ...rows.map((row) => [
      row.invoice_id, row.student_id, row.name, row.department, row.fee, dayOf(row.issue_date), dayOf(row.due_date), row.status,
      Number(row.amount), row.paid, row.owed,
    ]),
  ])
}

function Sheet({ month: { month, rows, open }, onOpen }) {
  const [query, setQuery] = useState('')
  const [fee, setFee] = useState('all')
  const fees = [...new Set(rows.map((row) => row.fee))]
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = rows.filter((row) =>
    (fee === 'all' || row.fee === fee) && words.every((word) => (row.name + ' ' + row.department + ' #' + row.invoice_id).toLowerCase().includes(word)))
  const { limit, end, more, restart } = useMore(shown.length)
  const status = (name) => rows.filter((row) => row.status === name).length
  const amount = (value, className) => <td className={cx('right num whitespace-nowrap', className)}>{cents.format(value)}</td>
  return (
    <Card pad={false}>
      <div className="grid grid-cols-1 gap-6 border-b border-line p-6 lg:grid-cols-[auto_1fr]">
        <div className="text-center lg:pr-8 lg:text-left">
          <p className="text-[13px] font-semibold text-ink-2">Total billed</p>
          <p className="display text-[40px] text-leaf-700">
            <span className="mr-2 text-xl font-medium opacity-60">{currency()}</span>
            <CountUp value={sum(rows, 'amount')} duration={1.2} />
          </p>
          <p className="text-[13px] text-ink-3">to {count(new Set(rows.map((row) => row.student_id)).size, 'student')}, {monthName(month)}</p>
        </div>
        <dl className="grid grid-cols-2 content-center gap-3 sm:grid-cols-5">
          {[
            ['Collected', <Money key="paid" value={sum(rows, 'paid')} />],
            ['Still owed', <Money key="owed" value={sum(rows, 'owed')} />, open.length > 0],
            ['Paid', status('Paid')],
            ['Partly paid', status('Partial')],
            ['Unpaid', status('Unpaid')],
          ].map(([label, value, red]) => (
            <div key={label} className="rounded-xl border border-line px-3.5 py-2.5">
              <dt className="text-[12.5px] text-ink-2">{label}</dt>
              <dd className={cx('num font-semibold', red && 'text-rose-deep')}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-5 pt-4">
        <Search label="Search by name" value={query} onChange={(text) => { setQuery(text); restart() }} className="w-60 max-sm:w-full" />
        {fees.length > 1 && (
          <div className="w-48 max-sm:w-full">
            <Pick look="pill" label="Fee type" value={fee} onChange={(next) => { setFee(next); restart() }} choices={[['all', 'All fee types'], ...fees.map((name) => [name, name])]} />
          </div>
        )}
        <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={shown.length + ' invoices'}><Users size={15} />{shown.length}</span>
        <Button size="sm" icon={Download} className="ml-auto" disabled={!shown.length} onClick={() => exportSheet(month, shown)}>Export CSV</Button>
      </div>

      {!shown.length ? (
        <Empty icon={ReceiptText} title="No invoice matches" action={<Button onClick={() => { setQuery(''); setFee('all') }}>Clear Search and Filters</Button>}>Try another name.</Empty>
      ) : (
        <Scroll kind="across">
          <div className="p-5 pt-3">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th><th>Invoice</th><th>Due</th><th className="right">Billed</th><th className="right">Paid</th><th className="right">Still owed</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="font-semibold">
                  <td>Total</td><td /><td />
                  {amount(sum(shown, 'amount'))}{amount(sum(shown, 'paid'))}{amount(sum(shown, 'owed'), 'text-leaf-700')}<td />
                </tr>
                {shown.slice(0, limit).map((row, index) => (
                  <Fragment key={row.invoice_id}>
                    {shown[index - 1]?.fee !== row.fee && (
                      <tr><td colSpan={7} className="!border-b-0 !pt-5 !pb-1 text-[13px] font-semibold text-leaf-700">{row.fee}</td></tr>
                    )}
                    <motion.tr
                      {...rowIn(index)}
                      onClick={() => onOpen(row.invoice_id)}
                      className="cursor-pointer transition-colors hover:bg-mist"
                    >
                      <td>
                        <span className="flex items-center gap-3">
                          <Avatar person={row.student} size={36} />
                          <span>
                            <button type="button" className="text-left font-semibold text-link hover:underline">{row.name}</button>
                            <span className="block text-[12.5px] text-ink-2">{row.department}</span>
                          </span>
                        </span>
                      </td>
                      <td className="num text-ink-2">#{row.invoice_id}</td>
                      <td className={cx('num whitespace-nowrap', isOverdue(row) ? 'font-medium text-rose-deep' : 'text-ink-2')}>{writeDate(row.due_date)}</td>
                      {amount(row.amount)}
                      {amount(row.paid, 'text-ink-2')}
                      {amount(row.owed, row.owed ? 'font-semibold' : 'text-ink-3')}
                      <td><Status>{row.status}</Status></td>
                    </motion.tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Scroll>
      )}
      {more && <div className="relative"><span ref={end} className="pointer-events-none absolute bottom-0 left-0 h-[900px] w-px" /></div>}
    </Card>
  )
}

// ------------------------------------------------------------------ the tab
/** The invoices of one month: how far they are paid, what needs attention, and the sheet. */
export default function Months({ data }) {
  const [params, change] = useUrl()
  const [at, setAt] = useState(null)
  const months = useMemo(() => byMonth(data), [data])
  const chosen = months.find((item) => item.month === params.get('month')) ?? months.at(-1)
  if (!chosen) {
    return (
      <Card>
        <Empty icon={ReceiptText} title="No invoices yet" action={<Button variant="primary" to="/finance?tab=student-invoices&new=1">Create Invoice</Button>}>
          Every month with invoices gets its own sheet here.
        </Empty>
      </Card>
    )
  }
  const { month, rows, open, late } = chosen
  const ids = new Set(rows.map((row) => Number(row.invoice_id)))
  const last = data.payments.filter((item) => ids.has(Number(item.invoice_id))).map((item) => item.payment_date).sort().at(-1)
  const days = (key) => rows.map((row) => row[key]).sort()
  const between = (list) => (dayOf(list[0]) === dayOf(list.at(-1)) ? writeDate(list[0]) : dateRange(list[0], list.at(-1)))
  return (
    <>
      <MonthTiles months={months} value={month} onChange={(next) => change({ month: next === months.at(-1).month ? null : next })} />
      <Swap id={month} y={10} className="mt-5 grid grid-cols-1 gap-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="!p-6">
            <div className="flex flex-wrap items-center gap-4">
              <IconTile icon={ReceiptText} size={48} />
              <div className="min-w-0 flex-1 basis-48">
                <h2 className="display text-[24px] text-leaf-700">{monthName(month)} Invoices</h2>
                <p className="text-[13.5px] text-ink-2">{[...new Set(rows.map((row) => row.fee))].join(', ')}</p>
              </div>
              <Pill tone={late.length ? 'rose' : open.length ? 'amber' : 'green'} dot>
                {late.length ? late.length + ' past due' : open.length ? open.length + ' open' : 'All paid'}
              </Pill>
            </div>
            <div className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Fact icon={Users} label="Invoices paid">{rows.length - open.length}/{rows.length}</Fact>
              <Fact icon={Coins} label="Billed"><Money value={sum(rows, 'amount')} /></Fact>
              <Fact icon={BadgeCheck} label="Collected"><Money value={sum(rows, 'paid')} /></Fact>
            </div>
            <Reminders month={chosen} />
          </Card>

          <Card className="grid grid-cols-1 content-start gap-3">
            <Button variant="primary" size="lg" full disabled={!open.length} onClick={() => setAt({ payment: { preset: { invoice_id: (late[0] ?? open[0]).invoice_id } } })}>
              Record Payment
            </Button>
            <Button full to={'/finance?tab=student-invoices&view=' + (late.length ? 'overdue' : 'open')}>{late.length ? 'See Past Due' : 'See Open Invoices'}</Button>
            <p className="flex items-start gap-2 text-[12.5px] text-ink-3">
              <Info size={14} className="mt-0.5 shrink-0" />
              {open.length ? 'An invoice changes to Partial or Paid by itself when its payment is recorded.' : 'Nothing is left to collect for this month.'}
            </p>
            <ul className="mt-1 grid gap-3 border-t border-line pt-4">
              <SideFact icon={CalendarRange} label="Issued">{between(days('issue_date'))}</SideFact>
              <SideFact icon={CalendarClock} label="Due">{between(days('due_date'))}</SideFact>
              {last && <SideFact icon={Banknote} label="Last payment">{writeDate(last)}</SideFact>}
            </ul>
          </Card>
        </div>
        <Sheet key={month} month={chosen} onOpen={(id) => setAt({ invoice: { id } })} />
      </Swap>
      <FeeDialogs data={data} at={at} onMove={setAt} />
    </>
  )
}
