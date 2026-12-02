import { useState } from 'react'
import { AlertTriangle, CheckCircle2, MessageSquareHeart, Send, Star } from 'lucide-react'
import { request } from '../lib/api'

export default function SupportPage() {
  const [tab, setTab] = useState('feedback')
  const [rating, setRating] = useState(5)
  const [category, setCategory] = useState('General')
  const [comment, setComment] = useState('')
  const [subject, setSubject] = useState('')
  const [complaintCategory, setComplaintCategory] = useState('Service')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const submitFeedback = async e => {
    e.preventDefault(); setBusy(true); setError(''); setSuccess('')
    try { await request('/feedback', { method: 'POST', body: JSON.stringify({ rating, category, comment: comment || null }) }); setSuccess('Thank you. Your feedback has been submitted to LawLens.'); setComment(''); setRating(5) }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  const submitComplaint = async e => {
    e.preventDefault(); setBusy(true); setError(''); setSuccess('')
    try { await request('/complaints', { method: 'POST', body: JSON.stringify({ subject, category: complaintCategory, description, priority }) }); setSuccess('Your complaint has been submitted. The LawLens team can review it from the admin panel.'); setSubject(''); setDescription('') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return <div className="mx-auto max-w-3xl px-4 py-6 lg:px-6 lg:py-8">
    <div className="mb-6"><h1 className="section-title">Feedback & Support</h1><p className="mt-1 text-sm text-muted">Tell us about your LawLens experience or report an issue that needs attention.</p></div>
    <div className="mb-5 flex gap-2"><button onClick={() => { setTab('feedback'); setError(''); setSuccess('') }} className={tab === 'feedback' ? 'btn-primary' : 'btn-outline'}><MessageSquareHeart className="h-4 w-4"/> Send feedback</button><button onClick={() => { setTab('complaint'); setError(''); setSuccess('') }} className={tab === 'complaint' ? 'btn-primary' : 'btn-outline'}><AlertTriangle className="h-4 w-4"/> Make a complaint</button></div>
    {success && <div className="mb-4 flex gap-2 rounded-xl bg-success-soft p-3 text-sm text-success"><CheckCircle2 className="h-5 w-5 shrink-0"/>{success}</div>}
    {error && <div className="mb-4 rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</div>}
    {tab === 'feedback' ? <form onSubmit={submitFeedback} className="card p-6">
      <h2 className="font-serif text-xl font-semibold">How was your experience?</h2><p className="mt-1 text-sm text-muted">Your feedback helps us improve LawLens.</p>
      <label className="label mt-6">Rating</label><div className="flex gap-1">{[1,2,3,4,5].map(n => <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className="rounded-lg p-1"><Star className={`h-7 w-7 ${n <= rating ? 'fill-current text-accent' : 'text-muted'}`}/></button>)}</div>
      <label className="label mt-5">Category</label><select value={category} onChange={e => setCategory(e.target.value)} className="select"><option>General</option><option>AI Assistant</option><option>Lawyer service</option><option>Documents</option><option>Website / App</option><option>Other</option></select>
      <label className="label mt-5">Comments</label><textarea value={comment} onChange={e => setComment(e.target.value)} className="textarea min-h-32" placeholder="What did you like or what should we improve?"/>
      <button disabled={busy} className="btn-primary mt-4"><Send className="h-4 w-4"/>{busy ? 'Submitting...' : 'Submit feedback'}</button>
    </form> : <form onSubmit={submitComplaint} className="card p-6">
      <h2 className="font-serif text-xl font-semibold">Report a problem</h2><p className="mt-1 text-sm text-muted">Use this form for service issues, lawyer-related concerns, or other complaints.</p>
      <label className="label mt-6">Subject</label><input required value={subject} onChange={e => setSubject(e.target.value)} className="input" placeholder="Short description of the issue"/>
      <label className="label mt-5">Category</label><select value={complaintCategory} onChange={e => setComplaintCategory(e.target.value)} className="select"><option>Service</option><option>Lawyer</option><option>Booking</option><option>Payment</option><option>Technical issue</option><option>Account</option><option>Other</option></select>
      <label className="label mt-5">Priority</label><select value={priority} onChange={e => setPriority(e.target.value)} className="select"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select>
      <label className="label mt-5">Details</label><textarea required value={description} onChange={e => setDescription(e.target.value)} className="textarea min-h-36" placeholder="Explain what happened and include any useful details."/>
      <button disabled={busy} className="btn-primary mt-4"><Send className="h-4 w-4"/>{busy ? 'Submitting...' : 'Submit complaint'}</button>
    </form>}
  </div>
}
