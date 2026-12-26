import { DropdownMenu, Tooltip } from 'radix-ui'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/cx'

// Focus that comes from nowhere was given back by a dialog that closed. Nobody asked for the label then.
const quiet = (event) => !event.relatedTarget && event.preventDefault()

/** A short label shown on hover and keyboard focus. */
export function Tip({ text, side = 'top', children }) {
  if (!text) return children
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild onFocus={quiet}>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={8}
          collisionPadding={8}
          className="z-[70] max-w-72 animate-pop-in rounded-lg bg-note px-2.5 py-1.5 text-[12.5px] font-medium text-white shadow-lift"
        >
          {text}
          <Tooltip.Arrow className="fill-note" width={10} height={5} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** A button that opens a menu. Items: { icon, text, note, to | onSelect, danger } or null for a line. */
export function Menu({ trigger, items, align = 'end', header }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={8} collisionPadding={12} className="popover min-w-52 p-1.5">
          {header}
          {items.filter((item) => item !== false).map((item, index) => {
            if (!item) return <DropdownMenu.Separator key={'line' + index} className="my-1.5 h-px bg-line" />
            const { icon: Icon, text, note, to, onSelect, danger, disabled } = item
            const body = (
              <>
                {Icon && <Icon size={16} strokeWidth={2} className="shrink-0" />}
                <span>{text}{note && <span className="block text-[12px] text-ink-3">{note}</span>}</span>
              </>
            )
            const shared = { disabled, className: cx('menu-item', danger && 'is-danger') }
            return to
              ? <DropdownMenu.Item key={text} {...shared} asChild><Link to={to}>{body}</Link></DropdownMenu.Item>
              : <DropdownMenu.Item key={text} {...shared} onSelect={onSelect}>{body}</DropdownMenu.Item>
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
