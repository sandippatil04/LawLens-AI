import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PublicNavbar from '../../components/layout/PublicNavbar'
import Avatar from '../../components/common/Avatar'
import { Badge, VerifiedBadge } from '../../components/common/Badge'
import RatingStars from '../../components/common/RatingStars'
import Button from '../../components/common/Button'
import Modal from '../../components/common/Modal'
import { getLawyerById } from '../../mockData/lawyers'
import { reviews } from '../../mockData/reviewsAndNotifications'
import { formatINR } from '../../utils/helpers'
import { useToast } from '../../context/ToastContext'

const SLOTS = ['10:00 AM', '11:30 AM', '2:00 PM', '3:30 PM', '5:00 PM', '6:30 PM']
const MODES = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'voice', label: 'Voice Call', icon: '📞' },
  { id: 'video', label: 'Video Call', icon: '🎥' },
]

export default function LawyerPublicProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const lawyer = getLawyerById(id)

  const [bookOpen, setBookOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [mode, setMode] = useState('chat')
  const [slot, setSlot] = useState(SLOTS[0])
  const [chatDraft, setChatDraft] = useState('')

  if (!lawyer) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center text-slate-400">
        Lawyer not found. <Link to="/" className="text-skyline-300 ml-2">Back to marketplace</Link>
      </div>
    )
  }

  function confirmBooking() {
    setBookOpen(false)
    showToast(`Demo booking confirmed with ${lawyer.name} — ${mode} on ${slot}`, 'success')
  }

  function sendDemoChat() {
    if (!chatDraft.trim()) return
    showToast('This is a demo — messages here are not actually delivered.', 'info')
    setChatDraft('')
    setChatOpen(false)
  }

  return (
    <div className="min-h-screen bg-navy-950 bg-grid">
      <PublicNavbar />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
        <button onClick={() => navigate(-1)} className="text-sm text-slate-400 hover:text-white mb-6">
          ← Back to search
        </button>

        <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-6">
            <Avatar name={lawyer.name} size="xl" online={lawyer.online} />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display font-bold text-2xl text-white">{lawyer.name}</h1>
                {lawyer.verified && <VerifiedBadge />}
              </div>
              <p className="text-slate-400 text-sm mt-1">{lawyer.city} · {lawyer.experienceYears} years of experience</p>
              <div className="mt-2">
                <RatingStars rating={lawyer.rating} count={lawyer.reviewCount} />
              </div>
              <p className="text-slate-300 text-sm mt-4 max-w-xl">{lawyer.bio}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                {lawyer.practiceAreas.map((p) => (
                  <Badge key={p}>{p}</Badge>
                ))}
              </div>
            </div>
            <div className="sm:w-56 shrink-0 bg-navy-900/60 border border-navy-700 rounded-xl2 p-5 text-center self-start">
              <p className="text-xs text-slate-500">Consultation fee</p>
              <p className="font-display font-bold text-2xl text-white mt-1">{formatINR(lawyer.feePerConsult)}</p>
              <p className="text-xs text-skyline-300 font-medium mt-1">Next: {lawyer.nextSlot}</p>
              <div className="flex flex-col gap-2 mt-4">
                <Button onClick={() => setBookOpen(true)}>Book Consultation</Button>
                <Button variant="secondary" onClick={() => setChatOpen(true)}>Chat Now</Button>
              </div>
              <p className="text-[10px] text-slate-500 mt-3">Demo flow · no real payment collected</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6">
            <h3 className="font-display font-semibold text-white mb-4">Education</h3>
            <div className="space-y-3">
              {lawyer.education.map((e, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <div>
                    <p className="text-slate-200 font-medium">{e.degree}</p>
                    <p className="text-slate-500 text-xs">{e.institute}</p>
                  </div>
                  <span className="text-slate-500 text-xs">{e.year}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6">
            <h3 className="font-display font-semibold text-white mb-4">Languages spoken</h3>
            <div className="flex flex-wrap gap-2">
              {lawyer.languages.map((l) => (
                <Badge key={l} tone="accent">{l}</Badge>
              ))}
            </div>
            <h3 className="font-display font-semibold text-white mb-3 mt-6">Bar Council ID</h3>
            <p className="text-sm text-slate-400 font-mono">{lawyer.barCouncilId}</p>
          </div>
        </div>

        <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6 mt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-white">Client reviews</h3>
            <RatingStars rating={lawyer.rating} count={lawyer.reviewCount} />
          </div>
          <div className="space-y-4">
            {reviews.slice(0, 3).map((r) => (
              <div key={r.id} className="border-b border-navy-700 last:border-0 pb-4 last:pb-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-200">{r.clientName}</p>
                  <RatingStars rating={r.rating} size={12} />
                </div>
                <p className="text-sm text-slate-400 mt-1.5">{r.text}</p>
                <p className="text-xs text-slate-600 mt-1">{r.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Book a consultation" size="md">
        <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-2 mb-5">
          Demo functionality — no real booking or payment is made.
        </p>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Consultation mode</p>
        <div className="grid grid-cols-3 gap-2 mb-5">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`py-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-colors ${
                mode === m.id
                  ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
                  : 'bg-navy-900/50 border-navy-700 text-slate-400'
              }`}
            >
              <span className="text-base">{m.icon}</span>
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Available slots today</p>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {SLOTS.map((s) => (
            <button
              key={s}
              onClick={() => setSlot(s)}
              className={`py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                slot === s
                  ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
                  : 'bg-navy-900/50 border-navy-700 text-slate-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between bg-navy-900/60 border border-navy-700 rounded-xl px-4 py-3 mb-5">
          <span className="text-sm text-slate-400">Consultation fee</span>
          <span className="font-display font-semibold text-white">{formatINR(lawyer.feePerConsult)}</span>
        </div>
        <Button className="w-full" onClick={confirmBooking}>Confirm Booking (Demo)</Button>
      </Modal>

      <Modal open={chatOpen} onClose={() => setChatOpen(false)} title={`Chat with ${lawyer.name}`} size="md">
        <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-2 mb-4">
          Demo chat preview — send a message to see the flow.
        </p>
        <div className="bg-navy-900/60 border border-navy-700 rounded-xl p-4 h-40 mb-4 flex items-center justify-center text-center text-sm text-slate-500">
          Start the conversation by describing your legal query.
        </div>
        <div className="flex gap-2">
          <input
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-skyline-400/60"
          />
          <Button onClick={sendDemoChat}>Send</Button>
        </div>
      </Modal>
    </div>
  )
}
