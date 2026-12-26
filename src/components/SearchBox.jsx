import { useEffect, useRef, useState } from 'react'
import { Command } from 'cmdk'
import { BookOpen, Presentation, Search } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { classIndex, currentSemester } from '../lib/campus'
import { cx } from '../lib/cx'
import { useCollections } from '../lib/data'
import { navItems, quickActions } from '../lib/navigation'
import { person } from '../lib/records'
import { mayLeave } from '../lib/unsaved'
import Avatar from './Avatar'
import { Scroll } from './ui'

const tile = (Icon) => <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mist text-leaf-700"><Icon size={16} /></span>

function useResults(query) {
  const { data, ready } = useCollections(['students', 'teachers', 'courses', 'course-offerings', 'semesters', 'departments'])
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const find = (rows, text, limit) => {
    const found = []
    for (const row of rows ?? []) {
      const line = text(row).toLowerCase()
      if (words.every((word) => line.includes(word))) found.push(row)
      if (found.length === limit) break
    }
    return found
  }
  const pages = find(navItems, (row) => row.name + ' ' + (row.also ?? ''), 12)
    .map((row) => ({ key: row.path, to: row.path, text: row.name, mark: tile(row.icon) }))
  const actions = find(quickActions, (row) => row.text, 5)
    .map((row) => ({ key: row.to, to: row.to, text: row.text, mark: tile(row.icon) }))
  if (!words.length) return { ready, groups: [['Do', actions], ['Go to', pages]] }

  const departments = new Map((data.departments ?? []).map((row) => [Number(row.department_id), row.department_name]))
  const semester = currentSemester(data.semesters)
  const classes = [...classIndex(data).values()].filter((row) => Number(row.semester_id) === Number(semester?.semester_id))
  const people = (rows, id, page, limit) =>
    find(rows, (row) => person(row) + ' ' + row.email + ' #' + row[id], limit).map((row) => ({
      key: page + row[id],
      to: page + row[id],
      text: person(row),
      note: departments.get(Number(row.department_id)),
      mark: <Avatar person={row} size={34} />,
    }))
  return {
    ready,
    groups: [
      ['Students', people(data.students, 'student_id', '/students/', 5)],
      ['Teachers', people(data.teachers, 'teacher_id', '/teachers/', 3)],
      ['Classes this semester', find(classes, (row) => row.name + ' ' + row.code + ' ' + row.classroom, 4).map((row) => ({
        key: 'class' + row.offering_id,
        to: '/enrollments?offering=' + row.offering_id,
        text: row.name,
        note: row.code + ', ' + (row.classroom || 'no room yet'),
        mark: tile(Presentation),
      }))],
      ['Courses', find(data.courses, (row) => row.course_name + ' ' + row.course_code, 3).map((row) => ({
        key: 'course' + row.course_id,
        to: '/courses?record=' + row.course_id,
        text: row.course_name,
        note: row.course_code,
        mark: tile(BookOpen),
      }))],
      ['Do', actions],
      ['Go to', pages],
    ].filter(([, items]) => items.length),
  }
}

/** Finds people, classes, pages and actions from anywhere. Ctrl K jumps into it. */
export default function SearchBox() {
  const navigate = useNavigate()
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const term = query.trim()
  const { groups, ready } = useResults(term)

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = async (to) => {
    input.current?.blur()
    if (!(await mayLeave())) return
    navigate(to)
    setQuery('')
  }

  return (
    <Command
      shouldFilter={false}
      loop
      label="Search"
      className={cx('relative w-[300px] min-w-[150px] shrink max-sm:min-w-10', open ? 'max-sm:absolute max-sm:inset-x-3 max-sm:z-40 max-sm:w-auto' : 'max-sm:w-10')}
      onKeyDown={(event) => event.key === 'Escape' && input.current?.blur()}
    >
      <label
        className={cx(
          'flex h-10 cursor-text items-center gap-2.5 overflow-hidden rounded-full border bg-card px-4 transition-[border-color,box-shadow]',
          open ? 'border-leaf-500 shadow-[0_0_0_3px_rgb(65_141_34/0.18)]' : 'border-line hover:border-edge max-sm:border-transparent max-sm:px-2.5',
        )}
      >
        <Search size={16} className={cx('shrink-0 text-ink-3', !open && 'max-sm:size-5 max-sm:text-ink-2')} />
        <Command.Input
          ref={input}
          value={query}
          onValueChange={setQuery}
          placeholder="Search…"
          spellCheck={false}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          className={cx('w-full min-w-0 bg-transparent outline-none', !open && 'max-sm:opacity-0')}
        />
        <kbd className="hidden shrink-0 rounded-md border border-line bg-mist px-1.5 py-0.5 text-[11px] font-medium text-ink-3 lg:block">Ctrl K</kbd>
      </label>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            // The cursor stays in the box while someone clicks or scrolls in the list.
            onMouseDown={(event) => event.preventDefault()}
            className="absolute top-12 right-0 z-40 w-[380px] rounded-2xl border border-line bg-card p-1.5 shadow-lift max-sm:w-full"
          >
            <Scroll kind="list" top={term} className="max-h-[min(440px,calc(100dvh-90px))]">
              <Command.List>
                {!groups.length && (
                  <p className="px-3 py-6 text-center text-ink-3">{ready ? 'Nobody and nothing matches “' + term + '”.' : 'Still loading the records.'}</p>
                )}
                {groups.map(([title, items]) => (
                  <Command.Group key={title} heading={title}>
                    {items.map((item) => (
                      <Command.Item key={item.key} value={item.key} onSelect={() => go(item.to)} className="menu-item">
                        {item.mark}
                        <span className="min-w-0">
                          <span className={cx('block truncate', item.note && 'font-semibold')}>{item.text}</span>
                          {item.note && <span className="block truncate text-[12.5px] text-ink-2">{item.note}</span>}
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
              </Command.List>
            </Scroll>
          </motion.div>
        )}
      </AnimatePresence>
    </Command>
  )
}
