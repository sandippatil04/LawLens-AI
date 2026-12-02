import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import Avatar from '../common/Avatar'
import ThemeToggle from '../common/ThemeToggle'

export default function LawyerTopbar({ title, onMenuClick }) {
  const { lawyer, online, toggleOnline } = useAuth()
  const { showToast } = useToast()
  const unread = 0

  function handleToggle() {
    toggleOnline()
    showToast(online ? 'You are now offline' : 'You are now online and visible to clients', online ? 'info' : 'success')
  }

  return (
    <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur border-b border-border flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-surface-2"
          aria-label="Open menu"
        >
          ☰
        </button>
        <h1 className="font-display font-semibold text-text text-lg">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <ThemeToggle />
        <button
          onClick={handleToggle}
          className={`hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
            online
              ? 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300'
              : 'bg-navy-800 border-navy-600 text-slate-400'
          }`}
        >
          <span
            className={`w-6 h-3.5 rounded-full relative transition-colors ${
              online ? 'bg-emerald-400' : 'bg-navy-600'
            }`}
          >
            <span
              className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all ${
                online ? 'left-3' : 'left-0.5'
              }`}
            />
          </span>
          {online ? 'Online' : 'Offline'}
        </button>
        <Link
          to="/dashboard/notifications"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-surface-2"
          aria-label="Notifications"
        >
          🔔
          {unread > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-skyline-400" />
          )}
        </Link>
        <Link to="/dashboard/profile" className="flex items-center gap-2">
          <Avatar name={lawyer?.name || 'Lawyer'} size="sm" />
        </Link>
      </div>
    </header>
  )
}
