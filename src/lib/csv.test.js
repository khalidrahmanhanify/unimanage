import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toCsv } from './csv.js'

test('quotes every cell, and keeps commas, quotes and empty cells apart', () => {
  assert.equal(
    toCsv([['Name', 'Owed'], ['Safi, "Zed"', 35], [null, 0]]),
    '"Name","Owed"\r\n"Safi, ""Zed""","35"\r\n"","0"',
  )
})

test('a name cannot run as a formula, and a negative number stays a number', () => {
  assert.equal(toCsv([['=SUM(A1)', '@x', -5]]), '"\'=SUM(A1)","\'@x","-5"')
})
