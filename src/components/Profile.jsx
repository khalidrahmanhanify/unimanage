import { BriefcaseBusiness, CircleUserRound, Contact, Ellipsis, GraduationCap, Mail, Pencil, Trash2, UserRoundX } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { removeRecord } from '../lib/changes'
import { cx } from '../lib/cx'
import { useCollections } from '../lib/data'
import { spring } from '../lib/motion'
import { byId, capital, person } from '../lib/records'
import { useActiveInView } from '../lib/useActiveInView'
import { useUrl } from '../lib/useUrl'
import Avatar from './Avatar'
import FieldValue, { Email } from './FieldValue'
import RecordDialogs from './RecordDialogs'
import { Button, Card, Empty, IconButton, Info, Menu, Page, Problem, Rise, SectionTitle, Skeleton, Swap } from './ui'

// ------------------------------------------------------------------ the green band
/** The tabs grow out of the page below. On a phone their row starts under the portrait. */
function Band({ row, sub, badge, tabs, tab, onTab, onEdit, menu }) {
  const list = useActiveInView(tab)
  return (
    <Rise className="relative mt-9">
      <div className="relative rounded-[20px] bg-brand px-4" style={{ backgroundImage: 'linear-gradient(100deg, var(--color-brand) 0%, var(--color-brand-press) 100%)' }}>
        <div className="flex min-h-[84px] min-w-0 flex-col justify-end xl:flex-row xl:items-end xl:gap-x-8">
          <div className="ml-[152px] min-w-0 py-3 pr-32 max-sm:pr-0 max-sm:pt-14 xl:self-center xl:pr-0">
            <h1 className="display truncate text-[28px] text-white max-sm:text-[24px] max-sm:whitespace-normal">{person(row)}</h1>
            <p className="truncate text-[13.5px] text-white/75 max-sm:whitespace-normal">{sub}</p>
          </div>
          <div ref={list} role="tablist" aria-label={person(row)} className="-mx-3.5 mt-7 flex items-end gap-0.5 overflow-x-auto px-3.5 [scrollbar-width:none] md:mt-0 md:ml-[138px] xl:mr-36 xl:ml-0">
            {tabs.map(({ value, label }) => {
              const active = value === tab
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTab(value)}
                  className={cx('relative h-[48px] shrink-0 px-4 text-[15px] font-semibold whitespace-nowrap transition-colors', active ? 'text-leaf-700' : 'text-white/90 hover:text-white')}
                >
                  {active && (
                    <motion.span layoutId="profile-tab" transition={spring} className="absolute inset-0 rounded-t-[14px] bg-mist">
                      <span className="absolute bottom-0 -left-3.5 size-3.5 bg-[radial-gradient(circle_at_0_0,transparent_14px,var(--color-mist)_14.5px)]" />
                      <span className="absolute -right-3.5 bottom-0 size-3.5 bg-[radial-gradient(circle_at_100%_0,transparent_14px,var(--color-mist)_14.5px)]" />
                    </motion.span>
                  )}
                  <span className="relative">{label}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="absolute top-3.5 right-4 flex items-center gap-2 xl:top-1/2 xl:-translate-y-1/2">
          <Button variant="white" size="sm" icon={Pencil} onClick={onEdit}>Edit</Button>
          <Menu trigger={<IconButton icon={Ellipsis} label="More" tone="white" size={32} />} items={menu} />
        </div>
      </div>
      <motion.div
        className="absolute -top-9 left-7"
        initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 17, delay: 0.1 }}
      >
        <Avatar person={row} size={124} ring className={badge ? 'grayscale' : ''} />
        {badge && <span className="absolute -right-3 bottom-1">{badge}</span>}
      </motion.div>
    </Rise>
  )
}

// ------------------------------------------------------------------ the left column
export function Vitals({ title, children }) {
  return (
    <section className="border-t border-line pt-5 first:border-0 first:pt-0">
      <h2 className="mb-2.5 text-[13.5px] font-semibold">{title}</h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">{children}</ul>
    </section>
  )
}

export function VitalRow({ icon: Icon, note, children }) {
  return (
    <li className="flex items-start gap-2.5 text-[13.5px]">
      <Icon size={15} className="mt-0.5 shrink-0 text-ink-3" />
      <span className="min-w-0 break-words">
        {children}
        {note && <span className="block text-[12.5px] text-ink-3">{note}</span>}
      </span>
    </li>
  )
}

export const EmailRow = ({ children }) => <VitalRow icon={Mail}><Email>{children}</Email></VitalRow>

export function PersonLink({ row, to, note }) {
  return (
    <li>
      <Link to={to} className="group flex items-center gap-2.5">
        <Avatar person={row} size={36} />
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-semibold group-hover:text-link">{person(row)}</span>
          <span className="block truncate text-[12.5px] text-ink-3">{note}</span>
        </span>
      </Link>
    </li>
  )
}

// ------------------------------------------------------------------ the fields of the record
const GROUP_ICONS = { Personal: CircleUserRound, Contact, Studies: GraduationCap, Job: BriefcaseBusiness }

/** The fields of the form, group by group. `groups` names the ones to show. */
export function Details({ config, row, data, groups }) {
  const sections = config.fields.reduce(
    (list, field) => (field.group ? [...list, [field]] : [...list.slice(0, -1), [...list.at(-1), field]]),
    [],
  )
  return sections.filter(([first]) => groups.includes(first.group)).map((fields, index) => (
    <Card key={fields[0].group}>
      <SectionTitle icon={GROUP_ICONS[fields[0].group]}>{fields[0].group}</SectionTitle>
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
        {index === 0 && groups[0] === 'Personal' && <Info label={capital(config.singular) + ' #'}><span className="num">{row[config.id]}</span></Info>}
        {fields.map((field) => (
          <Info key={field.key} label={field.label}><FieldValue field={field} row={row} data={data} /></Info>
        ))}
      </dl>
    </Card>
  ))
}

// ------------------------------------------------------------------ the page
/**
 * The page of one person. `tabs` are { value, label, Show }, `Side` is the column on the left.
 * `sub` and `badge` work out the line under the name and the pill on the portrait, `menu` the extra actions.
 */
export default function Profile({ config, needs, sub, badge, menu, tabs, Side }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params, change, { open, close }] = useUrl()
  const { data, ready, loading, error } = useCollections(needs)
  const { endpoint, singular, title } = config

  if (!ready) {
    return (
      <Page>
        <Problem error={error} />
        {loading && (
          <div role="status" aria-label="Loading">
            <Skeleton className="mt-9 h-[84px] !rounded-[20px]" />
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
              <Skeleton className="h-80" />
              <Skeleton className="h-96 !rounded-2xl" />
            </div>
          </div>
        )}
      </Page>
    )
  }

  const row = byId(data[endpoint], config.id, id)
  if (!row) {
    return (
      <Page>
        <Card className="mt-9">
          <Empty icon={UserRoundX} title={'No ' + singular + ' has number ' + id} action={<Button variant="primary" to={'/' + endpoint}>{'See All ' + title}</Button>}>
            The record may have been deleted, or the address is not complete.
          </Empty>
        </Card>
      </Page>
    )
  }

  const tab = tabs.find((item) => item.value === params.get('tab')) ?? tabs[0]
  const remove = async () => {
    if (await removeRecord(config, row, data)) navigate('/' + endpoint, { replace: true })
  }
  return (
    <Page key={id}>
      <Problem error={error} stale />
      <Band
        row={row}
        sub={sub(row, data)}
        badge={badge?.(row)}
        tabs={tabs}
        tab={tab.value}
        onTab={(value) => change({ tab: value === tabs[0].value ? null : value })}
        onEdit={() => open({ edit: '1' })}
        menu={[...(menu?.(row, data) ?? []), null, { text: 'Delete ' + capital(singular), icon: Trash2, danger: true, onSelect: remove }]}
      />
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <Rise className="order-2 grid grid-cols-[minmax(0,1fr)] content-start gap-6 pl-1 lg:order-1"><Side row={row} data={data} /></Rise>
        <Swap id={tab.value} y={10} className="order-1 grid grid-cols-1 min-w-0 content-start gap-5 lg:order-2"><tab.Show row={row} data={data} /></Swap>
      </div>
      <RecordDialogs
        config={config}
        data={data}
        at={params.get('edit') === '1' ? { id: row[config.id], editing: true } : null}
        onMove={() => close({ edit: null })}
      />
    </Page>
  )
}
