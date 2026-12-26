import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { cx } from '../../lib/cx'

const PageOpening = createContext(null)
const OPENING_MS = 350
const STEP_SECONDS = 0.055

/**
 * A page. The blocks that are there when it opens rise into place one after the other.
 * Every block animates itself, so one that arrives later (another tab, loaded rows) never
 * waits for a sequence that is already over.
 */
export function Page({ children, className }) {
  const opened = useRef(null)
  const count = useRef(0)
  // The place of a block in the opening sequence, 0 for anything that arrives after it.
  const place = useCallback(() => {
    const now = performance.now()
    opened.current ??= now
    if (now - opened.current > OPENING_MS) return 0
    count.current += 1
    return count.current - 1
  }, [])
  return (
    <PageOpening.Provider value={place}>
      <div className={cx('mx-auto w-full max-w-[1240px]', className)}>{children}</div>
    </PageOpening.Provider>
  )
}

function useRiseIn() {
  const place = useContext(PageOpening)
  const [delay] = useState(() => (place ? Math.min(place(), 8) * STEP_SECONDS : 0))
  return {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { type: 'spring', stiffness: 320, damping: 30, delay },
  }
}

export function Rise({ className, ...rest }) {
  return <motion.div {...useRiseIn()} className={className} {...rest} />
}

/**
 * Shows new content the moment `id` changes: another tab, page or month. The old content is
 * gone at once and nothing waits for an exit, so the place is never empty.
 */
export function Swap({ id, children, className, y = 8 }) {
  // What is there when the page opens does not move, only what replaces it.
  const [shown, setShown] = useState({ id, moved: false })
  if (shown.id !== id) setShown({ id, moved: true })
  return (
    <motion.div
      key={id}
      initial={shown.moved ? { opacity: 0, y } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function Card({ children, className, pad = true, ...rest }) {
  return (
    <motion.div {...useRiseIn()} className={cx('rounded-2xl bg-card shadow-card', pad && 'p-5', className)} {...rest}>
      {children}
    </motion.div>
  )
}

/** The small green heading at the top of a home card. */
export function CardTitle({ icon: Icon, children, action }) {
  return (
    <div className="mb-4 flex min-h-7 items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[14.5px] font-semibold text-leaf-700">
        <Icon size={16} strokeWidth={2.3} />
        {children}
      </h2>
      {action}
    </div>
  )
}

/** The serif heading of a section on a page or profile. */
export function SectionTitle({ icon: Icon, children, action, className }) {
  return (
    <div className={cx('mb-4 flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 className="display flex items-center gap-2.5 text-[21px] text-leaf-700">
        {Icon && <Icon size={20} strokeWidth={2.3} className="shrink-0" />}
        {children}
      </h2>
      {action}
    </div>
  )
}

export function PageHeader({ title, sub, children }) {
  return (
    <Rise className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-[34px] text-leaf-700">{title}</h1>
        {sub && <p className="mt-1 text-ink-2">{sub}</p>}
      </div>
      {children && <div className="no-print flex min-w-0 flex-wrap items-center gap-2.5">{children}</div>}
    </Rise>
  )
}
