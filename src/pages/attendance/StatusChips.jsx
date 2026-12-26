import { cx } from '../../lib/cx'

const statuses = ['Present', 'Late', 'Excused', 'Absent']
const FILL = {
  Present: 'bg-brand text-white',
  Late: 'bg-sun text-[#2b1e00]',
  Excused: 'bg-sky text-white',
  Absent: 'bg-rose text-white',
}
const DOT = { Present: 'bg-leaf', Late: 'bg-sun', Excused: 'bg-sky', Absent: 'bg-rose' }

/** The four things a student can be on a day. The chosen one is filled with its colour. */
export default function StatusChips({ label, value, onChange, disabled, small }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 max-sm:grid max-sm:grid-cols-4">
      {statuses.map((status) => {
        const chosen = value === status
        return (
          <button
            key={status}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChange(status)}
            className={cx(
              'flex items-center gap-2 rounded-full border font-semibold max-sm:justify-center max-sm:px-0 transition-[background-color,border-color,color,box-shadow] disabled:opacity-60',
              small ? 'h-8 px-3 text-[13px]' : 'h-9 px-3.5 text-[13.5px]',
              chosen ? 'border-transparent shadow-card ' + FILL[status] : 'border-line bg-card text-ink-2 hover:border-edge-2',
            )}
          >
            <span className={cx('size-2 rounded-full max-sm:hidden', chosen ? 'bg-current' : DOT[status])} />
            {status}
          </button>
        )
      })}
    </div>
  )
}
