import { useCallback, useState } from 'react'
import { Bell, Building2, CalendarRange, Monitor, Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import { Button, Card, Field, Page, PageHeader, Pick, Rise, Swap, Toggle } from '../../components/ui'
import { confirmAction } from '../../lib/confirm'
import { cx } from '../../lib/cx'
import { useCollections } from '../../lib/data'
import { spring } from '../../lib/motion'
import { notify } from '../../lib/notify'
import { fieldErrors, preferences } from '../../lib/records'
import { useTheme } from '../../lib/theme'
import { useUnsaved } from '../../lib/unsaved'
import { useUrl } from '../../lib/useUrl'
import ThemeSample from './ThemeSample'

const defaults = {
  universityName: 'University Management System',
  email: '',
  phone: '',
  address: '',
  academicYear: 'active',
  currency: 'USD',
  dateFormat: 'MMM D, YYYY',
  weekStart: '6',
  attendanceLevel: '75',
  emailNotifications: true,
  attendanceNotifications: true,
  examNotifications: true,
}
const tabs = [
  { value: 'university', label: 'University', icon: Building2, blurb: 'Its name and how to reach it', text: 'Shown on invoices and next to your name in the menu.' },
  { value: 'formats', label: 'Formats', icon: CalendarRange, blurb: 'Money, dates and attendance', text: 'How money, dates and attendance are shown on every page.' },
  { value: 'appearance', label: 'Appearance', icon: Palette, blurb: 'Light, dark or like Windows', text: 'How UniManage looks on this device. This applies right away.' },
  { value: 'notifications', label: 'Notifications', icon: Bell, blurb: 'What you want to hear about', text: 'What your inbox and the home page list. Sending email needs a mail service that is not connected yet.' },
]
const fields = [
  { key: 'universityName', label: 'University name', type: 'text', wide: true },
  { key: 'email', label: 'Email', type: 'email', optional: true },
  { key: 'phone', label: 'Phone', type: 'tel', optional: true },
]
const formats = (years) => [
  { key: 'academicYear', label: 'Current academic year', choices: [['active', 'The active one'], ...years], hint: 'Filled in for new invoices and semesters.' },
  { key: 'currency', label: 'Currency', choices: [['USD', 'US dollar', 'USD'], ['AFN', 'Afghan afghani', 'AFN'], ['EUR', 'Euro', 'EUR'], ['PKR', 'Pakistani rupee', 'PKR']] },
  { key: 'dateFormat', label: 'Dates', choices: [['MMM D, YYYY', 'Dec 31, 2026'], ['YYYY-MM-DD', '2026-12-31'], ['DD-MM-YYYY', '31-12-2026'], ['MM-DD-YYYY', '12-31-2026']] },
  { key: 'weekStart', label: 'Calendars start on', choices: [['6', 'Saturday'], ['0', 'Sunday'], ['1', 'Monday']] },
  { key: 'attendanceLevel', label: 'Attendance needed', choices: ['60', '65', '70', '75', '80', '85', '90'].map((value) => [value, value + '%']), hint: 'Students below this are listed as needing attention.' },
]
const notices = [
  ['emailNotifications', 'Email', 'University news by email.'],
  ['attendanceNotifications', 'Attendance', 'Students who fall below the attendance needed.'],
  ['examNotifications', 'Exams', 'Exams that were held and have no marks yet.'],
]
const themes = [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Same as Windows', Monitor]]

const askToLeave = () => confirmAction('Leave without saving?', {
  body: 'The settings you changed will go back to what they were.',
  confirmLabel: 'Leave',
  cancelLabel: 'Keep Editing',
})

function University({ form, errors, set }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map(({ key, label, type, optional, wide }) => (
        <Field key={key} id={key} label={label} optional={optional} error={errors[key]} className={wide && 'col-span-full'}>
          <input
            id={key} className="field" type={type} spellCheck={false} maxLength={120} value={form[key]}
            aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? key + '-error' : undefined}
            onChange={(event) => set(key, event.target.value)}
          />
        </Field>
      ))}
      <Field id="address" label="Address" optional className="col-span-full">
        <textarea id="address" className="field" rows="3" maxLength={300} value={form.address} onChange={(event) => set('address', event.target.value)} />
      </Field>
    </div>
  )
}

function Formats({ form, set }) {
  const { data } = useCollections(['academic-years'])
  const names = new Set([...(data['academic-years'] ?? []).map((row) => row.year_name), form.academicYear])
  const years = [...names].filter((name) => name !== 'active').sort().map((name) => [name, name])
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {formats(years).map(({ key, label, choices, hint }) => (
        <Field key={key} id={key} label={label} hint={hint}>
          <Pick id={key} label={label} value={form[key]} choices={choices} onChange={(value) => set(key, value)} describedBy={hint && key + '-hint'} />
        </Field>
      ))}
    </div>
  )
}

function Appearance() {
  const { mode, setMode } = useTheme()
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {themes.map(([value, label, Icon]) => {
        const on = mode === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => setMode(value)}
            className={cx('overflow-hidden rounded-2xl border bg-card text-left transition-[border-color,box-shadow]', on ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-edge-2 hover:shadow-card')}
          >
            <ThemeSample look={value} />
            <span className={cx('flex items-center gap-2 border-t border-line px-4 py-3 font-semibold', on ? 'text-leaf-700' : 'text-ink-2')}><Icon size={16} />{label}</span>
          </button>
        )
      })}
    </div>
  )
}

function Notifications({ form, set }) {
  return (
    <ul>
      {notices.map(([key, title, text]) => (
        <li key={key} className="flex items-center justify-between gap-6 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0">
          <label htmlFor={key} className="cursor-pointer"><span className="block font-semibold">{title}</span><span className="block text-[13px] text-ink-2">{text}</span></label>
          <Toggle id={key} checked={form[key]} onChange={(value) => set(key, value)} />
        </li>
      ))}
    </ul>
  )
}

export default function Settings() {
  const [params, change] = useUrl()
  const [stored, setStored] = useState(() => ({ ...defaults, ...preferences() }))
  const [form, setForm] = useState(stored)
  const [errors, setErrors] = useState({})
  const tab = tabs.find(({ value }) => value === params.get('tab')) ?? tabs[0]
  const dirty = Object.keys(form).some((key) => form[key] !== stored[key])
  const sure = useCallback(async () => {
    const yes = await askToLeave()
    if (yes) setForm(stored)
    return yes
  }, [stored])
  useUnsaved(dirty ? sure : null)
  const open = useCallback((value) => change({ tab: value === tabs[0].value ? null : value }), [change])

  const set = (key, value) => {
    setForm({ ...form, [key]: value })
    setErrors({ ...errors, [key]: undefined })
  }

  function save(event) {
    event.preventDefault()
    const found = fieldErrors(fields, form)
    setErrors(found)
    if (Object.keys(found).length) return open(tabs[0].value)
    try {
      localStorage.setItem('universitySettings', JSON.stringify(form))
    } catch {
      return notify('Could not save settings\nThis browser does not let the page store anything.')
    }
    setStored(form)
    notify('Settings are saved.')
  }

  async function reset() {
    const sure = await confirmAction('Go back to the original settings?', {
      body: 'Your university details and formats on this device will be replaced.',
      confirmLabel: 'Reset Settings',
    })
    if (!sure) return
    localStorage.removeItem('universitySettings')
    setForm(defaults)
    setStored(defaults)
    setErrors({})
    notify('Settings are back to the original.')
  }

  return (
    <Page>
      <PageHeader title="Settings" sub="Kept in this browser, on this device." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <Rise>
          <nav aria-label="Settings" className="grid gap-1 max-lg:grid-cols-2 max-sm:grid-cols-1">
            {tabs.map(({ value, label, icon: Icon, blurb }) => {
              const active = value === tab.value
              return (
                <button
                  key={value}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => open(value)}
                  className={cx('relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors', active ? 'text-leaf-700' : 'text-ink-2 hover:bg-fog')}
                >
                  {active && <motion.span layoutId="settings-tab" transition={spring} className="absolute inset-0 rounded-xl bg-card shadow-card" />}
                  <Icon size={18} className="relative shrink-0" />
                  <span className="relative">
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-[12.5px] font-normal text-ink-3">{blurb}</span>
                  </span>
                </button>
              )
            })}
          </nav>
        </Rise>
        <Card pad={false}>
          <form noValidate onSubmit={save}>
            <Swap id={tab.value} className="p-5 pb-6">
              <h2 className="display text-[21px] text-leaf-700">{tab.label}</h2>
              <p className="mt-1 mb-5 text-[13.5px] text-ink-2">{tab.text}</p>
              {tab.value === 'university' && <University form={form} errors={errors} set={set} />}
              {tab.value === 'formats' && <Formats form={form} set={set} />}
              {tab.value === 'appearance' && <Appearance />}
              {tab.value === 'notifications' && <Notifications form={form} set={set} />}
            </Swap>
            {tab.value !== 'appearance' && (
              <footer className="flex flex-wrap items-center justify-end gap-2.5 rounded-b-2xl border-t border-line bg-mist/60 px-5 py-4">
                <Button variant="ghost" icon={RotateCcw} onClick={reset} className="mr-auto">Reset</Button>
                {dirty && <span className="text-[13px] text-ink-2">Not saved yet</span>}
                <Button type="submit" variant="primary" disabled={!dirty}>Save Settings</Button>
              </footer>
            )}
          </form>
        </Card>
      </div>
    </Page>
  )
}
