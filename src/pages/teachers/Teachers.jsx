import Records from '../../components/Records'
import { teachers } from './section'

const sections = [teachers]

export default function Teachers() {
  return <Records title="Teachers" text="Find someone by department and see what they teach this semester." sections={sections} />
}
