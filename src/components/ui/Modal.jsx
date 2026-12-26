import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { Dialog } from 'radix-ui'
import { registerConfirmHandler } from '../../lib/confirm'
import { Button } from './Button'
import { IconTile } from './Bits'
import { Scroll } from './Scroll'

/**
 * A dialog in the middle of the screen. `mark` takes the place of the icon, such as a portrait.
 * `focus` is the id of the field to start in. Inside an <AnimatePresence> it also closes smoothly
 * when it is taken out of the page.
 */
export function Modal({ open = true, onClose, title, sub, icon, mark, children, footer, width = 560, focus, ...rest }) {
  const from = useRef(null)
  // False while it closes. Without this it could be there twice then, or ask to be closed again.
  const present = useIsPresent()
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && present && onClose()}>
      <AnimatePresence propagate>
        {open && present && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="no-print fixed inset-0 z-50 bg-[#1d2a17]/45 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid grid-cols-1 place-items-center p-3 sm:p-6">
              <Dialog.Content
                asChild
                forceMount
                aria-describedby={undefined}
                data-modal=""
                onOpenAutoFocus={(event) => {
                  from.current = document.activeElement
                  if (!focus || matchMedia('(pointer: coarse)').matches) return
                  event.preventDefault()
                  document.getElementById(focus)?.focus()
                }}
                // Back to where the person was, unless another dialog took over.
                onCloseAutoFocus={(event) => {
                  event.preventDefault()
                  const others = [...document.querySelectorAll('[data-modal]')]
                  if (!others.length || others.some((other) => other.contains(from.current))) from.current?.focus({ preventScroll: true })
                }}
                // A click on a message in the corner is not a click outside.
                onInteractOutside={(event) => event.target.closest?.('[data-sonner-toaster]') && event.preventDefault()}
                {...rest}
              >
                <motion.div
                  className="pointer-events-auto flex max-h-[calc(100dvh-24px)] w-full flex-col rounded-3xl bg-card shadow-pop outline-none sm:max-h-[calc(100dvh-48px)]"
                  style={{ maxWidth: width }}
                  initial={{ opacity: 0, y: 28, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 14, scale: 0.97, transition: { duration: 0.14 } }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                >
                  <header className="no-print flex items-start gap-3.5 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
                    {mark ?? (icon && <IconTile icon={icon} tone="green" size={44} />)}
                    <div className="min-w-0 flex-1">
                      <Dialog.Title className="display text-[22px] text-leaf-700">{title}</Dialog.Title>
                      {sub && <div className="mt-0.5 text-ink-2">{sub}</div>}
                    </div>
                    <Dialog.Close
                      aria-label="Close"
                      className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-fog"
                    >
                      <X size={18} />
                    </Dialog.Close>
                  </header>
                  <Scroll className="min-h-0 flex-1">
                    <div className="px-5 pb-6 sm:px-7">{children}</div>
                  </Scroll>
                  {footer && (
                    <footer className="no-print flex flex-wrap items-center justify-end gap-2.5 rounded-b-3xl border-t border-line bg-mist/60 px-5 py-4 sm:px-7">
                      {footer}
                    </footer>
                  )}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

/** Draws the question asked by confirmAction(). It sits once in App. */
export function ConfirmHost() {
  const [request, setRequest] = useState(null)
  const [open, setOpen] = useState(false)

  useEffect(
    () => registerConfirmHandler((options) => new Promise((resolve) => {
      setRequest({ ...options, resolve })
      setOpen(true)
    })),
    [],
  )

  const answer = (value) => {
    request?.resolve(value)
    setOpen(false)
  }

  return (
    <Modal
      open={open}
      onClose={() => answer(false)}
      role="alertdialog"
      title={request?.title}
      width={440}
      focus="confirm-no"
      footer={
        <>
          <Button id="confirm-no" variant="ghost" onClick={() => answer(false)}>{request?.cancelLabel}</Button>
          <Button variant={request?.tone === 'primary' ? 'primary' : 'danger'} onClick={() => answer(true)}>{request?.confirmLabel}</Button>
        </>
      }
    >
      <p className="text-ink-2">{request?.body}</p>
    </Modal>
  )
}
