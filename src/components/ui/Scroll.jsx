import { useEffect, useRef } from 'react'
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react'
import { cx } from '../../lib/cx'

const bars = { theme: 'os-theme-leaf', clickScroll: true, autoHideDelay: 700 }
const KINDS = {
  // Pages and dialogs: the bar shows while scrolling and then gets out of the way.
  down: ['overflow-y-auto', { overflow: { x: 'hidden', y: 'scroll' }, scrollbars: { ...bars, autoHide: 'scroll' } }],
  // Wide tables.
  across: ['overflow-x-auto', { overflow: { x: 'scroll', y: 'hidden' }, scrollbars: { ...bars, autoHide: 'leave' } }],
  // Lists in dropdowns keep the bar while the pointer is inside, as a hint that there is more.
  list: ['overflow-y-auto', { overflow: { x: 'hidden', y: 'scroll' }, scrollbars: { ...bars, autoHide: 'leave' } }],
}

/**
 * A scrolling area with the app's own thin scrollbar. Touch screens keep the one they have, and need
 * `relative` here: labels for screen readers inside a wide table would stretch the whole page otherwise.
 * It goes back to the top whenever `top` changes.
 */
export function Scroll({ kind = 'down', top, className, children, ...rest }) {
  const [native, options] = KINDS[kind]
  const area = useRef(null)
  useEffect(() => {
    const view = area.current?.osInstance()?.elements().viewport ?? area.current?.getElement()
    view?.scrollTo({ top: 0 })
  }, [top])
  return (
    <OverlayScrollbarsComponent ref={area} options={options} className={cx('relative', native, className)} {...rest}>
      {children}
    </OverlayScrollbarsComponent>
  )
}
