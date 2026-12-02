import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Bell, LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { getNotifications } from '../../services/notificationService.js'
import ThemeToggle from '../common/ThemeToggle.jsx'

export default function Navbar({ onMenuClick, title }) {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const menuRef = useRef(null)

  useEffect(() => {
    getNotifications().then((list) => setUnread(list.filter((n) => !n.read).length))
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-16 shrink-0 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden text-slate-500 hover:text-navy-800 p-1.5 -ml-1.5 rounded-lg hover:bg-slate-100"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-navy-900 truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <ThemeToggle />
        <button
          onClick={() => navigate('/notifications')}
          className="relative text-slate-500 hover:text-navy-800 p-2 rounded-lg hover:bg-slate-100 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg pl-1.5 pr-2 py-1.5 hover:bg-slate-100 transition-colors"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy-gradient text-white text-xs font-semibold">
              {admin?.avatarInitials || 'AU'}
            </span>
            <span className="hidden sm:block text-sm font-medium text-navy-800">{admin?.name || 'Admin'}</span>
            <ChevronDown className="hidden sm:block h-4 w-4 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-slate-200 shadow-card py-1.5 animate-[fadein_0.12s_ease-out]">
              <div className="px-3.5 py-2 border-b border-slate-100">
                <p className="text-sm font-medium text-navy-900 truncate">{admin?.name}</p>
                <p className="text-xs text-slate-400 truncate">{admin?.email}</p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false)
                  navigate('/settings')
                }}
                className="w-full text-left px-3.5 py-2 text-sm text-navy-700 hover:bg-slate-50"
              >
                Account settings
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-sm text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
