import { NavLink, useLocation } from 'react-router-dom'
import {
  MessageSquare,
  FileSearch,
  FilePlus,
  GitCompare,
  Scale,
  MapPin,
  User,
  Settings,
  History,
  HeartHandshake,
  Info,
  X,
} from 'lucide-react'

const navItems = [
  { to: '/', label: 'Home / Chat', icon: MessageSquare },
  { to: '/document-analysis', label: 'Document Analysis', icon: FileSearch },
  { to: '/generate-document', label: 'Generate Document', icon: FilePlus },
  { to: '/contract-comparison', label: 'Contract Comparison', icon: GitCompare },
  //{ to: '/lawyer-finder', label: 'Lawyer Finder', icon: Scale },
  { to: '/finder', label: 'Police Station', icon: MapPin },
  { to: '/lawyer-finder', label: 'Find a Lawyer', icon: Scale },
  { to: '/support', label: 'Feedback & Complaints', icon: HeartHandshake },
  { to: '/history', label: 'History', icon: History },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About, Terms & Safety', icon: Info },
]

export default function Sidebar({ open, onClose }) {
  const location = useLocation()

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-40 flex h-full w-72 flex-col border-r border-border bg-surface transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent shadow-soft">
              <Scale className="h-5 w-5 text-accent-fg" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold leading-tight tracking-tight text-text">
                LawLens <span className="text-accent">AI</span>
              </h1>
              <p className="text-xs text-muted">Clarity in every clause</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={isActive ? 'nav-item-active' : 'nav-item'}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" style={{ width: '1.125rem', height: '1.125rem' }} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* <div className="border-t border-border-soft p-4">
          <div className="rounded-2xl bg-accent-soft p-4">
            <p className="font-serif text-sm font-semibold text-accent">Need a lawyer?</p>
            <p className="mt-1 text-xs text-muted">
              Search nearby legal services and map-directory results.
            </p>
            <NavLink
              to="/lawyer-finder"
              onClick={onClose}
              className="mt-3 inline-flex text-xs font-semibold text-accent hover:underline"
            >
              Find a lawyer →
            </NavLink>
          </div>
        </div> */}
      </aside>
    </>
  )
}
