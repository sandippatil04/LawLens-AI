import { useEffect, useMemo, useState } from 'react'
import { BriefcaseBusiness, CalendarDays, CreditCard, MessageSquare, Star, Clock3, CheckCircle2, AlertCircle } from 'lucide-react'
import { getMyBookings, getMyPayments, completeDemoPayment, submitLawyerReview } from '../lib/api'
import { useNavigate } from 'react-router-dom'

const fmtDate = v => v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const money = v => `₹${Number(v || 0).toLocaleString('en-IN')}`
function formatTime(value) {
  if (value == null || value === '') return '—'
  const text = String(value)
  let seconds = null
  if (/^\d+$/.test(text)) seconds = Number(text)
  else if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)) {
    const [h, m] = text.split(':').map(Number)
    seconds = h * 3600 + m * 60
  }
  if (seconds != null) {
    seconds %= 86400
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const suffix = h >= 12 ? 'PM' : 'AM'
    const displayHour = h % 12 || 12
    return `${displayHour}:${String(m).padStart(2, '0')} ${suffix}`
  }
  return text.slice(0, 5)
}

function Badge({ status }) {
  const cls = { completed:'badge-success', confirmed:'badge-success', paid:'badge-success', in_progress:'badge-accent', pending:'badge-warning', unpaid:'badge-warning', cancelled:'badge-danger', failed:'badge-danger' }
  return <span className={cls[status] || 'badge-accent'}>{String(status || 'unknown').replaceAll('_',' ')}</span>
}

export default function ConsultationsPage() {
  const nav = useNavigate()
  const [bookings, setBookings] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(null)
  const [payBusy, setPayBusy] = useState(false)
  const [reviewing, setReviewing] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const [b, p] = await Promise.all([getMyBookings(), getMyPayments()])
      setBookings(b.items || []); setPayments(p.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load(); return undefined }, [])

  const totalPaid = useMemo(() => payments.filter(p => p.status === 'paid').reduce((s,p) => s + Number(p.amount || 0), 0), [payments])
  const upcoming = bookings.filter(b => ['pending','confirmed','in_progress'].includes(b.status))

  const pay = async () => {
    if (!paying) return
    setPayBusy(true); setMessage('')
    try {
      await new Promise(r => setTimeout(r, 700))
      await completeDemoPayment(paying.id)
      setMessage('Demo payment completed. No real money was charged.')
      setPaying(null); await load()
    } catch(e) { setMessage(e.message) } finally { setPayBusy(false) }
  }

  const submitReview = async () => {
    if (!reviewing) return
    try {
      await submitLawyerReview({ booking_id: reviewing.id, lawyer_id: reviewing.lawyer_id, rating, review: comment })
      setMessage('Review submitted successfully.')
      setReviewing(null); setComment(''); setRating(5); await load()
    } catch(e) { setMessage(e.message) }
  }

  return <div className="mx-auto max-w-6xl px-4 py-6 lg:px-6 lg:py-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Lawyer services</p><h1 className="section-title mt-1">Lawyer & consultations</h1><p className="mt-1 text-sm text-muted">Keep all lawyer-related activity separate from your main LawLens AI workspace.</p></div><button onClick={() => nav('/lawyer-finder')} className="btn-primary">Find a lawyer</button></div>

    {message && <div className="mb-4 rounded-xl bg-accent-soft p-3 text-sm text-muted">{message}</div>}
    {error && <div className="mb-4 rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</div>}

    <div className="grid gap-3 sm:grid-cols-3 mb-5">
      <div className="card p-4"><BriefcaseBusiness className="h-5 w-5 text-accent"/><p className="mt-2 font-serif text-2xl font-bold">{bookings.length}</p><p className="text-xs text-muted">Total consultations</p></div>
      <div className="card p-4"><CreditCard className="h-5 w-5 text-accent"/><p className="mt-2 font-serif text-2xl font-bold">{money(totalPaid)}</p><p className="text-xs text-muted">Fees paid</p></div>
      <div className="card p-4"><Clock3 className="h-5 w-5 text-accent"/><p className="mt-2 font-serif text-2xl font-bold">{upcoming.length}</p><p className="text-xs text-muted">Upcoming / active</p></div>
    </div>

    <div className="card p-5">
      <div className="flex items-center justify-between"><div><h2 className="font-serif text-xl font-semibold">Consultation history</h2><p className="mt-1 text-xs text-muted">Lawyers, appointments, fees, payment status and consultation status.</p></div></div>
      {loading ? <div className="py-12 text-center text-sm text-muted">Loading consultations…</div> : bookings.length === 0 ? <div className="py-12 text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-accent"/><p className="mt-2 font-semibold">No lawyer consultations yet</p><p className="mt-1 text-sm text-muted">When you book a lawyer, the complete consultation record will appear here.</p><button onClick={() => nav('/lawyer-finder')} className="btn-primary mt-4">Find a lawyer</button></div> : <div className="mt-4 space-y-3">{bookings.map(b => <div key={b.id} className="rounded-2xl border border-border-soft bg-surface-2 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{b.lawyer_name || 'Lawyer'}</p><p className="mt-1 text-xs text-muted">{b.service_name || b.service || 'Legal consultation'} · {b.consultation_type || 'consultation'}</p></div><Badge status={b.status}/></div><div className="mt-4 grid gap-3 sm:grid-cols-4"><div><p className="text-xs text-muted">Date</p><p className="mt-1 text-sm font-semibold">{fmtDate(b.booking_date)}</p></div><div><p className="text-xs text-muted">Time</p><p className="mt-1 text-sm font-semibold">{formatTime(b.start_time)}{b.end_time ? `–${formatTime(b.end_time)}` : ''}</p></div><div><p className="text-xs text-muted">Fee</p><p className="mt-1 text-sm font-semibold">{money(b.price)}</p></div><div><p className="text-xs text-muted">Payment</p><div className="mt-1"><Badge status={b.payment_status || 'unpaid'}/></div></div></div><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => nav(`/lawyer-chat/${b.lawyer_id}`)} className="btn-outline px-3 py-1.5 text-xs"><MessageSquare className="mr-1 inline h-3.5 w-3.5"/>Chat</button>{b.status === 'confirmed' && b.payment_status !== 'paid' && <button onClick={() => setPaying(b)} className="btn-primary px-3 py-1.5 text-xs">Pay fee</button>}{b.status === 'completed' && <button onClick={() => setReviewing(b)} className="btn-outline px-3 py-1.5 text-xs"><Star className="mr-1 inline h-3.5 w-3.5"/>Leave feedback</button>}</div></div>)}</div>}
    </div>

    <div className="mt-5 card p-5"><div className="flex gap-3"><AlertCircle className="h-5 w-5 shrink-0 text-accent"/><div><h2 className="font-semibold">About consultation payments</h2><p className="mt-1 text-sm leading-6 text-muted">Lawyer consultation fees are separate from LawLens AI features. The current project uses a clearly labelled demo payment flow for presentations and testing; it does not charge real money.</p></div></div></div>

    {paying && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-pop"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">LawLens Demo Payment</p><h3 className="mt-1 font-serif text-xl font-semibold">Consultation payment</h3><div className="mt-5 rounded-2xl bg-surface-2 p-4"><div className="flex justify-between"><span className="text-sm text-muted">Lawyer</span><span className="font-semibold">{paying.lawyer_name}</span></div><div className="mt-2 flex justify-between"><span className="text-sm text-muted">Fee</span><span className="font-serif text-xl font-bold text-accent">{money(paying.price)}</span></div></div><p className="mt-4 rounded-xl bg-accent-soft p-3 text-xs leading-5 text-muted"><strong className="text-accent">Demo mode:</strong> this simulates payment for your project. No card, UPI or bank account is charged.</p><div className="mt-5 flex gap-2"><button onClick={() => setPaying(null)} className="btn-outline flex-1">Cancel</button><button disabled={payBusy} onClick={pay} className="btn-primary flex-1">{payBusy ? 'Processing…' : 'Confirm demo payment'}</button></div></div></div>}

    {reviewing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-pop"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">Lawyer feedback</p><h3 className="mt-1 font-serif text-xl font-semibold">Review {reviewing.lawyer_name}</h3><div className="mt-5 flex gap-1">{[1,2,3,4,5].map(n => <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className={n <= rating ? 'text-accent' : 'text-muted'}><Star className="h-7 w-7" fill="currentColor"/></button>)}</div><textarea value={comment} onChange={e => setComment(e.target.value)} className="input mt-4 min-h-28" placeholder="Share your consultation experience..."/><div className="mt-4 flex gap-2"><button onClick={() => setReviewing(null)} className="btn-outline flex-1">Cancel</button><button onClick={submitReview} className="btn-primary flex-1">Submit feedback</button></div></div></div>}
  </div>
}
