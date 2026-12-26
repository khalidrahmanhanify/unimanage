import { useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

/**
 * The parameters in the address, and ways to change some of them. An empty value removes one.
 * `change` stays on the same step of the history. A dialog is a step of its own: `open` adds it, so
 * Back closes the dialog, `close` goes back, and `finish` closes it with something new to show.
 */
export function useUrl() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const left = useRef(null)
  const { state } = location
  const having = (values) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      if (value == null || value === '') next.delete(key)
      else next.set(key, value)
    }
    return next
  }
  const change = (values, options = { replace: true, state }) => setParams(having(values), options)
  const open = (values) => change(values, { state: { from: params.toString() } })
  // The browser takes a moment to go back. Until then, another wish to close is the same one.
  const back = () => {
    if (left.current === location) return
    left.current = location
    navigate(-1)
  }
  // A dialog that was opened by a link has no page of its own underneath, so its parameters go instead.
  const close = (values) => (state?.from == null ? change(values, { replace: true }) : back())
  const finish = (values) => (state?.from === having(values).toString() ? back() : change(values, { replace: true }))
  return [params, change, { open, close, finish }]
}
