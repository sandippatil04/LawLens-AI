import { useEffect, useState } from 'react'
import { Mail, MessageSquare, UserRound, BriefcaseBusiness, ChevronRight, ShieldCheck, CalendarDays } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getHistory } from '../lib/api'
import { useNavigate } from 'react-router-dom'

export default function ProfilePage() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [historyCount, setHistoryCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    getHistory()
      .then(data => { if (mounted) setHistoryCount(data.items?.length || 0) })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  const initials = (user?.name || user?.email || 'U')
    .split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-6 lg:py-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">My LawLens</p>
        <h1 className="section-title mt-1">Profile</h1>
        <p className="mt-1 text-sm text-muted">Your LawLens account overview and personal information.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-xl font-bold text-accent-fg">{initials}</div>
              <div className="min-w-0">
                <h2 className="truncate font-serif text-lg font-semibold">{user?.name || 'LawLens User'}</h2>
                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted"><Mail className="h-3.5 w-3.5" />{user?.email}</p>
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-surface-2 p-3 text-xs text-muted">
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-accent" /><span>Your account is protected by LawLens authentication.</span></div>
            </div>
          </div>

          <button onClick={() => nav('/consultations')} className="card flex w-full items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft"><BriefcaseBusiness className="h-5 w-5 text-accent" /></div>
            <div className="min-w-0 flex-1"><p className="font-semibold">Lawyer & consultations</p><p className="mt-0.5 text-xs text-muted">Bookings, lawyers, fees, payments and consultation history.</p></div>
            <ChevronRight className="h-5 w-5 text-muted" />
          </button>

        </aside>

        <section className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card p-4"><MessageSquare className="h-5 w-5 text-accent" /><p className="mt-2 font-serif text-2xl font-bold">{loading ? '—' : historyCount}</p><p className="text-xs text-muted">AI legal conversations</p></div>
            <div className="card p-4"><ShieldCheck className="h-5 w-5 text-accent" /><p className="mt-2 font-serif text-2xl font-bold">Active</p><p className="text-xs text-muted">Account status</p></div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft"><UserRound className="h-5 w-5 text-accent" /></div><div><h2 className="font-serif text-xl font-semibold">Account overview</h2><p className="mt-1 text-xs text-muted">Basic information about your LawLens account.</p></div></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-surface-2 p-4"><p className="text-xs text-muted">Full name</p><p className="mt-1 font-semibold">{user?.name || '—'}</p></div>
              <div className="rounded-xl bg-surface-2 p-4"><p className="text-xs text-muted">Email address</p><p className="mt-1 font-semibold break-all">{user?.email || '—'}</p></div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-start gap-3"><CalendarDays className="mt-0.5 h-5 w-5 text-accent" /><div><h2 className="font-serif text-lg font-semibold">Need a lawyer?</h2><p className="mt-1 text-sm leading-6 text-muted">Lawyer consultations are an additional LawLens service. Your main workspace remains focused on AI legal assistance, document analysis, document generation and related legal tools.</p><button onClick={() => nav('/lawyer-finder')} className="btn-primary mt-4">Find a lawyer</button></div></div>
          </div>
        </section>
      </div>
    </div>
  )
}
