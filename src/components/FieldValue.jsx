import { Link } from 'react-router-dom'
import { displayValue, formatDate, linkTo } from '../lib/records'
import { Money, NotGiven, Status } from './ui'

/** An address that breaks after the @ when there is little room. */
export function Email({ children }) {
  const [name, host] = children.split('@')
  return <a className="link" href={'mailto:' + children}>{name}{host != null && <>@<wbr />{host}</>}</a>
}

const statusKeys = ['status', 'student_status']

/** The value of a field the way people read it. In a table (`plain`) it holds no links. */
export default function FieldValue({ field, row, data, plain }) {
  const { key, type, source } = field
  const value = displayValue(field, row, data)
  if (value === '') return plain ? <span className="text-ink-3">—</span> : <NotGiven />
  if (statusKeys.includes(key)) return <Status>{value}</Status>
  if (field.money) return <Money value={value} />
  if (type === 'date') return <span className="num whitespace-nowrap">{formatDate(value)}</span>
  if (type === 'tel' || type === 'number') return <span className="num whitespace-nowrap">{value}</span>
  if (plain) return value
  if (type === 'email') return <Email>{value}</Email>
  const to = source && linkTo(source, row[key])
  return to ? <Link className="link" to={to}>{value}</Link> : value
}
