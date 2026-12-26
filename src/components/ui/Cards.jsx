import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/cx'
import { spring } from '../../lib/motion'
import { IconTile, Meter } from './Bits'
import { Card } from './Page'

const FIGURE = { amber: 'text-amber-deep', rose: 'text-rose-deep' }

/** A big number with an icon and what it counts. With `to` the whole tile is a link. */
export function StatTile({ icon, label, tone, to, children }) {
  return (
    <Card pad={false} className={cx('relative', to && 'transition-shadow hover:shadow-lift')}>
      <div className="flex items-center gap-3.5 px-5 py-4">
        <IconTile icon={icon} size={44} />
        <div className="min-w-0">
          <p className={cx('display text-[24px]', FIGURE[tone] ?? 'text-leaf-700')}>{children}</p>
          {to
            ? <Link to={to} className="block truncate text-[13px] text-ink-2 after:absolute after:inset-0 after:rounded-2xl">{label}</Link>
            : <p className="truncate text-[13px] text-ink-2">{label}</p>}
        </div>
      </div>
    </Card>
  )
}

/** A number that is part of a whole: icon, value, a thin bar and a line that explains it. */
export function MeterCard({ icon, label, share, color, note, index = 0, action, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: index * 0.06 }}
      whileHover={{ y: -3 }}
      className="flex flex-col items-start rounded-2xl bg-card p-5 shadow-card"
    >
      <IconTile icon={icon} size={42} />
      <p className="display mt-3 text-[24px] text-leaf-700">{children}</p>
      <p className="text-[13.5px] font-semibold">{label}</p>
      {share != null && <Meter value={share} color={color} delay={0.2 + index * 0.06} className="mt-3 w-full" />}
      <p className={cx('text-[12.5px] text-ink-3', share == null ? 'mt-3' : 'mt-1.5')}>{note}</p>
      {action && <div className="mt-auto pt-3.5">{action}</div>}
    </motion.div>
  )
}

/**
 * One row of a list: a picture, a name with a line under it, and something at the end.
 * The name opens the page `to` or calls `onOpen`.
 */
export function ListRow({ mark, title, note, to, onOpen, className, children }) {
  const look = 'text-left font-semibold text-link hover:underline'
  return (
    <li className={cx('flex items-center gap-3.5 border-b border-line py-3 last:border-0', className)}>
      {mark}
      <div className="min-w-0 flex-1">
        {to
          ? <Link to={to} className={look}>{title}</Link>
          : onOpen
            ? <button type="button" onClick={onOpen} className={look}>{title}</button>
            : <p className="font-semibold">{title}</p>}
        {note && <p className="truncate text-[13px] text-ink-2">{note}</p>}
      </div>
      {children}
    </li>
  )
}
