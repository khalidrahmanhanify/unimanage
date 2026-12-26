import { useMemo, useState } from 'react'
import MonthGrid from '../../components/MonthGrid'
import RecordDialogs from '../../components/RecordDialogs'
import { MonthPicker, Rise } from '../../components/ui'
import { classIndex, count } from '../../lib/campus'
import { dayOf, localDate, writeDate } from '../../lib/localDate'
import { exams, stateOf } from './sections'

const legend = [['bg-leaf', 'This week'], ['bg-sky', 'Later'], ['bg-sun', 'Waits for marks'], ['bg-edge-2', 'Marked']]

/** Every exam on the day it takes place. */
export default function ExamCalendar({ data }) {
  const [at, setAt] = useState(null)
  const [month, setMonth] = useState(() => localDate().slice(0, 7))
  const entries = useMemo(() => {
    const classes = classIndex(data)
    const days = new Map()
    for (const row of data.exams) {
      const day = dayOf(row.exam_date)
      const its = classes.get(Number(row.offering_id))
      if (!days.has(day)) days.set(day, [])
      days.get(day).push({
        key: row.exam_id, text: row.exam_name, note: its?.code, tone: stateOf(row, data)[1], onOpen: () => setAt({ id: row.exam_id }),
      })
    }
    return days
  }, [data])
  const here = [...entries].filter(([day]) => day.startsWith(month)).reduce((sum, [, list]) => sum + list.length, 0)
  return (
    <div className="grid grid-cols-1 gap-4">
      <Rise className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <MonthPicker value={month} onChange={setMonth} />
          <p className="text-[13px] text-ink-2" role="status">{count(here, 'exam')} in {writeDate(month, { month: 'long' })}</p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-2">
          {legend.map(([color, label]) => <li key={label} className="flex items-center gap-1.5"><span className={'size-2.5 rounded-full ' + color} />{label}</li>)}
        </ul>
      </Rise>
      <Rise><MonthGrid month={month} entries={entries} /></Rise>
      <RecordDialogs config={exams} data={data} at={at} onMove={setAt} />
    </div>
  )
}
