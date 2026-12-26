import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const STEP = 40

/**
 * Shows a long list in parts: more of it is added before its end comes into view.
 * Put `end` on an element that reaches up from the end of the list. Paper gets the whole list.
 */
export function useMore(size) {
  const [reached, setReached] = useState(STEP)
  const [printing, setPrinting] = useState(false)
  const end = useRef(null)
  useEffect(() => {
    if (!end.current) return undefined
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setReached(reached + STEP))
    watcher.observe(end.current)
    return () => watcher.disconnect()
  }, [reached, size])
  useEffect(() => {
    // At once, because the browser takes its picture of the page right after this event.
    const start = () => flushSync(() => setPrinting(true))
    const stop = () => setPrinting(false)
    window.addEventListener('beforeprint', start)
    window.addEventListener('afterprint', stop)
    return () => {
      window.removeEventListener('beforeprint', start)
      window.removeEventListener('afterprint', stop)
    }
  }, [])
  const limit = printing ? size : reached
  return { limit, end, more: size > limit, restart: useCallback(() => setReached(STEP), []) }
}
