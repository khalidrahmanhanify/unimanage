import { CalendarRange } from 'lucide-react'
import Records from '../../components/Records'
import Months from './Months'
import { feeTypes, invoices, payments } from './sections'

const sections = [
  { key: 'months', title: 'By Month', icon: CalendarRange, Page: Months, adds: 'student-invoices' },
  invoices,
  payments,
  feeTypes,
]

export default function Finance() {
  return <Records title="Finance" text="What students were billed each month, what came in and what is still open." sections={sections} />
}
