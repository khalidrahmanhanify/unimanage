import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

let guard = null
// The number the router gave the page with unsaved work, to tell Back from Forward.
let here = 0

/** Whether the person may go on. Asks them first if there is unsaved work, and lets go of it on a yes. */
export async function mayLeave() {
  if (guard && !(await guard())) return false
  guard = null
  return true
}

/** What was unsaved is saved now, so moving on needs no question. */
export const nothingUnsaved = () => { guard = null }

// Back and Forward. The browser has already moved when it tells, so return first and ask then. The
// router must not hear of it before the answer is yes, and it does not: listeners on window run in
// the order they were added, and this file is read before the router starts.
window.addEventListener('popstate', async (event) => {
  if (!guard) return
  event.stopImmediatePropagation()
  const steps = (event.state?.idx ?? 0) - here
  if (!steps) return
  window.history.go(-steps)
  if (await mayLeave()) window.history.go(steps)
})

/**
 * While `ask` is a function, leaving the page asks it first: by a link in the app, the search, the
 * browser's Back button, or closing the tab. `ask` resolves to true when the person wants to leave.
 */
export function useUnsaved(ask) {
  const navigate = useNavigate()
  useEffect(() => {
    if (!ask) return undefined
    const closing = (event) => event.preventDefault()
    const following = async (event) => {
      const link = event.target.closest?.('a[href]')
      const elsewhere = event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
      if (!link || link.target || elsewhere || link.origin !== window.location.origin) return
      event.preventDefault()
      if (await mayLeave()) navigate(link.pathname + link.search)
    }
    guard = ask
    here = window.history.state?.idx ?? 0
    window.addEventListener('beforeunload', closing)
    document.addEventListener('click', following, true)
    return () => {
      guard = null
      window.removeEventListener('beforeunload', closing)
      document.removeEventListener('click', following, true)
    }
  }, [ask, navigate])
}
