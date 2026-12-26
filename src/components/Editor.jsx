import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { flushSync } from 'react-dom'
import { cx } from '../lib/cx'
import { confirmAction } from '../lib/confirm'
import { localDate } from '../lib/localDate'
import { addWords, buildForm, buildPayload, capital, fieldErrors, options, titleOf } from '../lib/records'
import { mayLeave, nothingUnsaved, useUnsaved } from '../lib/unsaved'
import { saveItem } from '../services/ords'
import { Button, DateField, Field, Modal, Pick } from './ui'

function Control({ field, data, form, error, hint, busy, onChange }) {
  const id = 'edit-' + field.key
  const note = error ? id + '-error' : hint ? id + '-hint' : undefined
  const value = form[field.key]
  const chooser = { id, label: field.label, value, disabled: busy, invalid: Boolean(error), describedBy: note, onChange }
  if (field.type === 'select') {
    const choices = options(field, data, form)
    return (
      <Pick
        {...chooser}
        choices={choices}
        placeholder={choices.length ? undefined : (field.empty ?? 'Nothing to choose from yet')}
        disabled={busy || !choices.length}
      />
    )
  }
  if (field.type === 'date') return <DateField {...chooser} optional={field.optional} openAt={field.openAt} max={field.past ? localDate() : undefined} />
  const shared = {
    id,
    value,
    disabled: busy,
    maxLength: field.length,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note,
    onChange: (event) => onChange(event.target.value),
  }
  if (field.type === 'textarea') return <textarea className="field" rows="3" {...shared} />
  const number = field.type === 'number'
  return (
    <input
      className={cx('field', number && 'num')}
      type={number ? 'text' : field.type}
      inputMode={number ? 'decimal' : undefined}
      autoComplete="off"
      spellCheck={false}
      {...shared}
    />
  )
}

// The form with one value changed. Choosing an exam or invoice also changes fields that depend on it.
const withValue = (form, field, value, data) => ({ ...form, [field.key]: value, ...field.then?.(value, data) })

const sure = () => confirmAction('Leave without saving?', {
  body: 'What you typed in this form will be lost.',
  confirmLabel: 'Leave',
  cancelLabel: 'Keep Editing',
})

/** The form that adds a record, or changes `row`. `preset` fills in what the page already knows. */
export default function Editor({ config, data, row, preset = {}, onClose, onSaved }) {
  const { fields, singular } = config
  const [form, setForm] = useState(() => (row
    ? buildForm(fields, row)
    : fields
      .filter((field) => preset[field.key])
      .reduce((next, field) => withValue(next, field, preset[field.key], data), buildForm(fields, null, data))))
  const [saved, setSaved] = useState(form)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState('')
  const dirty = fields.some((field) => String(form[field.key]) !== String(saved[field.key]))
  // Start at the first thing that is still missing, not at what the page filled in.
  const [first] = useState(() => (!row && (
    fields.find((field) => !field.optional && form[field.key] === '') ?? fields.find((field) => !preset[field.key]))) || fields[0])

  const change = (field, value) => {
    setProblem('')
    setErrors((current) => ({ ...current, [field.key]: undefined }))
    setForm((current) => withValue(current, field, value, data))
  }

  const goTo = (test) => document.getElementById('edit-' + fields.find(test)?.key)?.focus()
  const point = (found) => {
    setErrors(found)
    goTo((field) => found[field.key])
  }

  async function save(how) {
    if (busy) return
    const found = fieldErrors(fields, form)
    if (Object.keys(found).length) return point(found)
    const payload = buildPayload(fields, form)
    const issues = config.validate?.(payload, data, row)
    if (issues) return point(issues)
    setBusy(how)
    setProblem('')
    try {
      const result = await saveItem(config.endpoint, row?.[config.id], payload, 'Saving the ' + singular)
      nothingUnsaved()
      onSaved({ ...row, ...payload, ...result }, how === 'another')
      if (how === 'done') return
      const kept = config.keep ?? []
      const next = { ...buildForm(fields, null, data), ...Object.fromEntries(kept.map((key) => [key, form[key]])) }
      // At once, because a field that is still disabled cannot take the focus.
      flushSync(() => {
        setForm(next)
        setSaved(next)
        setBusy('')
      })
      goTo((field) => !kept.includes(field.key))
    } catch (error) {
      flushSync(() => setBusy(''))
      if (fields.some((field) => field.key === error.field)) point({ [error.field]: error.reason })
      else setProblem(error.message)
    }
  }

  useUnsaved(dirty ? sure : null)
  async function close() {
    if (!busy && (await mayLeave())) onClose()
  }

  return (
    <Modal
      onClose={close}
      width={720}
      icon={row ? Pencil : config.addIcon ?? config.icon}
      title={row ? 'Edit ' + titleOf(config, row, data) : addWords(config)[0]}
      sub={row ? capital(singular) + ' #' + row[config.id] : 'The ' + singular + ' number is given by the database.'}
      focus={'edit-' + first.key}
      footer={
        <>
          {problem && <p role="alert" className="basis-full text-[13px] font-medium text-rose-deep">{problem}</p>}
          <Button variant="ghost" disabled={Boolean(busy)} onClick={close}>Cancel</Button>
          {!row && (
            <Button disabled={Boolean(busy)} loading={busy === 'another'} onClick={() => save('another')}>
              Save and Add Another
            </Button>
          )}
          <Button type="submit" form="editor" variant="primary" disabled={Boolean(busy)} loading={busy === 'done'}>
            {row ? 'Save Changes' : addWords(config)[0]}
          </Button>
        </>
      }
    >
      <form
        id="editor"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          save('done')
        }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {fields.map((field, index) => {
          const hint = typeof field.hint === 'function' ? field.hint(form, data) : field.hint
          const error = errors[field.key]
          return [
            field.group && (
              <h3 key={field.group} className={cx('display col-span-full text-base text-leaf-700', index > 0 && 'mt-2')}>{field.group}</h3>
            ),
            <Field
              key={field.key}
              id={'edit-' + field.key}
              label={field.label}
              optional={field.optional}
              error={error}
              hint={hint}
              className={field.wide || field.type === 'textarea' ? 'col-span-full' : 'min-w-0'}
            >
              <Control
                field={field}
                data={data}
                form={form}
                error={error}
                hint={hint}
                busy={Boolean(busy)}
                onChange={(value) => change(field, value)}
              />
            </Field>,
          ]
        })}
      </form>
    </Modal>
  )
}
