import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addMonths, dateRange, parseDate, shortDate, timeSince, writeDate } from './localDate.js'

test('writes the calendar day of an Oracle date, whatever the time zone', () => {
  assert.equal(writeDate('2026-12-26T00:00:00Z'), 'Dec 26, 2026')
  assert.equal(writeDate('2026-12', { month: 'long', year: 'numeric' }), 'December 2026')
  assert.equal(writeDate(null), '—')
})

test('a day that does not exist is no date', () => {
  assert.equal(parseDate('2027-02-30'), undefined)
  assert.equal(parseDate('26.12.2026'), undefined)
  assert.equal(parseDate('2028-02-29').getDate(), 29)
})

test('a short date names the year only when it is far away', () => {
  assert.equal(shortDate('2001-05-06'), 'Sun, May 6, 2001')
  assert.doesNotMatch(shortDate(new Date().toISOString()), /\d{4}/)
})

test('counts months across the end of a year', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2026-01', -1), '2025-12')
})

test('says how long ago a day was in whole years and months', () => {
  assert.equal(timeSince('2021-09-26', '2026-12-26'), '5 years, 3 months')
  assert.equal(timeSince('2025-12-26', '2026-12-26'), '1 year')
  assert.equal(timeSince('2026-11-27', '2026-12-26'), 'Less than a month')
  assert.equal(timeSince('2027-01-01', '2026-12-26'), '')
})

test('a range needs both days', () => {
  assert.match(dateRange('2026-09-05', '2027-01-28'), /^Sep 5, 2026.+Jan 28, 2027$/)
  assert.equal(dateRange('2026-09-05', ''), '—')
})
