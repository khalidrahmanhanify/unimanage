import { useEffect, useId, useRef } from 'react'
import { CircleAlert, CircleCheck, Info as InfoMark, TriangleAlert, X } from 'lucide-react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { Switch } from 'radix-ui'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/cx'
import { refreshData } from '../../lib/data'
import { fillUp } from '../../lib/motion'
import { currency } from '../../lib/records'
import { Button } from './Button'

const TILE = {
  mist: 'bg-mist text-leaf-700',
  green: 'bg-leaf-50 text-leaf-700',
  amber: 'bg-amber-soft text-amber-deep',
  rose: 'bg-rose-soft text-rose-deep',
  sky: 'bg-sky-soft text-sky-deep',
  plum: 'bg-plum-soft text-plum-deep',
}

export function IconTile({ icon: Icon, size = 40, tone = 'mist', className }) {
  return (
    <span className={cx('inline-grid shrink-0 place-items-center rounded-xl', TILE[tone], className)} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.46)} strokeWidth={2.1} />
    </span>
  )
}

const TONES = {
  green: 'bg-leaf-50 text-leaf-700 ring-leaf-200',
  amber: 'bg-amber-soft text-amber-deep ring-amber-edge',
  rose: 'bg-rose-soft text-rose-deep ring-rose-edge',
  sky: 'bg-sky-soft text-sky-deep ring-sky-edge',
  plum: 'bg-plum-soft text-plum-deep ring-plum-edge',
  grey: 'bg-fog text-ink-2 ring-line',
}

export function Pill({ tone = 'grey', children, dot, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const WORDS = {
  green: ['active', 'enrolled', 'paid', 'present', 'completed', 'passed', 'running'],
  rose: ['unpaid', 'absent', 'suspended', 'failed'],
  amber: ['partial', 'late'],
  sky: ['graduated', 'excused', 'upcoming'],
}

/** A status in a coloured pill. The colour comes from the word itself. */
export function Status({ children, className }) {
  if (!children) return <span className="text-ink-3">—</span>
  const word = String(children).toLowerCase()
  const tone = Object.keys(WORDS).find((key) => WORDS[key].includes(word)) ?? 'grey'
  return <Pill tone={tone} dot className={className}>{children}</Pill>
}

/** An amount with its currency small in front. Cents show only when there are any. */
export function Money({ value, className }) {
  if (value == null || value === '') return <span className={className}>—</span>
  const digits = Number.isInteger(Number(value)) ? 0 : 2
  const text = new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
  return <span className={cx('num whitespace-nowrap', className)}><Currency />{text}</span>
}

export function Currency() {
  return <span className="mr-1 text-[0.72em] font-medium opacity-60">{currency()}</span>
}

/** A number that counts up to its value when it appears or changes. */
export function CountUp({ value, decimals = 0, duration = 0.9, className }) {
  const ref = useRef(null)
  const from = useRef(0)
  const still = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    const show = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    if (still) {
      node.textContent = show.format(value)
      return undefined
    }
    const run = animate(from.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (now) => { node.textContent = show.format(now) },
    })
    from.current = value
    return () => run.stop()
  }, [value, decimals, duration, still])
  return <span ref={ref} className={cx('num', className)}>0</span>
}

/** A thin bar for a share of 100. */
export function Meter({ value, color = 'var(--color-leaf)', delay = 0.15, className }) {
  return (
    <span className={cx('block h-1.5 overflow-hidden rounded-full bg-fog', className)}>
      <motion.span
        className="block h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: Math.min(100, Math.max(0, value ?? 0)) + '%' }}
        transition={fillUp(delay)}
      />
    </span>
  )
}

export function Skeleton({ className }) {
  return <div className={cx('skeleton', className)} />
}

/** Grey shapes in the place of rows that are still loading. */
export function LoadingRows({ rows = 8, className = 'h-14' }) {
  return (
    <div className="grid gap-2 p-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className={className} />)}
    </div>
  )
}

/** What to show where there is nothing yet, with a way forward. */
export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 grid size-14 place-items-center rounded-2xl bg-leaf-50 text-leaf-600">
        <Icon size={26} strokeWidth={1.8} />
      </span>
      <p className="display text-lg text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-ink-2">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Loading failed. Says what happened and offers to try again. */
export function Problem({ error, stale }) {
  if (!error) return null
  return (
    <div role="alert" className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-edge bg-rose-soft p-4 text-rose-deep">
      <X size={18} className="shrink-0" />
      <p className="min-w-0 flex-1 basis-64 font-semibold">{stale && 'Showing the last data that arrived. '}{error}</p>
      <Button size="sm" variant="danger" onClick={refreshData}>Try Again</Button>
    </div>
  )
}

const NOTICE = {
  green: ['bg-leaf-50 text-leaf-700', CircleCheck],
  amber: ['bg-amber-soft text-amber-deep', TriangleAlert],
  rose: ['bg-rose-soft text-rose-deep', CircleAlert],
  sky: ['bg-sky-soft text-sky-deep', InfoMark],
}

/** One line that needs to be read, with an optional button at its end. */
export function Notice({ tone = 'sky', children, action, className, ...rest }) {
  const [look, Icon] = NOTICE[tone]
  return (
    <div className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 text-[13.5px] font-medium', look, className)} {...rest}>
      <Icon size={18} className="shrink-0" />
      <p className="min-w-0 flex-1">{children}</p>
      {action}
    </div>
  )
}

export function Toggle({ checked, onChange, label, id: given }) {
  const made = useId()
  const id = given ?? made
  return (
    <div className="flex items-center gap-2.5">
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-6 w-11 shrink-0 rounded-full bg-edge transition-colors data-[state=checked]:bg-brand"
      >
        <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform duration-200 data-[state=checked]:translate-x-[22px]" />
      </Switch.Root>
      {label && <label htmlFor={id} className="cursor-pointer text-[13.5px] font-semibold">{label}</label>}
    </div>
  )
}

/** A small framed fact: an icon, a value and what it is. With `to` it is a link. */
export function Fact({ icon, label, to, children }) {
  const Tag = to ? Link : 'div'
  return (
    <Tag to={to} className={cx('flex min-w-0 items-center gap-3 rounded-xl border border-line px-3.5 py-3', to && 'transition-colors hover:border-edge-2 hover:bg-mist')}>
      {icon && <IconTile icon={icon} size={36} />}
      <span className="min-w-0">
        <span className="num block truncate font-semibold">{children}</span>
        <span className="block truncate text-[12.5px] text-ink-2">{label}</span>
      </span>
    </Tag>
  )
}

/** A label with its value, for a <dl>. */
export function Info({ label, children, className }) {
  return (
    <div className={cx('min-w-0', className)}>
      <dt className="text-[12.5px] text-ink-3">{label}</dt>
      <dd className="mt-0.5 min-h-6 text-[14.5px] font-medium break-words">
        {children == null || children === '' ? <NotGiven /> : children}
      </dd>
    </div>
  )
}
export const NotGiven = () => <span className="font-normal text-ink-3">Not given</span>
