import { toast } from 'sonner'
import { useSyncExternalStore } from 'react'

/**
 * Drop-in replacement for window.alert(): shows a toast and records the
 * message in the topbar notification centre.
 */
const ERROR_HINT = /^(error|unable|could not|couldn't|cannot|failed|invalid)|\b(error|failed|unable)\b/i
const WARN_HINT = /^(please|must|obtained|invoice amount|due date)|must be|cannot be|earlier than/i

let items = []
let unread = 0
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

function classify(message) {
  if (ERROR_HINT.test(message)) return 'error'
  if (WARN_HINT.test(message)) return 'warning'
  return 'success'
}

export function notify(input) {
  const text = String(input ?? '')
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const [title, ...rest] = lines.length ? lines : ['Done']
  const type = classify(title)
  const description = rest.join(' ') || undefined

  toast[type](title, { description })

  items = [{ id: Date.now() + Math.random(), type, title, description, at: new Date() }, ...items].slice(0, 20)
  unread += 1
  emit()
}

export function markNotificationsRead() { if (unread) { unread = 0; emit() } }
export function clearNotifications() { items = []; unread = 0; emit() }

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
let snapshot = { items, unread }
const getSnapshot = () => {
  if (snapshot.items !== items || snapshot.unread !== unread) snapshot = { items, unread }
  return snapshot
}
export const useNotifications = () => useSyncExternalStore(subscribe, getSnapshot)
