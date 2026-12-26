import { useState } from 'react'
import { CircleCheck, CircleX, Inbox as Tray, TriangleAlert } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Popover } from 'radix-ui'
import { attentionIcons, useAttention } from '../lib/attention'
import { clearNotifications, markNotificationsRead, useNotifications } from '../lib/notify'
import { Button, Empty, IconTile, Scroll, Tip } from './ui'

const news = { success: [CircleCheck, 'green'], error: [CircleX, 'rose'], warning: [TriangleAlert, 'amber'] }

function timeAgo(date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + ' min ago'
  return Math.floor(minutes / 60) + ' h ago'
}

export default function Inbox() {
  const [open, setOpen] = useState(false)
  const waiting = useAttention()
  const { items, unread } = useNotifications()
  const total = waiting.length + unread
  const show = (next) => {
    setOpen(next)
    if (!next) markNotificationsRead()
  }
  return (
    <Popover.Root open={open} onOpenChange={show}>
      <Tip text="Inbox">
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={'Inbox, ' + total + ' waiting'}
            className="relative grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-fog hover:text-ink aria-expanded:bg-fog aria-expanded:text-ink"
          >
            <Tray size={20} />
            <AnimatePresence>
              {total > 0 && (
                <motion.span
                  key={total}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                  className="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[11px] font-bold text-white ring-2 ring-card"
                >
                  {total}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </Popover.Trigger>
      </Tip>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={10} collisionPadding={12} aria-label="Inbox" className="popover w-[400px] max-w-[calc(100vw-24px)] p-2">
          <p className="display px-3 pt-2 pb-2 text-lg text-leaf-700">Inbox</p>
          <Scroll kind="list" className="max-h-[min(460px,calc(100dvh-150px))]">
            {!waiting.length && !items.length && (
              <Empty icon={Tray} title="All caught up">Late invoices, missing marks and low attendance show up here.</Empty>
            )}
            {waiting.map((item) => (
              <div key={item.title} className="flex gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-mist">
                <IconTile icon={attentionIcons[item.kind]} tone={item.tone} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] text-ink-2">{item.text}</p>
                  <Button size="sm" className="mt-2" to={item.to} onClick={() => show(false)}>{item.action}</Button>
                </div>
              </div>
            ))}
            {items.length > 0 && (
              <>
                <div className="flex items-center justify-between px-3 pt-3 pb-1 text-[12.5px]">
                  <p className="font-semibold text-ink-3">What you did</p>
                  <button type="button" onClick={clearNotifications} className="link rounded font-semibold">Clear</button>
                </div>
                {items.map((item, index) => {
                  const [Icon, tone] = news[item.type]
                  return (
                    <div key={item.id} className="flex gap-3 rounded-xl px-3 py-2.5">
                      <IconTile icon={Icon} tone={tone} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug">{item.title}</p>
                        {item.description && <p className="text-[12.5px] text-ink-2">{item.description}</p>}
                        <p className="mt-0.5 text-[12px] text-ink-3">{timeAgo(item.at)}</p>
                      </div>
                      {index < unread && <span role="img" aria-label="New" className="mt-1.5 size-2 shrink-0 rounded-full bg-rose" />}
                    </div>
                  )
                })}
              </>
            )}
          </Scroll>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
