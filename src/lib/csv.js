const cell = (value) => {
  let text = String(value ?? '')
  // A spreadsheet would run a name such as =SUM(A1) as a formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** Downloads rows as a file that opens in a spreadsheet. The first row holds the headings. */
export function saveCsv(name, rows) {
  // The mark in front tells Excel that the text is UTF-8.
  const url = URL.createObjectURL(new Blob(['\ufeff' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
