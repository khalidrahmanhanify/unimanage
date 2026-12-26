import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { Crash, Scroll, Skeleton, Swap } from '../components/ui'

const Opening = () => (
  <div className="mx-auto grid grid-cols-1 max-w-[1240px] gap-6" role="status" aria-label="Loading">
    <Skeleton className="h-10 w-64" />
    <Skeleton className="h-96 !rounded-2xl" />
  </div>
)

const toPage = () => document.querySelector('main').focus()

/** The frame around every page: icon rail on the left, bar on top, the page on a soft grey sheet. */
export default function DashboardLayout({ onExit }) {
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  return (
    <div className="flex h-dvh bg-card">
      <button
        type="button"
        onClick={toPage}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-full focus:bg-brand focus:px-5 focus:py-2 focus:font-semibold focus:text-white focus:shadow-pop"
      >
        Skip to the page
      </button>
      <Sidebar open={menu} onClose={() => setMenu(false)} onExit={onExit} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        <Scroll element="main" tabIndex={-1} top={pathname} className="outline-none min-h-0 flex-1 rounded-tl-[28px] bg-mist max-md:rounded-tr-[28px]">
          <div className="px-6 py-7 max-sm:px-4 max-sm:py-5 lg:px-9">
            <Crash key={pathname}>
              <Suspense fallback={<Opening />}>
                <Swap id={pathname} y={6}><Outlet /></Swap>
              </Suspense>
            </Crash>
          </div>
        </Scroll>
      </div>
    </div>
  )
}
