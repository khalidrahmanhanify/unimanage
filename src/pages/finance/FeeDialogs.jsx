import { useMemo } from 'react'
import RecordDialogs from '../../components/RecordDialogs'
import { invoices, payments } from './sections'

/**
 * Invoices and payments on a page that is not a table of them. `at` is { invoice } or { payment }, each as
 * RecordDialogs takes it. A payment that was started from an invoice leads back to it.
 */
export default function FeeDialogs({ data, at, onMove }) {
  const config = useMemo(() => ({
    ...invoices,
    action: (row, all) => {
      const action = invoices.action(row, all)
      const { invoice_id } = row
      return action && { text: action.text, onSelect: () => onMove({ payment: { preset: { invoice_id } }, from: invoice_id }) }
    },
  }), [onMove])
  return (
    <>
      <RecordDialogs config={config} data={data} at={at?.invoice} onMove={(next) => onMove(next && { invoice: next })} />
      <RecordDialogs
        config={payments}
        data={data}
        at={at?.payment}
        onMove={(next) => onMove(next ? { payment: next } : at?.from ? { invoice: { id: at.from } } : null)}
      />
    </>
  )
}
