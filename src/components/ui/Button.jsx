import { Ellipsis, LoaderCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/cx'
import { spring } from '../../lib/motion'
import { Tip } from './Overlays'

const VARIANT = {
  primary: 'border-brand bg-brand text-white hover:border-brand-press hover:bg-brand-press shadow-[0_1px_0_rgb(255_255_255/0.2)_inset]',
  outline: 'border-leaf-600 bg-card text-leaf-700 hover:bg-leaf-50',
  ghost: 'border-transparent bg-transparent text-ink-2 hover:bg-fog hover:text-ink',
  danger: 'border-rose/60 bg-card text-rose hover:bg-rose/8',
  white: 'border-white/40 bg-white/14 text-white hover:bg-white/24',
}
const SIZE = {
  sm: 'h-8 gap-1.5 px-3.5 text-[13px]',
  md: 'h-10 gap-2 px-5 text-sm',
  lg: 'h-12 gap-2 px-7 text-[15px]',
}
const ICON = {
  plain: 'text-ink-2 hover:bg-fog hover:text-ink aria-expanded:bg-fog aria-expanded:text-ink',
  outline: 'border border-leaf-600 text-leaf-700 hover:bg-leaf-50',
  white: 'border border-white/40 bg-white/14 text-white hover:bg-white/24 aria-expanded:bg-white/24',
}
const MotionLink = motion.create(Link)

/** A round button. With `to` it is a link that looks like one. */
export function Button({
  variant = 'outline', size = 'md', icon: Icon, loading, full, grow, to, children, className, disabled, ...rest
}) {
  const off = disabled || loading
  const small = size === 'sm'
  const Tag = to ? MotionLink : motion.button
  return (
    <Tag
      {...(to ? { to } : { type: 'button', disabled: off })}
      whileTap={off ? undefined : { scale: 0.96 }}
      transition={spring}
      className={cx(
        'no-print inline-flex items-center justify-center rounded-full border font-semibold whitespace-nowrap transition-colors disabled:opacity-50',
        VARIANT[variant], SIZE[size], full ? 'w-full' : grow ? 'min-w-0 flex-1' : 'shrink-0', className,
      )}
      {...rest}
    >
      {loading
        ? <LoaderCircle size={small ? 14 : 16} className="animate-spin" />
        : Icon && <Icon size={small ? 14 : 16} strokeWidth={2.2} className="shrink-0" />}
      {children}
    </Tag>
  )
}

/** A round button with only an icon. Its name shows on hover. */
export function IconButton({ icon: Icon, label, tone = 'plain', size = 36, to, className, ...rest }) {
  const Tag = to ? Link : 'button'
  return (
    <Tip text={label}>
      <Tag
        {...(to ? { to } : { type: 'button' })}
        aria-label={label}
        style={{ width: size, height: size }}
        className={cx('inline-grid shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40', ICON[tone], className)}
        {...rest}
      >
        <Icon size={Math.round(size * 0.48)} strokeWidth={2} />
      </Tag>
    </Tip>
  )
}

/** The three dots at the end of a row. */
export function MoreButton({ label = 'More', className, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx('inline-grid size-8 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-fog hover:text-ink aria-expanded:bg-fog aria-expanded:text-ink', className)}
      {...rest}
    >
      <Ellipsis size={17} />
    </button>
  )
}
