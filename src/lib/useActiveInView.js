import { useEffect, useRef } from 'react'

/** Keeps the chosen button of a row that scrolls sideways in the middle of it. */
export function useActiveInView(value) {
  const row = useRef(null)
  const opened = useRef(false)
  useEffect(() => {
    const box = row.current
    const chosen = box?.querySelector('[aria-selected="true"], [aria-pressed="true"]')
    if (!chosen) return
    const [outer, inner] = [box.getBoundingClientRect(), chosen.getBoundingClientRect()]
    box.scrollTo({
      left: box.scrollLeft + inner.left - outer.left - (outer.width - inner.width) / 2,
      behavior: opened.current ? 'smooth' : 'auto',
    })
    opened.current = true
  }, [value])
  return row
}
