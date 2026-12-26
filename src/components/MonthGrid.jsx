import { cx } from '../lib/cx'
import { localDate, parseDate, shortDate, writeDate } from '../lib/localDate'
import { preferences } from '../lib/records'
import { Swap } from './ui'

const BOX = {
  green: 'border-leaf-200 bg-leaf-50',
  amber: 'border-amber-edge bg-amber-soft',
  rose: 'border-rose-edge bg-rose-soft',
  sky: 'border-sky-edge bg-sky-soft',
  grey: 'border-line bg-card',
}
const TEXT = { green: 'text-leaf-700', amber: 'text-amber-deep', rose: 'text-rose-deep', sky: 'text-sky-deep', grey: 'text-ink' }
const DOT = { green: 'bg-leaf', amber: 'bg-sun', rose: 'bg-rose', sky: 'bg-sky', grey: 'bg-edge-2' }

function Entry({ entry: { text, note, tone, onOpen } }) {
  const Tag = onOpen ? 'button' : 'span'
  return (
    <Tag
      {...(onOpen && { type: 'button', onClick: onOpen })}
      className={cx('block w-full min-w-0 text-left', onOpen && 'rounded transition-opacity hover:opacity-70')}
    >
      <span className={cx('block truncate text-[12px] font-semibold', TEXT[tone])}>{text}</span>
      {note && <span className="num block truncate text-[11.5px] text-ink-2">{note}</span>}
    </Tag>
  )
}

/**
 * One month as a calendar. `entries` maps a day to what is on it: { key, text, note, tone, onOpen }.
 * The first entry gives the day its colour. A phone shows small squares, and below them the days one by one.
 */
export default function MonthGrid({ month, entries }) {
  const first = parseDate(month + '-01')
  const start = Number(preferences().weekStart ?? 6)
  const blanks = (first.getDay() - start + 7) % 7
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const days = Array.from({ length }, (_, index) => month + '-' + String(index + 1).padStart(2, '0'))
  // Any week will do for the names of the days. This one starts on a Sunday.
  const names = Array.from({ length: 7 }, (_, index) => writeDate('2026-02-0' + (((start + index) % 7) + 1), { weekday: 'short' }))
  const today = localDate()
  const listed = days.filter((day) => entries.get(day)?.some((entry) => entry.onOpen))
  return (
    <div className="rounded-2xl bg-card p-3 shadow-card">
      <div className="mb-1.5 grid grid-cols-7 gap-1.5 max-sm:gap-1">
        {names.map((name) => <span key={name} className="px-2 py-1 text-[12.5px] font-semibold text-ink-2 max-sm:px-0 max-sm:text-center">{name}</span>)}
      </div>
      <Swap id={month} y={6} className="grid grid-cols-7 gap-1.5 max-sm:gap-1">
        {Array.from({ length: blanks }, (_, index) => <span key={'blank' + index} />)}
        {days.map((day) => {
          const list = entries.get(day) ?? []
          return (
            <div
              key={day}
              className={cx(
                'flex min-h-[86px] min-w-0 flex-col rounded-xl border p-2 max-sm:min-h-11 max-sm:items-center max-sm:justify-center max-sm:rounded-lg max-sm:p-0',
                list.length ? BOX[list[0].tone] : 'border-transparent bg-mist',
                day === today && 'ring-2 ring-leaf-500 ring-offset-1 ring-offset-card',
              )}
            >
              <span className="flex items-center justify-between">
                <span className={cx('num text-[13px] font-semibold', !list.length && 'text-ink-3')}>{Number(day.slice(8))}</span>
                {list.length > 0 && <span className={cx('size-2 rounded-full max-sm:hidden', DOT[list[0].tone])} />}
              </span>
              <span className="mt-auto grid gap-1 pt-1 max-sm:hidden">
                {list.map((entry) => <Entry key={entry.key} entry={entry} />)}
                {!list.length && day === today && <span className="text-[11.5px] text-ink-3">Today</span>}
              </span>
            </div>
          )
        })}
      </Swap>
      {listed.length > 0 && (
        <ul className="mt-3 border-t border-line sm:hidden">
          {listed.map((day) => (
            <li key={day} className="flex gap-4 border-b border-line py-2.5 last:border-0">
              <span className="num w-20 shrink-0 text-[12.5px] text-ink-2">{shortDate(day)}</span>
              <span className="grid min-w-0 flex-1 gap-1.5">{entries.get(day).map((entry) => <Entry key={entry.key} entry={entry} />)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
