import { useState } from 'react'
import { BookOpen, FolderOpen, Presentation } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import { Button, Card, Empty, IconTile, Meter, Pick, Pill, Rise, Search } from '../../components/ui'
import { currentSemester, membersOf, percent, seatsTaken } from '../../lib/campus'
import { COLORS } from '../../lib/colors'
import { spring } from '../../lib/motion'
import { options, person, semester as semesterField } from '../../lib/records'

function ClassCard({ its, members, full, index }) {
  const share = percent(members, Number(its.capacity)) ?? 0
  const left = Math.max(0, Number(its.capacity) - members)
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...spring, delay: Math.min(index * 0.02, 0.4) }}
      whileHover={{ y: -4 }}
    >
      <Link
        to={'/enrollments?offering=' + its.offering_id}
        className="flex h-full flex-col rounded-2xl border border-line bg-card p-5 transition-shadow hover:shadow-lift"
      >
        <span className="flex items-start justify-between gap-3">
          <IconTile icon={BookOpen} size={42} />
          {full ? <Pill tone="rose" dot>Full</Pill> : <Pill>{its.code}</Pill>}
        </span>
        <span className="mt-3.5 text-[15px] leading-snug font-semibold">{its.name}</span>
        <span className="mt-0.5 text-[13px] text-ink-2">{[full && its.code, its.classroom ?? 'No room yet'].filter(Boolean).join(', ')}</span>
        {its.teacher && (
          <span className="mt-3 mb-4 flex min-w-0 items-center gap-2 text-[13px] text-ink-2">
            <Avatar person={its.teacher} size={26} /><span className="truncate">{person(its.teacher)}</span>
          </span>
        )}
        <span className="mt-auto block border-t border-line pt-3.5">
          <Meter value={share} color={full ? COLORS.rose : undefined} delay={0.1 + Math.min(index * 0.02, 0.4)} />
          <span className="num mt-1.5 flex justify-between text-[12.5px] text-ink-3">
            <span>{members} of {its.capacity} seats</span>
            <span>{left ? left + ' left' : 'None left'}</span>
          </span>
        </span>
      </Link>
    </motion.div>
  )
}

/** The classes of a semester, each with its teacher and how full it is. */
export default function ClassCards({ data, classes }) {
  const [semester, setSemester] = useState(() => String(currentSemester(data.semesters)?.semester_id ?? 'all'))
  const [query, setQuery] = useState('')
  const taken = seatsTaken(data.enrollments)
  const members = membersOf(data.enrollments)
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = [...classes.values()]
    .filter((row) => semester === 'all' || String(row.semester_id) === semester)
    .filter((row) => {
      const line = [row.name, row.code, row.classroom, row.teacher && person(row.teacher)].join(' ').toLowerCase()
      return words.every((word) => line.includes(word))
    })
    .sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Card pad={false}>
      <Rise className="flex flex-wrap items-center gap-3 p-4">
        <Search label="Search classes" placeholder="Class, teacher or room" value={query} onChange={setQuery} />
        <div className="w-52 max-sm:w-full">
          <Pick
            look="pill" label="Semester" value={semester} onChange={setSemester}
            choices={[['all', 'All semesters'], ...options(semesterField, data)]}
          />
        </div>
        <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={shown.length + ' classes'}><Presentation size={15} />{shown.length}</span>
      </Rise>
      {shown.length > 0 && (
        <div key={semester} className="grid grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((row, index) => (
            <ClassCard
              key={row.offering_id}
              its={row}
              index={index}
              members={members.get(Number(row.offering_id)) ?? 0}
              full={row.capacity != null && (taken.get(Number(row.offering_id)) ?? 0) >= Number(row.capacity)}
            />
          ))}
        </div>
      )}
      {!shown.length && (classes.size ? (
        <Empty icon={FolderOpen} title="No classes match" action={<Button onClick={() => { setQuery(''); setSemester('all') }}>Show All Classes</Button>}>
          Try another word or semester.
        </Empty>
      ) : (
        <Empty icon={Presentation} title="No classes yet" action={<Button variant="primary" to="/course-offerings?new=1">Add Class</Button>}>
          Students enroll in classes. A class needs a course, a teacher and a semester.
        </Empty>
      ))}
    </Card>
  )
}
