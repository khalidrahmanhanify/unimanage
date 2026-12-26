/**
 * Asks before something happens, and resolves to true or false.
 *   const ok = await confirmAction('Delete this record?', { body: 'This cannot be undone.' })
 * <ConfirmHost /> in App draws the question.
 */
let handler = null
export const registerConfirmHandler = (fn) => {
  handler = fn
  return () => { if (handler === fn) handler = null }
}

export function confirmAction(title, options = {}) {
  if (!handler) return Promise.resolve(window.confirm(title))
  return handler({ title, confirmLabel: 'Delete', cancelLabel: 'Cancel', ...options })
}
