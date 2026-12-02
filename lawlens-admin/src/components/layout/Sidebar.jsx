import { NavLink } from 'react-router-dom'
import LawLensLogo from '../common/LawLensLogo.jsx'
import {
  LayoutDashboard,
  Users,
  MessageSquareWarning,
  Star,
  Scale,
  FileSearch,
  FileBarChart,
  Bell,
  Settings,
  ScrollText,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { to: '/feedback', label: 'Feedback', icon: Star },
  { to: '/lawyers', label: 'Lawyers', icon: Scale },
  { to: '/legal-activity', label: 'Legal Activity', icon: FileSearch },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed z-40 lg:static inset-y-0 left-0 w-64 shrink-0 bg-surface text-text flex flex-col transition-transform duration-200 ease-out
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-border shrink-0">
          <LawLensLogo compact />
          <button onClick={onClose} className="lg:hidden text-muted hover:text-text" aria-label="Close sidebar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-accent shadow-inner'
                    : 'text-muted hover:text-text hover:bg-surface-2'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-border shrink-0">
          <div className="rounded-xl bg-surface-2 px-3 py-2.5">
            <p className="text-[11px] text-muted leading-snug">
              Frontend prototype — connect your FastAPI + MySQL backend via the{' '}
              <span className="text-accent-400 font-medium">services/</span> layer.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
