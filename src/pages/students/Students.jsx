import Records from '../../components/Records'
import { students } from './section'

const sections = [students]

export default function Students() {
  return <Records title="Students" text="Attendance, marks and fees of every student, one click away." sections={sections} />
}
