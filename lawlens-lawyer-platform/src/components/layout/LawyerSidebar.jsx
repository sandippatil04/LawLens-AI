import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import LawLensLogo from '../common/LawLensLogo'

const items = [
  { to: '/dashboard', label: 'Dashboard', icon: '⌂' },
  { to: '/dashboard/requests', label: 'Requests', icon: '✉' },
  { to: '/dashboard/bookings', label: 'Bookings', icon: '📅' },
  { to: '/dashboard/availability', label: 'Availability', icon: '🕐' },
  { to: '/dashboard/messages', label: 'Messages', icon: '💬' },
  { to: '/dashboard/earnings', label: 'Earnings', icon: '₹' },
  { to: '/dashboard/reviews', label: 'Reviews', icon: '★' },
  { to: '/dashboard/documents', label: 'Documents', icon: '📁' },
  { to: '/dashboard/profile', label: 'Profile', icon: '◎' },
  { to: '/dashboard/settings', label: 'Settings', icon: '⚙' },
]

export default function LawyerSidebar({ mobileOpen, onClose }) {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { showToast } = useToast()

  function handleLogout() {
    logout()
    showToast('Signed out successfully', 'info')
    navigate('/login')
  }

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-navy-950/70 z-30 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-navy-900 border-r border-navy-700 flex flex-col z-40 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center px-5 border-b border-border shrink-0">
          <LawLensLogo compact />
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-skyline-400/10 text-skyline-300 border border-skyline-400/20'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white border border-transparent'
                }`
              }
            >
              <span className="w-5 text-center opacity-80">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-navy-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-navy-800 hover:text-red-300 transition-colors"
          >
            <span className="w-5 text-center opacity-80">⏻</span>
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
