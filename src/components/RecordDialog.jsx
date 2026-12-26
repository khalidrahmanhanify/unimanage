import { Link } from 'react-router-dom'
import {
  BookOpen, CalendarCheck, ClipboardList, GraduationCap, Layers, Medal, Pencil, Presentation, Printer, Receipt,
  Trash2, UserCheck, Users, Wallet,
} from 'lucide-react'
import {
  attendanceRate, averageMark, balances, classIndex, count, currentSemester, daysUntil, inWords, percent, recordsByEnrollment,
  resultsByExam, membersOf, waitsForMarks,
} from '../lib/campus'
import { COLORS } from '../lib/colors'
import { useCollections } from '../lib/data'
import { dateRange, dayOf, shortDate } from '../lib/localDate'
import { byId, capital, linkTo, person, titleOf } from '../lib/records'
import Avatar from './Avatar'
import { Ring } from './charts'
import FieldValue from './FieldValue'
import InvoiceSheet from './InvoiceSheet'
import { Button, Fact, Info, ListRow, Meter, Modal, Money, Notice, Pill, Skeleton, Status } from './ui'

const same = (key, id) => (row) => Number(row[key]) === Number(id)
const share = (rate) => (rate == null ? '—' : rate + '%')
const sum = (numbers) => [...numbers].reduce((total, number) => total + number, 0)

/** Framed facts side by side: [icon, label, value, link]. */
function Facts({ items }) {
  return (
    <div className={'grid gap-3 ' + (items.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
      {items.map(([icon, label, value, to]) => <Fact key={label} icon={icon} label={label} to={to}>{value}</Fact>)}
    </div>
  )
}

/** A titled list. Rows: { key, mark, title, note, to, end }. */
function Lines({ title, rows, empty }) {
  return (
    <section>
      <h3 className="text-[13.5px] font-semibold text-leaf-700">{title}</h3>
      {rows.length
        ? <ul>{rows.map(({ key, end, ...row }) => <ListRow key={key} {...row}>{end}</ListRow>)}</ul>
        : <p className="mt-1.5 text-ink-3">{empty}</p>}
    </section>
  )
}

const seats = (row, data) => {
  const members = membersOf(data.enrollments).get(Number(row.offering_id)) ?? 0
  return (
    <Pill tone={members >= Number(row.capacity) ? 'sky' : 'grey'}>
      <span className="num">{members} of {row.capacity} seats</span>
    </Pill>
  )
}

// What each kind of record shows besides its own fields: the things linked to it.
// `whole` ones draw everything themselves.
const kinds = {
  departments: {
    needs: ['students', 'teachers', 'courses'],
    Show({ row, data }) {
      const inside = same('department_id', row.department_id)
      const filter = '?department_id=' + row.department_id
      const teachers = data.teachers.filter(inside)
      return (
        <>
          <Facts
            items={[
              [Users, 'Students', data.students.filter(inside).length, '/students' + filter],
              [GraduationCap, 'Teachers', teachers.length, '/teachers' + filter],
              [BookOpen, 'Courses', data.courses.filter(inside).length, '/courses' + filter],
            ]}
          />
          <Lines
            title="Teachers"
            empty="Nobody teaches in this department yet."
            rows={teachers.map((item) => ({
              key: item.teacher_id,
              mark: <Avatar person={item} size={36} />,
              title: person(item),
              note: item.qualification,
              to: linkTo('teachers', item.teacher_id),
            }))}
          />
        </>
      )
    },
  },

  courses: {
    needs: ['enrollments', 'course-offerings', 'courses', 'semesters', 'teachers', 'exams', 'exam-results'],
    Show({ row, data }) {
      const classes = [...classIndex(data).values()]
        .filter(same('course_id', row.course_id))
        .sort((a, b) => dayOf(b.semester?.start_date).localeCompare(dayOf(a.semester?.start_date)))
      const ids = new Set(classes.map((item) => Number(item.offering_id)))
      const exams = new Set(data.exams.filter((item) => ids.has(Number(item.offering_id))).map((item) => Number(item.exam_id)))
      return (
        <>
          <Facts
            items={[
              [Presentation, 'Classes so far', classes.length],
              [Medal, 'Average mark', share(averageMark(data['exam-results'].filter((item) => exams.has(Number(item.exam_id))), data.exams))],
              [Users, 'Students so far', data.enrollments.filter((item) => ids.has(Number(item.offering_id)) && item.status !== 'Withdrawn').length],
            ]}
          />
          <Lines
            title="Classes"
            empty="This course has not been taught yet."
            rows={classes.map((item) => ({
              key: item.offering_id,
              mark: <Avatar person={item.teacher} size={36} />,
              title: item.semester?.semester_name ?? 'Class #' + item.offering_id,
              note: item.teacher && person(item.teacher),
              end: seats(item, data),
              to: '/enrollments?offering=' + item.offering_id,
            }))}
          />
        </>
      )
    },
  },

  'course-offerings': {
    needs: ['enrollments', 'attendance', 'exams', 'exam-results'],
    Show({ row, data }) {
      const roster = data.enrollments.filter(same('offering_id', row.offering_id))
      const records = recordsByEnrollment(data.attendance)
      const members = membersOf(data.enrollments).get(Number(row.offering_id)) ?? 0
      const exams = data.exams.filter(same('offering_id', row.offering_id)).sort((a, b) => a.exam_date.localeCompare(b.exam_date))
      const ids = new Set(exams.map((item) => Number(item.exam_id)))
      return (
        <>
          <Facts
            items={[
              [Users, 'Seats taken', members + ' of ' + row.capacity],
              [CalendarCheck, 'Attendance', share(attendanceRate(roster.flatMap((item) => records.get(Number(item.enrollment_id)) ?? [])))],
              [Medal, 'Average mark', share(averageMark(data['exam-results'].filter((item) => ids.has(Number(item.exam_id))), data.exams))],
            ]}
          />
          <Lines
            title="Exams"
            empty="No exam is scheduled for this class."
            rows={exams.map((item) => ({
              key: item.exam_id,
              title: item.exam_name,
              note: shortDate(item.exam_date),
              end: waitsForMarks(item, data)
                ? <Pill tone="amber">No marks yet</Pill>
                : <Pill tone={daysUntil(item.exam_date) >= 0 ? 'green' : 'grey'}>{daysUntil(item.exam_date) >= 0 ? inWords(daysUntil(item.exam_date)) : 'Held'}</Pill>,
              to: linkTo('exams', item.exam_id),
            }))}
          />
        </>
      )
    },
  },

  'academic-years': {
    needs: ['semesters', 'course-offerings'],
    Show({ row, data }) {
      const semesters = data.semesters.filter(same('year_id', row.year_id)).sort((a, b) => a.start_date.localeCompare(b.start_date))
      return (
        <Lines
          title="Semesters"
          empty="No semester in this year yet."
          rows={semesters.map((item) => ({
            key: item.semester_id,
            title: item.semester_name,
            note: dateRange(item.start_date, item.end_date),
            end: <Pill>{count(data['course-offerings'].filter(same('semester_id', item.semester_id)).length, 'class', 'classes')}</Pill>,
            to: linkTo('semesters', item.semester_id),
          }))}
        />
      )
    },
  },

  semesters: {
    needs: ['enrollments', 'course-offerings', 'exams', 'semesters'],
    Show({ row, data }) {
      const ids = new Set(data['course-offerings'].filter(same('semester_id', row.semester_id)).map((item) => Number(item.offering_id)))
      const inside = (item) => ids.has(Number(item.offering_id))
      const length = daysUntil(row.end_date, dayOf(row.start_date))
      const left = daysUntil(row.end_date)
      const done = Math.min(100, Math.max(0, percent(length - left, length)))
      const current = Number(currentSemester(data.semesters)?.semester_id) === Number(row.semester_id)
      return (
        <>
          <Facts
            items={[
              [Presentation, 'Classes', ids.size, '/course-offerings' + (current ? '' : '?semester_id=' + row.semester_id)],
              [Users, 'Students', new Set(data.enrollments.filter((item) => inside(item) && item.status !== 'Withdrawn').map((item) => item.student_id)).size],
              [ClipboardList, 'Exams', data.exams.filter(inside).length],
            ]}
          />
          <div>
            <p className="mb-2 flex justify-between text-[13px] text-ink-2">
              <span>{left > length ? 'Not started' : left < 0 ? 'Finished' : count(left, 'day') + ' left'}</span>
              <span className="num font-semibold">{done}%</span>
            </p>
            <Meter value={done} />
          </div>
        </>
      )
    },
  },

  exams: {
    needs: ['enrollments', 'exam-results', 'exams'],
    Show({ row, data }) {
      const results = resultsByExam(data['exam-results']).get(Number(row.exam_id)) ?? []
      const students = data.enrollments.filter((item) => same('offering_id', row.offering_id)(item) && item.status !== 'Withdrawn').length
      const passed = results.filter((item) => Number(item.obtained_marks) >= Number(row.passing_marks)).length
      const days = daysUntil(row.exam_date)
      if (!results.length) {
        return days >= 0
          ? <Notice tone="green">{inWords(days)}, {shortDate(row.exam_date)}. {count(students, 'student')} in the class.</Notice>
          : <Notice tone={students ? 'amber' : 'sky'}>Held {shortDate(row.exam_date)}. {students ? 'Nobody has a mark yet.' : 'Nobody was in the class.'}</Notice>
      }
      return (
        <Facts
          items={[
            [Medal, 'Average mark', share(averageMark(results, data.exams))],
            [UserCheck, 'Passed', passed + ' of ' + results.length],
            [ClipboardList, 'Marked', results.length + ' of ' + Math.max(students, results.length)],
          ]}
        />
      )
    },
  },

  'exam-results': {
    needs: ['exams'],
    Show({ row, data }) {
      const exam = byId(data.exams, 'exam_id', row.exam_id)
      if (!exam) return null
      const passed = Number(row.obtained_marks) >= Number(exam.passing_marks)
      const mark = percent(Number(row.obtained_marks), Number(exam.total_marks))
      return (
        <div className="flex items-center gap-5 rounded-2xl bg-mist p-4">
          <Ring value={mark / 100} size={92} stroke={9} color={passed ? COLORS.leaf : COLORS.rose}>
            <span className="display num text-lg text-ink">{mark}%</span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="display text-2xl text-ink"><span className="num">{row.obtained_marks}</span> <span className="text-base text-ink-3">of {exam.total_marks}</span></p>
            <p className="text-[13px] text-ink-2">{exam.passing_marks} needed to pass</p>
          </div>
          <Status>{passed ? 'Passed' : 'Failed'}</Status>
        </div>
      )
    },
  },

  'student-invoices': { needs: ['student-invoices', 'payments', 'students', 'fee-types', 'academic-years', 'departments'], whole: true, print: true, width: 700, Show: InvoiceSheet },

  payments: {
    needs: ['student-invoices', 'payments', 'fee-types'],
    Show({ row, data }) {
      const invoice = byId(data['student-invoices'], 'invoice_id', row.invoice_id)
      if (!invoice) return null
      const owed = balances(data['student-invoices'], data.payments).get(Number(row.invoice_id)) ?? 0
      return (
        <Lines
          title="Invoice"
          rows={[{
            key: invoice.invoice_id,
            title: (byId(data['fee-types'], 'fee_type_id', invoice.fee_type_id)?.fee_name ?? 'Fee') + ', invoice #' + invoice.invoice_id,
            note: <><Money value={invoice.amount} />, {owed ? <><Money value={owed} /> still owed</> : 'nothing owed'}</>,
            end: <Status>{invoice.status}</Status>,
            to: linkTo('student-invoices', invoice.invoice_id),
          }]}
        />
      )
    },
  },

  'fee-types': {
    needs: ['student-invoices', 'payments'],
    Show({ row, data }) {
      const invoices = data['student-invoices'].filter(same('fee_type_id', row.fee_type_id))
      const owed = balances(data['student-invoices'], data.payments)
      return (
        <Facts
          items={[
            [Receipt, 'Invoices', invoices.length, '/finance?tab=student-invoices&fee_type_id=' + row.fee_type_id],
            [Layers, 'Charged', <Money key="charged" value={sum(invoices.map((item) => Number(item.amount)))} />],
            [Wallet, 'Still owed', <Money key="owed" value={sum(invoices.map((item) => owed.get(Number(item.invoice_id)) ?? 0))} />],
          ]}
        />
      )
    },
  },
}

/** The dialog of one record: its fields, what belongs to it and what can be done with it. */
export default function RecordDialog({ config, data, row, onClose, onEdit, onDelete }) {
  const { needs, Show, whole, print, width = 640 } = kinds[config.endpoint]
  const linked = useCollections(needs)
  const who = config.who?.(row, data)
  const action = config.action?.(row, data)
  const [first] = config.columns
  const facts = config.fields.filter((field) => !whole && field.key !== first)
  return (
    <Modal
      onClose={onClose}
      width={width}
      icon={config.icon}
      mark={who && !whole ? <Avatar person={who} size={48} /> : undefined}
      title={whole ? capital(config.singular) : titleOf(config, row, data)}
      sub={whole ? titleOf(config, row, data) : capital(config.singular) + ' #' + row[config.id]}
      footer={
        <>
          <Button variant="danger" icon={Trash2} className="mr-auto" onClick={onDelete}>Delete</Button>
          {print && <Button variant="ghost" icon={Printer} disabled={!linked.ready} onClick={() => window.print()}>Print</Button>}
          <Button icon={Pencil} onClick={onEdit}>Edit</Button>
          {action && <Button variant="primary" to={action.to} onClick={action.onSelect}>{action.text}</Button>}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6">
        {linked.ready
          ? <Show row={row} data={linked.data} />
          : linked.loading && <Skeleton className={whole ? 'h-96 !rounded-2xl' : 'h-24 !rounded-2xl'} />}
        {facts.length > 0 && (
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 border-t border-line pt-5 first:border-0 first:pt-0 sm:grid-cols-3">
            {facts.map((field) => (
              <Info key={field.key} label={field.label} className={field.type === 'textarea' ? 'col-span-full' : undefined}>
                <FieldValue field={field} row={row} data={data} />
              </Info>
            ))}
          </dl>
        )}
        {config.endpoint === 'exam-results' && (
          <Link className="link justify-self-start text-[13.5px] font-semibold" to={'/exams?tab=exam-results&exam_id=' + row.exam_id}>See everyone in this exam</Link>
        )}
      </div>
    </Modal>
  )
}
