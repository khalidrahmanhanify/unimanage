import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import Avatar from '../../components/Avatar'
import { Button, Field, Modal, Notice, Pick } from '../../components/ui'
import { count, currentSemester, hasLeft, seatsTaken } from '../../lib/campus'
import { queryClient, refreshData } from '../../lib/data'
import { dayOf } from '../../lib/localDate'
import { notify } from '../../lib/notify'
import { byId, person } from '../../lib/records'
import { classRows, enroll, enrollmentIssue, isCurrent } from '../../services/enrollments'

/** The classes to choose from, this semester's first, with what is left in each. */
function classChoices(classes, data) {
  const now = currentSemester(data.semesters)
  const taken = seatsTaken(data.enrollments)
  const order = (row) => (row.semester === now ? 0 : 1)
  return [...classes.values()]
    .sort((a, b) => order(a) - order(b) || dayOf(b.semester?.start_date).localeCompare(dayOf(a.semester?.start_date)) || a.name.localeCompare(b.name))
    .map((row) => {
      const left = Number(row.capacity) - (taken.get(Number(row.offering_id)) ?? 0)
      return [row.offering_id, row.name, [row.code, row.semester?.semester_name, left > 0 ? count(left, 'seat') + ' left' : 'full'].filter(Boolean).join(', ')]
    })
}

const studentChoices = ({ students, departments }) =>
  [...students]
    .sort((a, b) => person(a).localeCompare(person(b)))
    .map((row) => [
      row.student_id,
      person(row),
      ['#' + row.student_id, byId(departments, 'department_id', row.department_id)?.department_name, row.student_status !== 'Active' && row.student_status].filter(Boolean).join(', '),
      <Avatar key="portrait" person={row} size={30} />,
    ])

function Form({ target, data, classes, onClose, onEnrolled }) {
  const [studentId, setStudentId] = useState(target.student ?? '')
  const [offeringId, setOfferingId] = useState(target.offering ?? '')
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const student = byId(data.students, 'student_id', studentId)
  const offering = classes.get(Number(offeringId))
  const issue = student && offering ? enrollmentIssue(student, offering, data.enrollments) : ''
  // Someone who withdrew or completed the class is changed on its roster, not enrolled a second time.
  const earlier = issue && classRows(data.enrollments, offering.offering_id)
    .find((row) => Number(row.student_id) === Number(student.student_id) && !isCurrent(row))
  const theirs = student
    ? data.enrollments
      .filter((row) => Number(row.student_id) === Number(student.student_id) && isCurrent(row))
      .map((row) => classes.get(Number(row.offering_id)))
      .filter(Boolean)
    : []
  const choose = (set) => (value) => {
    setProblem('')
    set(value)
  }

  async function save() {
    if (saving || issue || !student || !offering) return
    setSaving(true)
    setProblem('')
    try {
      const { updated, saved } = await enroll(student, offering)
      queryClient.setQueryData(['enrollments'], updated)
      notify(person(student) + ' is enrolled.\n' + offering.name + ', ' + offering.code)
      onEnrolled(saved)
    } catch (failure) {
      setProblem(failure.message)
      setSaving(false)
      refreshData()
    }
  }

  return (
    <Modal
      width={540}
      icon={UserPlus}
      title="Enroll a Student"
      sub="The student gets a seat and shows up in the register."
      onClose={() => !saving && onClose()}
      focus={target.student ? 'enroll-class' : 'enroll-student'}
      footer={
        <>
          <Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} disabled={!student || !offering || Boolean(issue)} onClick={save}>Enroll Student</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4">
        <Field id="enroll-student" label="Student">
          <Pick id="enroll-student" label="Student" placeholder="Choose a student" search disabled={saving} value={studentId} choices={studentChoices(data)} onChange={choose(setStudentId)} />
        </Field>
        <Field id="enroll-class" label="Class">
          <Pick id="enroll-class" label="Class" placeholder="Choose a class" search disabled={saving} value={offeringId} choices={classChoices(classes, data)} onChange={choose(setOfferingId)} />
        </Field>
        {student && (
          <div className="rounded-xl bg-mist p-3.5">
            <p className="text-[13px] font-semibold text-ink-2">
              {theirs.length ? student.first_name + ' is in ' + count(theirs.length, 'class', 'classes') : student.first_name + ' is not in any class yet'}
            </p>
            {theirs.length > 0 && (
              <ul className="mt-2 grid gap-1.5 text-[13.5px]">
                {theirs.map((its) => (
                  <li key={its.offering_id} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">{its.name}</span><span className="num shrink-0 text-[12.5px] text-ink-3">{its.code}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {issue && (
          <Notice
            tone="amber"
            role="status"
            className="flex-wrap"
            action={earlier && <Button size="sm" to={'/enrollments?offering=' + offering.offering_id + (hasLeft(earlier) ? '&view=left' : '')}>Open Roster</Button>}
          >
            {issue}
          </Notice>
        )}
        {problem && <Notice tone="rose" role="alert">{problem}</Notice>}
      </div>
    </Modal>
  )
}

/** Puts a student into a class. `target` is { student, offering } to start with, or null while closed. */
export default function EnrollDialog({ target, ...rest }) {
  return <AnimatePresence>{target && <Form key="form" target={target} {...rest} />}</AnimatePresence>
}
