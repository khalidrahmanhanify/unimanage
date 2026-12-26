import { cx } from '../lib/cx'

/** Two leaves that open like a book. */
export function BookMark({ size = 28, vein = 'var(--color-card)', className }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <path d="M16 28C16 16 20.5 9 30.5 6.5 31.5 18.5 26.5 26.5 16 28z" fill="currentColor" />
      <path d="M16 28C16 16 11.5 9 1.5 6.5.5 18.5 5.5 26.5 16 28z" fill="currentColor" opacity="0.72" />
      <path d="M16 28.5c2-7 5-11.5 9.5-15M16 28.5c-2-7-5-11.5-9.5-15" fill="none" stroke={vein} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export default function Logo({ white, size = 26, className }) {
  return (
    <span className={cx('inline-flex items-center gap-2 select-none', white ? 'text-white' : 'text-leaf-600', className)}>
      <BookMark size={size} vein={white ? '#1c5010' : undefined} />
      <span className="flex items-baseline" style={{ fontSize: size * 0.86 }}>
        <span className="font-extrabold tracking-[-0.03em]">uni</span>
        <span className={cx('font-light tracking-[-0.01em]', white ? 'text-white/85' : 'text-leaf-500')}>manage</span>
      </span>
    </span>
  )
}
