import { useState } from 'react'
import { Moon, Sun, Globe, LogOut, ShieldCheck, Settings2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { languages } from '../config'
import { useNavigate } from 'react-router-dom'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const nav = useNavigate()
  const [language, setLanguage] = useState(localStorage.getItem('lawlens_language') || 'en')
  const saveLanguage = value => { setLanguage(value); localStorage.setItem('lawlens_language', value); window.dispatchEvent(new CustomEvent('lawlens-language-changed', { detail: value })) }
  return <div className="mx-auto max-w-4xl px-4 py-6 lg:px-6 lg:py-8">
    <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">My LawLens</p><h1 className="section-title mt-1">Settings</h1><p className="mt-1 text-sm text-muted">Manage preferences and account controls separately from your profile.</p></div>
    <div className="space-y-5">
      <div className="card overflow-hidden"><div className="border-b border-border-soft p-5"><div className="flex items-center gap-3"><Settings2 className="h-5 w-5 text-accent"/><div><h2 className="font-serif text-lg font-semibold">Preferences</h2><p className="text-xs text-muted">Control how LawLens looks and responds.</p></div></div></div>
        <div className="flex items-center justify-between gap-4 p-5"><div className="flex items-center gap-3">{theme === 'light' ? <Sun className="h-5 w-5 text-accent"/> : <Moon className="h-5 w-5 text-accent"/>}<div><p className="font-semibold">Appearance</p><p className="text-xs text-muted">Currently using {theme === 'light' ? 'Light' : 'Dark'} mode.</p></div></div><button onClick={toggleTheme} className="btn-outline">Switch theme</button></div>
        <div className="flex items-center justify-between gap-4 border-t border-border-soft p-5"><div className="flex items-center gap-3"><Globe className="h-5 w-5 text-accent"/><div><p className="font-semibold">Default language</p><p className="text-xs text-muted">Used by multilingual legal assistance.</p></div></div><select value={language} onChange={e => saveLanguage(e.target.value)} className="select w-auto">{languages.map(x => <option key={x.code} value={x.code}>{x.label}</option>)}</select></div>
      </div>
      <div className="card p-5"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 text-accent"/><div><h2 className="font-serif text-lg font-semibold">Account & privacy</h2><p className="mt-1 text-sm leading-6 text-muted">Your account is authenticated through LawLens. Your AI history, documents and lawyer consultation records remain associated with your account.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-surface-2 p-3"><p className="text-xs text-muted">Name</p><p className="mt-1 text-sm font-semibold">{user?.name || '—'}</p></div><div className="rounded-xl bg-surface-2 p-3"><p className="text-xs text-muted">Email</p><p className="mt-1 break-all text-sm font-semibold">{user?.email || '—'}</p></div></div></div></div></div>
      <button onClick={() => { logout(); nav('/login') }} className="flex w-full items-center gap-3 rounded-2xl border border-danger/20 bg-danger-soft p-4 text-left text-danger hover:opacity-90"><LogOut className="h-5 w-5"/><div><p className="font-semibold">Logout</p><p className="text-xs">Sign out of your LawLens account.</p></div></button>
      <button onClick={() => nav('/profile')} className="text-sm font-semibold text-accent hover:underline">← Back to profile</button>
    </div>
  </div>
}
