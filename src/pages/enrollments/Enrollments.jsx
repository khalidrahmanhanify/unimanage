import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Button, Card, LoadingRows, Page, PageHeader, Problem } from '../../components/ui'
import { classIndex } from '../../lib/campus'
import { useCollections } from '../../lib/data'
import { byId } from '../../lib/records'
import { useUrl } from '../../lib/useUrl'
import ClassCards from './ClassCards'
import ClassPage from './ClassPage'
import EnrollDialog from './EnrollDialog'

const needs = [
  'students', 'course-offerings', 'courses', 'semesters', 'teachers', 'departments', 'enrollments', 'attendance', 'exams', 'exam-results',
]

/** All classes, or one with its roster. `?student=` opens the form for that student. */
export default function Enrollments() {
  const [params, , { open, close, finish }] = useUrl()
  const { data, ready, loading, error } = useCollections(needs)
  const [fresh, setFresh] = useState(null)
  const classes = classIndex(data)
  const offering = ready ? classes.get(Number(params.get('offering'))) : undefined
  const student = ready ? byId(data.students, 'student_id', params.get('student')) : undefined
  const adding = params.get('new') === '1' || Boolean(student)
  const start = () => open({ new: '1' })
  return (
    <Page key={offering?.offering_id ?? 'all'}>
      {!offering && (
        <PageHeader title="Enrollments" sub="Put students into classes and see who is on each roster.">
          <Button variant="primary" icon={UserPlus} disabled={!ready} onClick={start}>Enroll a Student</Button>
        </PageHeader>
      )}
      <Problem error={error} stale={ready} />
      {!ready && loading && <Card pad={false}><LoadingRows /></Card>}
      {ready && !offering && <ClassCards data={data} classes={classes} />}
      {ready && offering && <ClassPage data={data} offering={offering} fresh={fresh} onEnroll={start} />}
      {ready && (
        <EnrollDialog
          target={adding ? { student: student?.student_id, offering: offering?.offering_id } : null}
          data={data}
          classes={classes}
          onClose={() => close({ new: null, student: null })}
          onEnrolled={(saved) => {
            setFresh(saved.enrollment_id)
            finish({ new: null, student: null, offering: saved.offering_id })
          }}
        />
      )}
    </Page>
  )
}
