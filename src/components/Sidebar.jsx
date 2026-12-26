import { Fragment } from 'react'
import { LogOut, Moon, Settings, Sun, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Dialog } from 'radix-ui'
import { Link, useLocation } from 'react-router-dom'
import { cx } from '../lib/cx'
import { spring } from '../lib/motion'
import { isOn, navSections, settingsPage } from '../lib/navigation'
import { universityName } from '../lib/records'
import { useTheme } from '../lib/theme'
import Avatar from './Avatar'
import Logo from './Logo'
import { Menu, Pill, Scroll, Tip } from './ui'

function RailLink({ name, path, icon: Icon, active }) {
  return (
    <Tip text={name} side="right">
      <Link
        to={path}
        aria-label={name}
        aria-current={active ? 'page' : undefined}
        className={cx(
          'group relative grid size-11 shrink-0 place-items-center rounded-[14px] transition-colors',
          active ? 'text-leaf-700' : 'text-ink-2 hover:bg-mist hover:text-ink',
        )}
      >
        {active && <motion.span layoutId="rail-active" transition={spring} className="absolute inset-0 rounded-[14px] bg-fog" />}
        <Icon size={22} strokeWidth={active ? 2.4 : 2} className="relative transition-transform group-active:scale-[0.86]" />
      </Link>
    </Tip>
  )
}

function Account({ onExit }) {
  const { dark, toggle } = useTheme()
  return (
    <Menu
      align="start"
      trigger={
        <button type="button" aria-label="Your account" className="rounded-[14px] transition-transform hover:scale-105">
          <Avatar office size={44} className="block" />
        </button>
      }
      header={
        <div className="mb-1.5 max-w-64 border-b border-line px-2.5 pt-1.5 pb-3">
          <p className="font-semibold">Administrator</p>
          <p className="text-[13px] text-ink-2">{universityName()}</p>
          <Pill tone="green" className="mt-2">Full access</Pill>
        </div>
      }
      items={[
        { text: 'Settings', icon: Settings, to: settingsPage.path },
        { text: dark ? 'Light theme' : 'Dark theme', icon: dark ? Sun : Moon, onSelect: toggle },
        null,
        { text: 'Sign out', icon: LogOut, onSelect: onExit },
      ]}
    />
  )
}

/** The names of all pages, sliding in from the left on small screens. */
function Drawer({ open, onClose, onExit }) {
  const { pathname } = useLocation()
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#1d2a17]/45 backdrop-blur-[3px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-y-0 left-0 z-50 flex w-[290px] max-w-[86vw] flex-col rounded-r-[28px] bg-card shadow-pop outline-none"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%', transition: { duration: 0.18 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              >
                <Dialog.Title className="sr-only">All pages</Dialog.Title>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                  <Logo />
                  <Dialog.Close aria-label="Close the menu" className="-mr-2 grid size-9 place-items-center rounded-full text-ink-2 hover:bg-fog">
                    <X size={18} />
                  </Dialog.Close>
                </div>
                <Scroll className="min-h-0 flex-1">
                  <nav aria-label="All pages" className="px-3 pb-3">
                    {[...navSections, { title: 'This app', items: [settingsPage] }].map((section) => (
                      <Fragment key={section.title}>
                        <p className="px-3 pt-3 pb-1 text-[12px] font-semibold text-ink-3">{section.title}</p>
                        {section.items.map(({ name, path, icon: Icon }) => {
                          const active = isOn(path, pathname)
                          return (
                            <Link
                              key={path}
                              to={path}
                              onClick={onClose}
                              aria-current={active ? 'page' : undefined}
                              className={cx('flex h-11 items-center gap-3 rounded-[14px] px-3 font-semibold', active ? 'bg-fog text-leaf-700' : 'text-ink-2 hover:bg-mist')}
                            >
                              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                              {name}
                            </Link>
                          )
                        })}
                      </Fragment>
                    ))}
                  </nav>
                </Scroll>
                <div className="flex items-center gap-3 border-t border-line px-5 py-4">
                  <Account onExit={onExit} />
                  <div className="min-w-0">
                    <p className="font-semibold">Administrator</p>
                    <p className="truncate text-[12.5px] text-ink-2">{universityName()}</p>
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

/** The icon rail on the left. Small screens get the drawer instead. */
export default function Sidebar({ open, onClose, onExit }) {
  const { pathname } = useLocation()
  return (
    <>
      <nav aria-label="Main" className="no-print flex w-[76px] shrink-0 flex-col items-center gap-3 pt-3.5 pb-4 max-md:hidden">
        <motion.div layoutScroll className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 overflow-y-auto py-0.5 [scrollbar-width:none]">
          {navSections.map((section, index) => (
            <Fragment key={section.title}>
              {index > 0 && <span className="my-1 h-px w-7 shrink-0 bg-line" />}
              {section.items.map((item) => <RailLink key={item.path} {...item} active={isOn(item.path, pathname)} />)}
            </Fragment>
          ))}
        </motion.div>
        <Account onExit={onExit} />
      </nav>
      <Drawer open={open} onClose={onClose} onExit={onExit} />
    </>
  )
}
