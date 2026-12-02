import { useEffect, useState } from 'react'
import {
  Search, MapPin, Star, IndianRupee, MessageSquare, CalendarDays,
  ArrowLeft, Send, Loader2, Clock3, CheckCircle2, X, BriefcaseBusiness
} from 'lucide-react'
import { request, submitLawyerReview, completeDemoPayment } from '../lib/api'
import { useNavigate } from 'react-router-dom'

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

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function LawyerCard({ lawyer, onOpen }) {
  return (
    <div className="card-hover p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent text-sm font-bold text-accent-fg">
          {lawyer.profile_photo ? <img src={lawyer.profile_photo} alt="" className="h-full w-full object-cover" /> : (lawyer.full_name || 'L').slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-base font-semibold">{lawyer.full_name}</h3>
              <p className="mt-1 text-xs text-muted">{lawyer.specialization || 'General practice'} · {lawyer.experience_years || 0} yrs experience</p>
            </div>
            <span className="badge-success shrink-0">Verified</span>
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5" /> {lawyer.rating || 0} ({lawyer.total_reviews || 0})</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted"><IndianRupee className="h-3.5 w-3.5" />{lawyer.consultation_fee || 0} consultation</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted"><MapPin className="h-3.5 w-3.5" />{lawyer.city || 'India'}{lawyer.state ? `, ${lawyer.state}` : ''}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(lawyer.practice_areas || []).slice(0, 3).map(x => <span key={x} className="chip cursor-default">{x}</span>)}
          </div>
          <button onClick={() => onOpen(lawyer.id)} className="btn-primary mt-4 w-full py-2 text-xs">View profile & connect</button>
        </div>
      </div>
    </div>
  )
}

function ProfileView({ lawyer, onBack }) {
  const [tab, setTab] = useState('connect')
  const [message, setMessage] = useState('')
  const [reviews, setReviews] = useState([])
  const [booking, setBooking] = useState({ date: '', start: '10:00', end: '10:30', type: 'video', notes: '', service_id: '' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    request(`/lawyers/${lawyer.id}/reviews`).then(r => r.json()).then(d => setReviews(d.items || [])).catch(() => {})
  }, [lawyer.id])

  const sendMessage = async () => {
    if (!message.trim()) return
    setBusy(true); setError(''); setNotice('')
    try {
      await request('/messages', { method: 'POST', body: JSON.stringify({ lawyer_id: lawyer.id, message: message.trim() }) })
      setMessage(''); setNotice('Message sent to the lawyer.')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const createBooking = async () => {
    if (!booking.date) { setError('Please select a consultation date.'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      const payload = {
        lawyer_id: lawyer.id,
        service_id: booking.service_id || null,
        booking_date: booking.date,
        start_time: booking.start,
        end_time: booking.end,
        consultation_type: booking.type,
        notes: booking.notes || null,
      }
      await request('/bookings', { method: 'POST', body: JSON.stringify(payload) })
      setNotice('Booking request sent. The lawyer can confirm it from their dashboard.')
      setBooking({ ...booking, notes: '' })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return <div className="mx-auto max-w-6xl px-4 py-6 lg:px-6 lg:py-8">
    <button onClick={onBack} className="btn-ghost mb-5 px-2"><ArrowLeft className="h-4 w-4" /> Back to lawyers</button>
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent text-2xl font-bold text-accent-fg">
            {lawyer.profile_photo ? <img src={lawyer.profile_photo} alt="" className="h-full w-full object-cover" /> : (lawyer.full_name || 'L').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h1 className="section-title">{lawyer.full_name}</h1><span className="badge-success">Verified</span></div>
            <p className="mt-1 text-sm text-muted">{lawyer.specialization || 'General practice'} · {lawyer.experience_years || 0} years experience</p>
            <p className="mt-2 flex items-center gap-1 text-sm"><Star className="h-4 w-4" /> {lawyer.rating || 0} · {lawyer.total_reviews || 0} reviews</p>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="h-4 w-4" />{lawyer.city || 'India'}{lawyer.state ? `, ${lawyer.state}` : ''}</p>
          </div>
        </div>
        {lawyer.bio && <p className="mt-5 text-sm leading-6 text-muted">{lawyer.bio}</p>}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><p className="label">Practice areas</p><div className="flex flex-wrap gap-1.5">{(lawyer.practice_areas || []).map(x => <span className="chip cursor-default" key={x}>{x}</span>)}</div></div>
          <div><p className="label">Languages</p><div className="flex flex-wrap gap-1.5">{(lawyer.languages || []).map(x => <span className="chip cursor-default" key={x}>{x}</span>)}</div></div>
        </div>
        <div className="mt-6 border-t border-border-soft pt-5">
          <div className="flex gap-2"><button onClick={() => setTab('connect')} className={tab === 'connect' ? 'btn-primary' : 'btn-outline'}><MessageSquare className="h-4 w-4" /> Connect</button><button onClick={() => setTab('reviews')} className={tab === 'reviews' ? 'btn-primary' : 'btn-outline'}><Star className="h-4 w-4" /> Reviews</button></div>
          {tab === 'connect' ? <div className="mt-4 space-y-4">
            <div><p className="label">Send a message</p><textarea value={message} onChange={e => setMessage(e.target.value)} className="textarea min-h-28" placeholder="Briefly explain your legal issue or what you need help with..." /><div className="mt-2 flex flex-wrap gap-2"><button disabled={busy || !message.trim()} onClick={sendMessage} className="btn-primary"><Send className="h-4 w-4" /> Send message</button><button onClick={() => navigate(`/lawyer-chat/${lawyer.id}`)} className="btn-outline">Open live chat</button></div></div>
            <div className="border-t border-border-soft pt-4"><p className="label">Book a consultation</p>
              {(lawyer.services || []).filter(s => s.is_active).length > 0 && <select value={booking.service_id} onChange={e => setBooking({ ...booking, service_id: e.target.value })} className="select mb-2"><option value="">Choose a service</option>{lawyer.services.filter(s => s.is_active).map(s => <option key={s.id} value={s.id}>{s.service_type} · ₹{s.price} · {s.duration_minutes} min</option>)}</select>}
              <div className="grid gap-2 sm:grid-cols-2"><input type="date" min={new Date().toISOString().slice(0,10)} value={booking.date} onChange={e => setBooking({ ...booking, date: e.target.value })} className="input"/><select value={booking.type} onChange={e => setBooking({ ...booking, type: e.target.value })} className="select"><option value="video">Video consultation</option><option value="audio">Audio consultation</option><option value="in_person">In person</option></select><input type="time" value={booking.start} onChange={e => setBooking({ ...booking, start: e.target.value })} className="input"/><input type="time" value={booking.end} onChange={e => setBooking({ ...booking, end: e.target.value })} className="input"/></div>
              <textarea value={booking.notes} onChange={e => setBooking({ ...booking, notes: e.target.value })} className="textarea mt-2 min-h-20" placeholder="Optional notes for the lawyer"/><button disabled={busy} onClick={createBooking} className="btn-primary mt-2"><CalendarDays className="h-4 w-4" /> Request consultation</button>
            </div>
          </div> : <div className="mt-4 space-y-3">{reviews.length ? reviews.map(r => <div key={r.id} className="rounded-xl bg-surface-2 p-3"><div className="flex justify-between gap-3"><p className="text-sm font-semibold">{r.user_name || 'LawLens user'}</p><p className="flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5" />{r.rating}/5</p></div>{r.review_text && <p className="mt-1 text-sm text-muted">{r.review_text}</p>}<p className="mt-1 text-xs text-muted">{formatDate(r.created_at)}</p></div>) : <p className="py-6 text-sm text-muted">No reviews yet.</p>}</div>}
        </div>
        {notice && <div className="mt-4 rounded-xl bg-success-soft p-3 text-sm text-success">{notice}</div>}
        {error && <div className="mt-4 rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</div>}
      </div>
      <div className="space-y-5">
        <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Consultation details</h2><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><span className="text-muted">Starting fee</span><span className="font-semibold">₹{lawyer.consultation_fee || 0}</span></div><div className="flex justify-between gap-3"><span className="text-muted">Availability</span><span className={lawyer.availability_status === 'online' ? 'badge-success' : 'badge-warning'}>{lawyer.availability_status || 'offline'}</span></div><div className="flex justify-between gap-3"><span className="text-muted">Location</span><span>{lawyer.city || 'India'}</span></div></div></div>
        <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Services</h2>{(lawyer.services || []).filter(s => s.is_active).length ? <div className="mt-3 space-y-2">{lawyer.services.filter(s => s.is_active).map(s => <div key={s.id} className="rounded-xl bg-surface-2 p-3"><div className="flex justify-between gap-3"><span className="text-sm font-semibold">{s.service_type}</span><span className="text-sm font-semibold">₹{s.price}</span></div><p className="mt-1 text-xs text-muted">{s.duration_minutes} minutes</p></div>)}</div> : <p className="mt-3 text-sm text-muted">The lawyer has not added specific services yet.</p>}</div>
        <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Your consultations</h2><BookingsPreview /></div>
      </div>
    </div>
  </div>
}

function BookingsPreview() {
  const navigate = useNavigate()
  const [items, setItems] = useState([]); const [busy,setBusy]=useState(false); const [reviewing,setReviewing]=useState(null); const [rating,setRating]=useState(5); const [text,setText]=useState(''); const [msg,setMsg]=useState('')
  const load=()=>request('/bookings/mine').then(r=>r.json()).then(d=>setItems((d.items||[]).slice(0,8))).catch(()=>{})
  useEffect(() => { load(); const t=setInterval(load,5000); return()=>{ clearInterval(t) } }, [])
  const [paying, setPaying] = useState(null)
  const pay = async (b) => { setPaying(b); setMsg('') }
  const confirmDemoPayment = async () => {
    if (!paying) return
    setBusy(true); setMsg('')
    try {
      await new Promise(resolve => setTimeout(resolve, 900))
      await completeDemoPayment(paying.id)
      setMsg('Demo payment completed. No real money was charged. Your consultation is now paid.')
      setPaying(null)
      load()
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  const review=async(b)=>{try{await submitLawyerReview({booking_id:b.id,rating,review_text:text||null});setMsg('Feedback submitted. Thank you.');setReviewing(null);setText('');load()}catch(e){setMsg(e.message)}}
  if(!items.length) return <p className="mt-3 text-sm text-muted">No consultation requests yet.</p>
  return <div className="mt-3 space-y-3">{items.map(b=><div key={b.id} className="rounded-xl bg-surface-2 p-3"><div className="flex justify-between gap-3"><span className="text-sm font-semibold">{b.lawyer_name}</span><span className="badge-accent">{b.status}</span></div><p className="mt-1 text-xs text-muted">{formatDate(b.booking_date)} · {formatTime(b.start_time)}–{formatTime(b.end_time)} · {b.consultation_type}</p><p className="mt-1 text-xs text-muted">Payment: {b.payment_status||'unpaid'}{b.price?` · ₹${b.price}`:''}</p><div className="mt-2 flex flex-wrap gap-2">{b.status==='confirmed'&&b.payment_status!=='paid'&&<button disabled={busy} onClick={()=>pay(b)} className="btn-primary px-3 py-1.5 text-xs">Pay consultation</button>}{b.status==='completed'&&b.payment_status==='paid'&&<button onClick={()=>setReviewing(b.id)} className="btn-outline px-3 py-1.5 text-xs">Leave feedback</button>}<button onClick={()=>navigate(`/lawyer-chat/${b.lawyer_id}`)} className="btn-outline px-3 py-1.5 text-xs">Open chat</button></div>{reviewing===b.id&&<div className="mt-3 border-t border-border-soft pt-3"><div className="flex gap-1">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setRating(n)} className={n<=rating?'text-accent':'text-muted'}>★</button>)}</div><textarea value={text} onChange={e=>setText(e.target.value)} className="textarea mt-2" placeholder="Share your experience"/><button onClick={()=>review(b)} className="btn-primary mt-2 text-xs">Submit feedback</button></div>}</div>)}{msg&&<p className="text-sm text-muted">{msg}</p>}{paying&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-pop"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-accent">LawLens Demo Payment</p><h3 className="mt-1 font-serif text-xl font-semibold">Complete consultation payment</h3></div><button onClick={()=>setPaying(null)} className="btn-ghost px-2">×</button></div><div className="mt-5 rounded-2xl bg-surface-2 p-4"><div className="flex justify-between"><span className="text-sm text-muted">Lawyer</span><span className="text-sm font-semibold">{paying.lawyer_name}</span></div><div className="mt-2 flex justify-between"><span className="text-sm text-muted">Consultation</span><span className="text-sm font-semibold">{formatDate(paying.booking_date)} · {formatTime(paying.start_time)}</span></div><div className="mt-2 flex justify-between border-t border-border-soft pt-3"><span className="font-semibold">Total</span><span className="font-serif text-xl font-bold text-accent">₹{paying.price || 0}</span></div></div><div className="mt-4 rounded-xl bg-accent-soft p-3 text-xs leading-5 text-muted"><strong className="text-accent">Demo mode:</strong> this simulates the payment experience for your project presentation. No real money or payment gateway is used.</div><button disabled={busy} onClick={confirmDemoPayment} className="btn-primary mt-5 w-full">{busy?'Processing secure demo payment…':'Confirm demo payment'}</button></div></div>}</div>
}

export default function LawyerFinderPage() {
  const [location, setLocation] = useState('')
  const [items, setItems] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  const search = async () => {
    setLoading(true); setError('')
    try { const q = new URLSearchParams(); if (location) q.set('city', location); const r = await request(`/lawyers/search?${q}`); const d = await r.json(); setItems(d.items || []); setLoaded(true) }
    catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const open = async id => {
    setLoading(true); setError('')
    try { const r = await request(`/lawyers/${id}`); setSelected(await r.json()) }
    catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  if (selected) return <ProfileView lawyer={selected} onBack={() => setSelected(null)} />

  return <div className="mx-auto max-w-6xl px-4 py-6 lg:px-6 lg:py-8">
    <div className="mb-6"><h1 className="section-title">Find a Lawyer</h1><p className="mt-1 text-sm text-muted">Connect with verified lawyers registered on LawLens. Send a message or request a consultation.</p></div>
    <div className="card p-4"><div className="flex flex-col gap-2 sm:flex-row"><input value={location} onChange={e => setLocation(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} className="input" placeholder="Search by city e.g. Nashik"/><button onClick={search} disabled={loading} className="btn-primary sm:w-auto">{loading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Search className="h-4 w-4"/>} Search lawyers</button></div>{error && <p className="mt-3 text-sm text-danger">{error}</p>}</div>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(x => <LawyerCard key={x.id} lawyer={x} onOpen={open}/>)}{!loading && loaded && !items.length && <div className="sm:col-span-2 lg:col-span-3 py-14 text-center text-sm text-muted">No verified lawyers found for this search.</div>}{!loaded && <div className="sm:col-span-2 lg:col-span-3 card p-8 text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-accent"/><p className="mt-3 font-semibold">Search for a verified lawyer</p><p className="mt-1 text-sm text-muted">Choose a city or search all verified LawLens lawyers.</p><button onClick={search} className="btn-outline mt-4">Show verified lawyers</button></div>}</div>
  </div>
}
