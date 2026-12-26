import { Menu as Lines, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { quickActions, settingsPage } from '../lib/navigation'
import CampusCalendar from './CampusCalendar'
import Inbox from './Inbox'
import Logo from './Logo'
import SearchBox from './SearchBox'
import { Button, IconButton, Menu } from './ui'

export default function Topbar({ onMenu }) {
  return (
    <header className="no-print relative flex h-[68px] shrink-0 items-center gap-3 pr-6 pl-1 max-md:gap-1.5 max-md:px-3">
      <IconButton icon={Lines} label="All pages" size={40} className="md:hidden" onClick={onMenu} />
      <Link to="/" aria-label="UniManage, home" className="rounded-lg"><Logo /></Link>
      <div className="min-w-2 flex-1 max-sm:min-w-0" />
      <SearchBox />
      <Inbox />
      <div className="contents max-sm:hidden">
        <CampusCalendar />
        <IconButton icon={settingsPage.icon} label="Settings" size={40} to={settingsPage.path} />
      </div>
      <div className="ml-1">
        <Menu
          items={quickActions}
          trigger={<Button variant="primary" icon={Plus} aria-label="New" className="max-sm:!w-10 max-sm:!px-0"><span className="max-sm:hidden">New</span></Button>}
        />
      </div>
    </header>
  )
}
