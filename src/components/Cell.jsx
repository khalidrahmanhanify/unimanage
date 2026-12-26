import { cx } from '../lib/cx'
import { person } from '../lib/records'
import Avatar from './Avatar'
import FieldValue from './FieldValue'
import { Money, Pill } from './ui'

/** What a column shows for a row. The columns are described in lib/records.js. */
export default function Cell({ column, row, data }) {
  const { Show, pill, who, field, money, alert, value } = column
  if (Show) return <Show row={row} data={data} />
  if (pill) {
    const its = pill(row, data)
    return its ? <Pill tone={its[1]} dot>{its[0]}</Pill> : null
  }
  if (who) {
    const its = who(row, data)
    return its
      ? <span className="flex items-center gap-2.5"><Avatar person={its} size={30} />{person(its)}</span>
      : <span className="text-ink-3">Nobody yet</span>
  }
  if (field) return <span className={cx(alert?.(row) && 'font-medium text-rose-deep')}><FieldValue plain field={field} row={row} data={data} /></span>
  const its = value(row, data)
  if (money) return its ? <Money value={its} /> : <span className="text-ink-3">—</span>
  return <span className="num">{its}</span>
}
