import { useEffect, useMemo, useRef, useState } from 'react'
import { Command } from 'cmdk'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search as Lens, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Popover, Select } from 'radix-ui'
import { DayPicker } from 'react-day-picker'
import { cx } from '../../lib/cx'
import { addMonths, localDate, parseDate, writeDate } from '../../lib/localDate'
import { spring } from '../../lib/motion'
import { formatDate, preferences } from '../../lib/records'
import { useActiveInView } from '../../lib/useActiveInView'
import { Button } from './Button'
import { Scroll } from './Scroll'

/** A label, a control and the line under it. The control gets `id` and describes itself by it. */
export function Field({ id, label, optional, error, hint, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink-2">
        {label}{optional && <span className="font-normal text-ink-3"> (optional)</span>}
      </label>
      {children}
      {error
        ? <p id={id + '-error'} className="mt-1 text-[12.5px] font-medium text-rose-deep">{error}</p>
        : hint && <p id={id + '-hint'} className="mt-1 text-[12.5px] text-ink-3">{hint}</p>}
    </div>
  )
}

/** The round search box on top of a table. */
export function Search({ label, placeholder = label, value, onChange, className = 'w-64 max-sm:w-full' }) {
  return (
    <label className={cx('search', className)}>
      <Lens size={15} className="shrink-0 text-ink-3" />
      <input type="search" spellCheck={false} aria-label={label} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
      {value && (
        <button type="button" aria-label="Clear the search" onClick={() => onChange('')} className="-mr-1.5 grid size-6 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-fog hover:text-ink">
          <X size={14} />
        </button>
      )}
    </label>
  )
}

// ------------------------------------------------------------------ dropdowns
const SHOWN = 80

function Choice({ item, children }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {item.mark}
      <span className="min-w-0">
        {children}
        {item.note && <span className="block truncate text-[12px] text-ink-3">{item.note}</span>}
      </span>
    </span>
  )
}
const Tick = () => <Check size={15} strokeWidth={2.6} className="shrink-0 text-leaf-600" />
const Arrow = () => <ChevronDown size={16} className="shrink-0 text-ink-2" />

function ShortList({ items, current, onChange, disabled, placeholder, trigger }) {
  return (
    <Select.Root value={current?.key ?? ''} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger {...trigger}>
        <span className="truncate"><Select.Value placeholder={placeholder}>{current?.text}</Select.Value></span>
        <Arrow />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="popover max-h-[min(400px,var(--radix-select-content-available-height))] max-w-[calc(100vw-24px)] min-w-[var(--radix-select-trigger-width)] overflow-hidden"
        >
          <Select.ScrollUpButton className="grid h-6 place-items-center text-ink-3"><ChevronUp size={15} /></Select.ScrollUpButton>
          <Select.Viewport className="p-1.5">
            {items.map((item) => (
              <Select.Item key={item.key} value={item.key} className="menu-item justify-between">
                <Choice item={item}><Select.ItemText>{item.text}</Select.ItemText></Choice>
                <Select.ItemIndicator><Tick /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="grid h-6 place-items-center text-ink-3"><ChevronDown size={15} /></Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

function SearchList({ items, current, label, start, onPick }) {
  const [search, setSearch] = useState(start)
  const list = useRef(null)
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = words.length
    ? items.filter((item) => words.every((word) => (item.text + ' ' + (item.note ?? '')).toLowerCase().includes(word)))
    : items
  const shown = matches.slice(0, SHOWN)
  if (current && !words.length && !shown.includes(current)) shown.unshift(current)

  // Open where the current choice is, not at the top of a long list.
  useEffect(() => {
    list.current?.querySelector('[data-chosen="true"]')?.scrollIntoView({ block: 'center' })
  }, [])

  return (
    <Command shouldFilter={false} loop defaultValue={current?.key} label={label}>
      <div className="flex h-11 items-center gap-2.5 border-b border-line px-3.5">
        <Lens size={15} className="shrink-0 text-ink-3" />
        <Command.Input value={search} onValueChange={setSearch} placeholder="Type to search" spellCheck={false} className="w-full bg-transparent outline-none" />
      </div>
      <Scroll kind="list" className="max-h-72">
        <Command.List ref={list} className="p-1.5">
          {!shown.length && <p className="px-3 py-6 text-center text-ink-3">Nothing matches “{search}”.</p>}
          {shown.map((item) => (
            <Command.Item
              key={item.key}
              value={item.key}
              data-chosen={item === current}
              onSelect={() => onPick(item.key)}
              className="menu-item justify-between"
            >
              <Choice item={item}><span className="block truncate">{item.text}</span></Choice>
              {item === current && <Tick />}
            </Command.Item>
          ))}
          {matches.length > SHOWN && <p className="px-2.5 py-2 text-[12.5px] text-ink-3">{matches.length - SHOWN} more. Type to narrow the list.</p>}
        </Command.List>
      </Scroll>
    </Command>
  )
}

function LongList({ items, current, onChange, disabled, placeholder, label, trigger }) {
  const [open, setOpen] = useState(false)
  const [start, setStart] = useState('')
  const show = (letters) => {
    setStart(letters)
    setOpen(true)
  }
  // The cursor goes behind the letter that opened the list, so the next one does not replace it.
  const toSearch = (event) => {
    event.preventDefault()
    const input = event.currentTarget.querySelector('input')
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }
  // A letter opens the list and starts the search, the arrows open it as in any dropdown.
  const typing = (event) => {
    const letter = event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
    if (!letter && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    show(letter ? event.key : '')
  }
  return (
    <Popover.Root open={open} onOpenChange={(next) => (next ? show('') : setOpen(false))} modal>
      <Popover.Trigger {...trigger} disabled={disabled} role="combobox" aria-expanded={open} data-placeholder={current ? undefined : ''} onKeyDown={typing}>
        <span className="truncate">{current?.text ?? placeholder}</span>
        <Arrow />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={toSearch}
          className="popover w-[max(var(--radix-popover-trigger-width),270px)] max-w-[calc(100vw-24px)] overflow-hidden"
        >
          <SearchList items={items} current={current} label={label} start={start} onPick={(key) => { onChange(key); setOpen(false) }} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/**
 * A dropdown. Choices are [key, text, note, mark]; note and mark (an icon or portrait) can be left out.
 * Long lists get a search box. `look="pill"` is the round one used in toolbars.
 */
export function Pick({
  id, label, choices, value, onChange, placeholder, disabled, invalid, describedBy, look = 'field', search, className,
}) {
  const items = useMemo(
    () => choices.map(([key, text, note, mark]) => ({ key: String(key), text: String(text), note, mark })),
    [choices],
  )
  const current = items.find((item) => item.key === String(value ?? ''))
  const List = search ?? items.length > 9 ? LongList : ShortList
  return (
    <List
      items={items}
      current={current}
      onChange={onChange}
      disabled={disabled}
      label={label}
      placeholder={placeholder ?? 'Choose…'}
      trigger={{
        id,
        'aria-label': id ? undefined : label,
        'aria-invalid': invalid || undefined,
        'aria-describedby': describedBy,
        className: cx(
          'field flex items-center justify-between gap-2 text-left data-[placeholder]:text-ink-3',
          look === 'pill' && '!h-9 !rounded-full !px-4 text-[13.5px]',
          className,
        ),
      }}
    />
  )
}

// ------------------------------------------------------------------ dates
const FIRST_MONTH = new Date(1940, 0)
const LAST_MONTH = new Date(new Date().getFullYear() + 10, 11)

function MonthOrYear({ options, value, onChange, 'aria-label': label }) {
  return (
    <Pick
      look="pill"
      label={label}
      value={value}
      choices={options.filter((item) => !item.disabled).map((item) => [item.value, item.label])}
      onChange={(next) => onChange({ target: { value: next } })}
      className="!h-8 !w-auto !px-3 font-semibold"
    />
  )
}

/** A month of days. `marked` puts a dot under the given days, a set of YYYY-MM-DD. */
export function Calendar({ marked, ...rest }) {
  return (
    <DayPicker
      mode="single"
      showOutsideDays
      weekStartsOn={Number(preferences().weekStart ?? 6)}
      modifiers={{ marked: (day) => Boolean(marked?.has(localDate(day))) }}
      modifiersClassNames={{ marked: 'has-dot' }}
      {...rest}
    />
  )
}

function DayChooser({ value, optional, openAt, min, max, marked, onPick }) {
  const [draft, setDraft] = useState(value ?? '')
  const [month, setMonth] = useState(() => parseDate(value) ?? parseDate(openAt) ?? new Date())
  const allowed = (day) => (!min || day >= min) && (!max || day <= max)
  const today = localDate()

  const type = (raw) => {
    // Puts the dashes in while typing 20261226. Deleting is left alone.
    const digits = raw.replace(/\D/g, '').slice(0, 8)
    const next = raw.length > draft.length
      ? [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join('-')
      : raw
    setDraft(next)
    if (parseDate(next)) setMonth(parseDate(next))
  }

  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <input
          className="field num !h-9 min-w-0 !flex-1"
          aria-label="Type a date as year, month and day"
          placeholder="YYYY-MM-DD"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          value={draft}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (parseDate(draft) && allowed(draft)) onPick(draft)
          }}
        />
        {!openAt && allowed(today) && <Button size="sm" onClick={() => onPick(today)}>Today</Button>}
        {optional && value && <Button size="sm" variant="ghost" onClick={() => onPick('')}>Clear</Button>}
      </div>
      <Calendar
        captionLayout="dropdown"
        startMonth={FIRST_MONTH}
        endMonth={LAST_MONTH}
        month={month}
        onMonthChange={setMonth}
        selected={parseDate(draft)}
        marked={marked}
        disabled={[min && { before: parseDate(min) }, max && { after: parseDate(max) }].filter(Boolean)}
        components={{ Dropdown: MonthOrYear }}
        // Short names leave room for the arrows next to the year.
        formatters={{ formatMonthDropdown: (date) => writeDate(localDate(date), { month: 'short' }) }}
        onDayClick={(day, { disabled }) => !disabled && onPick(localDate(day))}
      />
    </>
  )
}

/** A date, chosen in a calendar or typed. `value` is YYYY-MM-DD or empty. */
export function DateField({ id, label, value, onChange, disabled, invalid, describedBy, look, ...rest }) {
  const [open, setOpen] = useState(false)
  const text = value ? formatDate(value, true) : 'Pick a date'
  return (
    <Popover.Root open={open} onOpenChange={setOpen} modal>
      <Popover.Trigger
        id={id}
        type="button"
        disabled={disabled}
        aria-label={label + ': ' + text}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cx('field flex items-center justify-between gap-2 text-left', look === 'pill' && '!h-9 !rounded-full !px-4 text-[13.5px]', !value && 'text-ink-3')}
      >
        <span className="truncate">{text}</span>
        <CalendarDays size={16} className="shrink-0 text-leaf-600" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label={label}
          className="popover p-3"
          // On a phone the keyboard would cover the calendar.
          onOpenAutoFocus={(event) => matchMedia('(pointer: coarse)').matches && event.preventDefault()}
        >
          <DayChooser value={value} onPick={(next) => { setOpen(false); if (next !== (value ?? '')) onChange(next) }} {...rest} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Stepper({ previous, next, onPrevious, onNext, children }) {
  const arrow = 'grid size-8 place-items-center rounded-full text-ink-2 transition-colors hover:bg-fog disabled:opacity-30'
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-card p-0.5 shadow-card">
      <button type="button" aria-label={previous} onClick={onPrevious} disabled={!onPrevious} className={arrow}><ChevronLeft size={17} /></button>
      {children}
      <button type="button" aria-label={next} onClick={onNext} disabled={!onNext} className={arrow}><ChevronRight size={17} /></button>
    </div>
  )
}

/** One day with an arrow on each side. It goes no further than `max`. */
export function DayStepper({ value, onChange, disabled, max }) {
  const day = parseDate(value)
  const move = (by) => {
    const next = localDate(new Date(day.getFullYear(), day.getMonth(), day.getDate() + by))
    return disabled || (max && next > max) ? undefined : () => onChange(next)
  }
  return (
    <Stepper previous="Previous day" next="Next day" onPrevious={move(-1)} onNext={move(1)}>
      <span className="min-w-44 px-2 text-center font-semibold">
        {value === localDate() && 'Today, '}{writeDate(value, { weekday: 'short', month: 'short', day: 'numeric' })}
      </span>
    </Stepper>
  )
}

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))

/** A month as YYYY-MM, with an arrow on each side and a year of months in the middle. */
export function MonthPicker({ value, onChange, min, max }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(() => Number(value.slice(0, 4)))
  const allowed = (month) => (!min || month >= min) && (!max || month <= max)
  const move = (by) => (allowed(addMonths(value, by)) ? () => onChange(addMonths(value, by)) : undefined)
  const round = 'grid size-8 place-items-center rounded-full transition-colors hover:bg-fog'
  return (
    <Stepper previous="Previous month" next="Next month" onPrevious={move(-1)} onNext={move(1)}>
      <Popover.Root open={open} onOpenChange={(next) => { setOpen(next); setYear(Number(value.slice(0, 4))) }}>
        <Popover.Trigger type="button" className="min-w-36 rounded-full px-3 py-1.5 text-center font-semibold transition-colors hover:bg-fog">
          {writeDate(value, { month: 'long', year: 'numeric' })}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content sideOffset={8} collisionPadding={12} className="popover w-64 p-3" aria-label="Choose a month">
            <div className="mb-2 flex items-center justify-between">
              <button type="button" aria-label="Previous year" onClick={() => setYear(year - 1)} className={round}><ChevronLeft size={16} /></button>
              <span className="display text-base text-leaf-700">{year}</span>
              <button type="button" aria-label="Next year" onClick={() => setYear(year + 1)} className={round}><ChevronRight size={16} /></button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {MONTHS.map((number) => {
                const month = year + '-' + number
                return (
                  <button
                    key={month}
                    type="button"
                    disabled={!allowed(month)}
                    onClick={() => { onChange(month); setOpen(false) }}
                    className={cx('rounded-lg py-2 text-[13.5px] font-medium transition-colors disabled:opacity-30', month === value ? 'bg-brand text-white' : 'hover:bg-leaf-50')}
                  >
                    {writeDate(month, { month: 'short' })}
                  </button>
                )
              })}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Stepper>
  )
}

// ------------------------------------------------------------------ tabs
/** Rounded tabs whose white pill slides to the chosen one. Items: { value, label, icon, count }. */
export function Segmented({ id, label, value, onChange, items, disabled }) {
  const row = useActiveInView(value)
  return (
    <div ref={row} role="tablist" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-fog p-1 [scrollbar-width:none]">
      {items.map(({ value: key, label: text, icon: Icon, count }) => {
        const active = key === value
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onChange(key)}
            className={cx(
              'relative flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold whitespace-nowrap transition-colors',
              active ? 'text-leaf-700' : 'text-ink-2 hover:text-ink',
            )}
          >
            {active && <motion.span layoutId={'segment-' + id} transition={spring} className="absolute inset-0 rounded-full bg-lifted shadow-card" />}
            <span className="relative flex items-center gap-2">
              {Icon && <Icon size={15} strokeWidth={2.2} />}
              {text}
              {count > 0 && (
                <span className={cx('num grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-bold', active ? 'bg-brand text-white' : 'bg-grip text-ink')}>
                  {count.toLocaleString('en-US')}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
