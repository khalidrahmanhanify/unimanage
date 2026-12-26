import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDown, ArrowUp, ArrowUpRight, Building2, FolderOpen, LayoutGrid, List, Mail, Pencil, Phone, Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import { removeRecord } from '../lib/changes'
import { cx } from '../lib/cx'
import { rowIn, spring } from '../lib/motion'
import { addWords, byId, columnsOf, displayValue, options, person, titleOf } from '../lib/records'
import { useMore } from '../lib/useMore'
import { useUrl } from '../lib/useUrl'
import Avatar from './Avatar'
import Cell from './Cell'
import RecordDialogs from './RecordDialogs'
import { Button, Card, Empty, Menu, MoreButton, Pick, Rise, Scroll, Search, Segmented, Status, Swap } from './ui'

/** Everything a row shows, in one line of text for the search. */
const textsOf = ({ fields, id }, rows, data) =>
  new Map(rows.map((row) => [
    row,
    ['#' + row[id], ...fields.flatMap((field) => {
      const linked = field.note && byId(data[field.source], field.key, row[field.key])
      return [displayValue(field, row, data), linked ? field.note(linked, data) : '']
    })].join(' ').toLowerCase(),
  ]))

/** The filters with what the address says about them. `first` is the choice a page opens with. */
const filtersOf = ({ fields, filters = [] }, data, params) =>
  filters.map((item) => {
    const { key, start } = typeof item === 'string' ? { key: item } : item
    const first = String(start?.(data) ?? 'all')
    return { field: fields.find((field) => field.key === key), key, first, value: params.get(key) ?? first }
  })

/** The rows that pass the view, the filters and the search, in order. */
function pickRows({ rows, id, data, columns, texts, view, filters, query, sortKey, direction }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const wanted = filters.filter(({ value }) => value !== 'all')
  const test = view?.test(data)
  const value = columns.find((item) => item.key === sortKey)?.value ?? ((row) => row[sortKey])
  return rows
    .filter((row) =>
      (!test || test(row)) &&
      wanted.every(({ key, value: choice }) => String(row[key]) === choice) &&
      words.every((word) => texts.get(row).includes(word)))
    .map((row) => [String(value(row, data) ?? ''), row])
    // Rows with the same value follow their number, so the order never jumps between visits.
    .sort(([a, first], [b, second]) => direction * (a.localeCompare(b, undefined, { numeric: true }) || first[id] - second[id]))
    .map(([, row]) => row)
}

function Head({ columns, sort, onSort }) {
  return (
    <thead>
      <tr>
        {columns.map(({ key, label, right }) => {
          const on = sort.key === key
          const Arrow = on && sort.direction === -1 ? ArrowDown : ArrowUp
          return (
            <th key={key} className={right ? 'right' : undefined} aria-sort={on ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
              <button type="button" onClick={() => onSort(key)} className={cx('group inline-flex items-center gap-1 rounded', right && 'flex-row-reverse')}>
                {label}
                <Arrow size={13} strokeWidth={2.6} className={cx('transition-opacity', on ? 'text-leaf-600' : 'opacity-0 group-hover:opacity-50 group-focus-visible:opacity-50')} />
              </button>
            </th>
          )
        })}
        <th><span className="sr-only">Actions</span></th>
      </tr>
    </thead>
  )
}

/** The first cell: a portrait where the row is about someone, the name and a line under it. */
function NameCell({ config, row, data }) {
  const who = config.who?.(row, data)
  const name = titleOf(config, row, data)
  const look = 'text-left font-semibold text-link hover:underline'
  return (
    <div className="flex items-center gap-3">
      {who && <Avatar person={who} size={40} />}
      <div className="min-w-0">
        {config.page
          ? <Link to={config.page + row[config.id]} onClick={(event) => event.stopPropagation()} className={look}>{name}</Link>
          : <button type="button" className={look}>{name}</button>}
        <p className="num truncate text-[13px] text-ink-2">{config.under?.(row, data) || '#' + row[config.id]}</p>
      </div>
    </div>
  )
}

function PersonCard({ config, row, data, index }) {
  const status = row.student_status
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...spring, delay: index < 40 ? index * 0.012 : 0 }}
      whileHover={{ y: -4 }}
    >
      <Link
        to={config.page + row[config.id]}
        className="flex h-full flex-col items-center rounded-2xl border border-line bg-card p-5 text-center transition-shadow hover:shadow-lift"
      >
        <span className="relative">
          <Avatar person={row} size={84} className={status && status !== 'Active' ? 'opacity-50 grayscale' : ''} />
          {status && status !== 'Active' && <span className="absolute -right-6 -bottom-1"><Status>{status}</Status></span>}
        </span>
        <span className="mt-3 font-semibold">{person(row)}</span>
        <span className="text-[13px] text-ink-2">{config.cards(row)}</span>
        <span className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <Building2 size={13} className="shrink-0" />{byId(data.departments, 'department_id', row.department_id)?.department_name}
        </span>
        <span className="mt-3 grid w-full gap-1 border-t border-line pt-3 text-left text-[12.5px] text-ink-2">
          <span className="flex min-w-0 items-center gap-2"><Mail size={13} className="shrink-0 text-leaf-600" /><span className="truncate">{row.email}</span></span>
          <span className="flex items-center gap-2"><Phone size={13} className="shrink-0 text-leaf-600" />{row.phone || 'No phone'}</span>
        </span>
      </Link>
    </motion.div>
  )
}

/** One table: search, filters, rows, and the dialogs that open from it. */
export default function Directory({ config, data }) {
  const [params, change, { open, close, finish }] = useUrl()
  const navigate = useNavigate()
  const { endpoint, id, icon: Icon, fields, page, title, views = [] } = config
  const plural = title.toLowerCase()
  const rows = data[endpoint]
  const columns = useMemo(() => columnsOf(config), [config])

  // The address holds what is filtered and open, so Back, reload and links from other pages work.
  const view = views.find((item) => item.key === (params.get('view') ?? config.view))
  const filters = useMemo(() => filtersOf(config, data, params), [config, data, params])
  const adding = params.get('new') === '1'
  const editing = params.get('edit') === '1'
  // A record with a page of its own only opens here to be changed.
  const asked = page && !editing ? null : params.get('record')
  const cards = Boolean(config.cards) && params.get('look') === 'cards'

  const [query, setQuery] = useState('')
  const [sorting, setSort] = useState(null)
  const [fresh, setFresh] = useState(null)
  const [added, setAdded] = useState([])
  const [firstKey, firstDirection] = view?.order ?? config.order ?? [columns[0].key, 1]
  const sort = sorting ?? { key: firstKey, direction: firstDirection }

  const texts = useMemo(() => textsOf(config, rows, data), [config, data, rows])
  const { key: sortKey, direction } = sort
  const found = useMemo(
    () => pickRows({ rows, id: config.id, data, columns, texts, view, filters, query, sortKey, direction }),
    [columns, config.id, data, direction, filters, query, rows, sortKey, texts, view],
  )
  // What was just added stays on top, the newest first. The other rows keep their order.
  const list = useMemo(() => {
    const top = added.map((key) => found.find((row) => row[id] === key)).filter(Boolean)
    return top.length ? [...top, ...found.filter((row) => !top.includes(row))] : found
  }, [added, found, id])

  const { limit, end, more, restart } = useMore(list.length)
  const visible = list.slice(0, limit)

  useEffect(() => {
    if (fresh == null) return undefined
    const timer = setTimeout(() => setFresh(null), 3000)
    return () => clearTimeout(timer)
  }, [fresh])

  const narrow = (values) => {
    restart()
    change(values)
  }
  const sortBy = (next) => {
    setSort(next)
    setAdded([])
  }
  const clear = () => {
    setQuery('')
    narrow({ view: config.view ? 'all' : null, ...Object.fromEntries(filters.map(({ key, first }) => [key, first === 'all' ? null : 'all'])) })
  }
  const show = (row) => (page ? navigate(page + row[id]) : open({ record: row[id] }))
  const add = () => open({ new: '1', record: null })
  const next = (row) => {
    const action = config.action?.(row, data)
    return action ? { ...action, icon: ArrowUpRight } : false
  }

  const preset = Object.fromEntries(fields
    .filter((field) => !field.values)
    .map((field) => [field.key, filters.find((item) => item.key === field.key)?.value ?? params.get(field.key)])
    .filter(([, value]) => value && value !== 'all'))
  const withoutPresets = Object.fromEntries(
    fields.filter((field) => !filters.some((item) => item.key === field.key)).map((field) => [field.key, null]))

  const at = adding ? { preset } : asked ? { id: asked, editing } : null
  function move(next) {
    if (adding) close({ new: null, ...withoutPresets })
    else if (next?.editing) open({ edit: '1' })
    else if (editing) close({ edit: null, record: page ? null : asked })
    else close({ record: null })
  }

  function saved(record, another) {
    setFresh(record[id])
    if (editing) return move()
    if (page && !another) return navigate(page + record[id], { replace: true })
    // The new record goes on top, whatever was filtered before.
    setQuery('')
    setAdded((keys) => [record[id], ...keys])
    restart()
    const go = another ? change : finish
    go({
      ...withoutPresets,
      ...Object.fromEntries(filters.map(({ key, value }) => [key, value === 'all' || String(record[key]) === value ? params.get(key) : 'all'])),
      view: config.view ? 'all' : null,
      record: null,
      new: another ? '1' : null,
    })
  }

  return (
    <>
      <Card pad={false}>
        <Rise className="flex flex-wrap items-center gap-3 p-4">
          <Search label={'Search ' + plural} value={query} onChange={(text) => { setQuery(text); restart() }} />
          {filters.map(({ field, key, first, value }) => {
            const used = field.source && new Set(rows.map((row) => String(row[key])))
            const every = field.values ? 'Any ' + field.label.toLowerCase() : 'All ' + (field.plural ?? field.label.toLowerCase() + 's')
            const choices = options({ ...field, accept: (row) => used.has(String(row[key])) }, data)
            return (
              <div key={key} className="w-52 max-sm:w-full">
                <Pick
                  look="pill"
                  label={field.label}
                  value={value}
                  choices={[['all', every], ...choices]}
                  onChange={(next) => narrow({ [key]: next === first ? null : next })}
                />
              </div>
            )
          })}
          <span className="num flex items-center gap-1.5 text-[13px] text-ink-2" role="status" aria-label={list.length + ' ' + plural}>
            <Icon size={15} />{list.length.toLocaleString('en-US')}
          </span>
          {(views.length > 0 || config.cards) && (
            <div className="ml-auto max-w-full max-md:ml-0">
              {views.length > 0 && (
                <Segmented
                  id={'view-' + endpoint}
                  label={'Which ' + plural}
                  value={view?.key ?? 'all'}
                  onChange={(key) => { sortBy(null); narrow({ view: key === (config.view ?? 'all') ? null : key }) }}
                  items={[{ value: 'all', label: 'All' }, ...views.map((item) => ({
                    value: item.key, label: item.text, count: item.badge ? rows.filter(item.test(data)).length : 0,
                  }))]}
                />
              )}
              {config.cards && (
                <Segmented
                  id={'look-' + endpoint}
                  label="Layout"
                  value={cards ? 'cards' : 'list'}
                  onChange={(key) => narrow({ look: key === 'cards' ? key : null })}
                  items={[{ value: 'list', label: 'List', icon: List }, { value: 'cards', label: 'Directory', icon: LayoutGrid }]}
                />
              )}
            </div>
          )}
        </Rise>

        {!list.length && (rows.length ? (
          <Empty icon={FolderOpen} title={'No ' + plural + ' match'} action={<Button onClick={clear}>Clear Search and Filters</Button>}>
            Try another word or filter.
          </Empty>
        ) : (
          <Empty icon={Icon} title={'No ' + plural + ' yet'} action={<Button variant="primary" onClick={add}>{addWords(config)[0]}</Button>}>
            {config.empty}
          </Empty>
        ))}
        {list.length > 0 && (
          <Swap id={cards ? 'cards' : 'list'}>
            {cards ? (
              <div className="grid grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((row, index) => <PersonCard key={row[id]} config={config} row={row} data={data} index={index} />)}
              </div>
            ) : (
              <Scroll kind="across">
                <div className="px-4 pb-4">
                  <table className="table">
                    <Head
                      columns={columns}
                      sort={sort}
                      onSort={(key) => { restart(); sortBy({ key, direction: sort.key === key ? -sort.direction : 1 }) }}
                    />
                    <tbody>
                      {visible.map((row, index) => (
                        <motion.tr
                          key={row[id]}
                          {...rowIn(index)}
                          onClick={() => show(row)}
                          className={cx('cursor-pointer transition-colors hover:bg-mist', fresh === row[id] && 'animate-fresh')}
                        >
                          {columns.map((column, place) => (
                            <td key={column.key} className={column.right ? 'right' : undefined}>
                              {place === 0
                                ? <NameCell config={config} row={row} data={data} />
                                : <Cell column={column} row={row} data={data} />}
                            </td>
                          ))}
                          <td className="right" onClick={(event) => event.stopPropagation()}>
                            <Menu
                              trigger={<MoreButton label={'Actions for ' + titleOf(config, row, data)} />}
                              items={[
                                { text: 'Edit', icon: Pencil, onSelect: () => open({ record: row[id], edit: '1' }) },
                                next(row),
                                null,
                                { text: 'Delete', icon: Trash2, danger: true, onSelect: () => removeRecord(config, row, data) },
                              ]}
                            />
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Scroll>
            )}
            {more && <div className="relative"><span ref={end} className="pointer-events-none absolute bottom-0 left-0 h-[900px] w-px" /></div>}
          </Swap>
        )}
      </Card>

      <RecordDialogs config={config} data={data} at={at} onMove={move} onSaved={saved} />
    </>
  )
}
