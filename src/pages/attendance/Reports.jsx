import { useState } from 'react'
import { AlarmClock, CalendarCheck, CalendarDays, CircleCheck, ClipboardCheck, TriangleAlert, UserRoundX, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { Donut, Legend, LinesChart, RankBars, StackedBars } from '../../components/charts'
import { Button, Card, CountUp, Empty, Meter, Pill, Scroll, SectionTitle, StatTile, Toggle } from '../../components/ui'
import { attendanceRate, count, percent, recordsByEnrollment, standing } from '../../lib/campus'
import { ATTENDANCE_COLORS, COLORS, TONE_COLORS } from '../../lib/colors'
import { dayOf, localDate, writeDate } from '../../lib/localDate'
import { attendanceLevel } from '../../lib/records'

const statuses = ['Present', 'Late', 'Excused', 'Absent']
const SHOWN = 15
const WORST = 6

/** The marks of a list added up: how many of each status, and the share that was present. */
function sum(records) {
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]))
  for (const row of records) counts[row.status] = (counts[row.status] ?? 0) + 1
  return { ...counts, total: records.length, rate: attendanceRate(records), onTime: percent(records.length - counts.Late - counts.Absent, records.length) }
}

/** The marks grouped by the first letters of their date: 10 give days, 7 give months. */
function groupBy(records, length) {
  const groups = new Map()
  for (const row of records) {
    const key = dayOf(row.attendance_date).slice(0, length)
    if (groups.has(key)) groups.get(key).push(row)
    else groups.set(key, [row])
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, rows]) => ({ key, ...sum(rows) }))
}

function Students({ rows, level }) {
  return (
    <Card className="mt-5" pad={false}>
      <SectionTitle icon={Users} className="p-5 pb-0">Every student, the lowest first</SectionTitle>
      <Scroll kind="across">
        <div className="px-4 pb-4">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th><th>Attendance</th>
                {statuses.map((status) => <th key={status} className="right">{status}</th>)}
                <th>Standing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const { label, tone } = standing(row.rate, level)
                return (
                  <tr key={row.enrollment_id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar person={row.student} size={36} />
                        <div>
                          <Link to={'/students/' + row.student_id + '?tab=attendance'} className="font-semibold text-link hover:underline">{row.name}</Link>
                          <p className="text-[12.5px] text-ink-2">{count(row.total, 'class day')}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="flex min-w-40 items-center gap-3">
                        <Meter className="flex-1" value={row.rate ?? 0} color={TONE_COLORS[tone]} />
                        <span className="num w-11 text-right font-semibold">{row.rate == null ? '—' : row.rate + '%'}</span>
                      </span>
                    </td>
                    {statuses.map((status) => <td key={status} className={'right num' + (row[status] ? '' : ' text-ink-3')}>{row[status]}</td>)}
                    <td><Pill tone={tone} dot={tone !== 'grey'}>{label}</Pill></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Scroll>
    </Card>
  )
}

/** How a class attends: day by day, month by month and student by student. */
export default function Reports({ roster, records, onDay, enrollTo }) {
  const [asRate, setAsRate] = useState(false)
  const level = attendanceLevel()
  const groups = recordsByEnrollment(records)
  if (!roster.length && !records.length) {
    return <Card><Empty icon={Users} title="Nobody is enrolled in this class" action={<Button variant="primary" to={enrollTo}>Enroll a Student</Button>} /></Card>
  }
  if (!records.length) {
    return (
      <Card>
        <Empty icon={CalendarCheck} title="No register is saved for this class yet" action={<Button variant="primary" onClick={() => onDay(localDate())}>Take Attendance</Button>}>
          The report starts with the first saved day.
        </Empty>
      </Card>
    )
  }

  const all = sum(records)
  const days = groupBy(records, 10)
  const shown = days.slice(-SHOWN).map((row) => ({ ...row, day: writeDate(row.key, { month: 'short', day: 'numeric' }) }))
  const months = groupBy(records, 7).map((row) => ({ ...row, month: writeDate(row.key, { month: 'long' }) }))
  const last = days.at(-1)
  const students = roster
    .map((row) => ({ ...row, ...sum(groups.get(Number(row.enrollment_id)) ?? []) }))
    .sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101) || a.name.localeCompare(b.name))
  const low = students.filter((row) => row.rate != null && row.rate < level)
  const missing = students.filter((row) => row.Absent + row.Late).sort((a, b) => b.Absent - a.Absent || b.Late - a.Late).slice(0, WORST)
  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={CalendarCheck} label="Attendance of the class"><CountUp value={all.rate} />%</StatTile>
        <StatTile icon={ClipboardCheck} label="Registers saved"><CountUp value={days.length} /></StatTile>
        <StatTile icon={CircleCheck} label={'Present on ' + writeDate(last.key, { month: 'long', day: 'numeric' })}>
          <CountUp value={last.Present} /> <span className="text-[16px] text-ink-3">of {last.total}</span>
        </StatTile>
        <StatTile icon={TriangleAlert} tone={low.length ? 'rose' : undefined} label={(low.length === 1 ? 'Student' : 'Students') + ' below ' + level + '%'}><CountUp value={low.length} /></StatTile>
      </div>

      <Card className="mt-5">
        <SectionTitle icon={CalendarCheck} action={<Toggle checked={asRate} onChange={setAsRate} label="Show as a rate" />}>Attendance by class day</SectionTitle>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_200px]">
          <motion.div key={String(asRate)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            {asRate ? (
              <LinesChart
                data={shown} xKey="day" format={(value) => value + '%'} domain={[0, 100]}
                series={[{ key: 'rate', label: 'Present', color: COLORS.leaf }, { key: 'onTime', label: 'Present or excused', color: COLORS.grey }]}
              />
            ) : (
              <StackedBars data={shown} xKey="day" series={statuses.map((status) => ({ key: status, label: status, color: ATTENDANCE_COLORS[status] }))} />
            )}
          </motion.div>
          <div>
            <p className="mb-3 text-[13px] font-semibold text-ink-2">{asRate ? 'Share of the class' : 'Students on each day'}</p>
            <Legend
              items={asRate
                ? [{ label: 'Present', color: COLORS.leaf }, { label: 'Present or excused', color: COLORS.grey }]
                : statuses.map((status) => ({ label: status, color: ATTENDANCE_COLORS[status] }))}
            />
            {days.length > SHOWN && <p className="mt-5 text-[12.5px] text-ink-3">The last {SHOWN} of {days.length} registers. All Days shows every one.</p>}
          </div>
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <SectionTitle icon={ClipboardCheck}>All marks</SectionTitle>
          <div className="flex flex-col items-center gap-5">
            <Donut
              size={170} thickness={24}
              data={statuses.map((status) => ({ label: status, value: all[status], color: ATTENDANCE_COLORS[status] }))}
              center={<div><p className="display text-2xl">{all.total.toLocaleString('en-US')}</p><p className="text-[11.5px] text-ink-3">marks</p></div>}
            />
            <Legend className="grid w-full gap-2" items={statuses.map((status) => ({ label: status, color: ATTENDANCE_COLORS[status], value: all[status] + ', ' + percent(all[status], all.total) + '%' }))} />
          </div>
        </Card>
        <Card>
          <SectionTitle icon={CalendarDays}>Present by month</SectionTitle>
          <RankBars data={months} labelKey="month" valueKey="rate" name="Present" color={COLORS.leaf} max={100} labelWidth={92} format={(value) => value + '%'} />
          <p className="mt-4 rounded-xl bg-mist p-3.5 text-[13px] text-ink-2">
            Only “Present” counts towards the {level}% a student needs. You can change the limit in <Link className="link" to="/settings">Settings</Link>.
          </p>
        </Card>
        <Card>
          <SectionTitle icon={AlarmClock}>Late and absent</SectionTitle>
          {missing.length ? (
            <ul className="-mt-2">
              {missing.map((row, index) => (
                <motion.li
                  key={row.enrollment_id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + index * 0.05 }}
                  className="flex items-center gap-3 border-b border-line py-2.5 last:border-0"
                >
                  <Avatar person={row.student} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link to={'/students/' + row.student_id + '?tab=attendance'} className="block truncate font-semibold text-link hover:underline">{row.name}</Link>
                    <p className="num text-[12.5px] text-ink-2">{row.rate}% present</p>
                  </div>
                  <div className="num text-right text-[12.5px]">
                    <p className={row.Late ? 'font-semibold text-amber-deep' : 'text-ink-3'}>{row.Late} late</p>
                    <p className={row.Absent ? 'font-semibold text-rose-deep' : 'text-ink-3'}>{row.Absent} absent</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          ) : <Empty icon={UserRoundX} title="Nobody was late or absent" />}
        </Card>
      </div>
      {students.length > 0 && <Students rows={students} level={level} />}
    </>
  )
}
