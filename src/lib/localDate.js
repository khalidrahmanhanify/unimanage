export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return date.getFullYear() + '-' + month + '-' + day
}

/** Reads YYYY-MM-DD. Noon keeps the day the same through clock changes; 2027-02-30 gives undefined. */
export function parseDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text ?? '')) return undefined
  const date = new Date(text + 'T12:00:00')
  return localDate(date) === text ? date : undefined
}

/** The calendar day of an Oracle date such as 2026-12-26T00:00:00Z. */
export const dayOf = (value) => String(value ?? '').slice(0, 10)

/** The month some months after (or before) a YYYY-MM. */
export function addMonths(month, by) {
  const [year, number] = month.split('-').map(Number)
  return localDate(new Date(year, number - 1 + by, 15)).slice(0, 7)
}

// Making a formatter is slow and tables write thousands of dates, so each kind is made once.
const writers = new Map()
function writer(options) {
  const key = JSON.stringify(options)
  if (!writers.has(key)) writers.set(key, new Intl.DateTimeFormat('en-US', options))
  return writers.get(key)
}
const FULL = { month: 'short', day: 'numeric', year: 'numeric' }

/** Writes a day or a YYYY-MM month in English. `options` are those of Intl.DateTimeFormat. */
export function writeDate(value, options = FULL) {
  const text = dayOf(value)
  const date = parseDate(text.length === 7 ? text + '-01' : text)
  return date ? writer(options).format(date) : '—'
}

/** "Tue, Dec 29", with the year when it is more than half a year away. */
export function shortDate(value, { weekday = true } = {}) {
  const date = parseDate(dayOf(value))
  const far = date && Math.abs(date - Date.now()) > 183 * 86400000
  return writeDate(value, {
    month: 'short', day: 'numeric', ...(weekday && { weekday: 'short' }), ...(far && { year: 'numeric' }),
  })
}

/** How long ago a day was: "5 years, 3 months". Empty for a day that has not come. */
export function timeSince(value, on = localDate()) {
  const from = dayOf(value)
  if (!parseDate(from) || from > on) return ''
  const [year, month, day] = from.split('-').map(Number)
  const [toYear, toMonth, toDay] = on.split('-').map(Number)
  const months = (toYear - year) * 12 + toMonth - month - (toDay < day ? 1 : 0)
  if (!months) return 'Less than a month'
  return [[Math.floor(months / 12), 'year'], [months % 12, 'month']]
    .filter(([number]) => number)
    .map(([number, unit]) => number + ' ' + unit + (number === 1 ? '' : 's'))
    .join(', ')
}

/** "Sep 5, 2026 – Jan 28, 2027". What both days share is written once. */
export function dateRange(start, end) {
  const [from, to] = [start, end].map((value) => parseDate(dayOf(value)))
  return from && to ? writer(FULL).formatRange(from, to) : '—'
}
