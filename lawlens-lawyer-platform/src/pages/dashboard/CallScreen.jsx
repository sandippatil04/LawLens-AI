import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Avatar from '../../components/common/Avatar'
import { conversations } from '../../mockData/messages'
import { initialBookings } from '../../mockData/bookings'

function findClientName(id) {
  const conv = conversations.find((c) => c.id === id)
  if (conv) return conv.clientName
  const bk = initialBookings.find((b) => b.id === id)
  return bk?.clientName || 'Client'
}

export default function CallScreen() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const mode = params.get('mode') === 'voice' ? 'voice' : 'video'
  const navigate = useNavigate()
  const clientName = findClientName(id)

  const [seconds, setSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [videoOff, setVideoOff] = useState(mode === 'voice')

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <div className="fixed inset-0 bg-navy-950 z-50 flex flex-col">
      <div className="px-6 py-4 flex items-center justify-between">
        <span className="text-xs font-medium text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-full px-3 py-1">
          ● Simulated {mode} call — demo only
        </span>
        <span className="text-sm font-mono text-slate-300">{mm}:{ss}</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-5">
        {videoOff ? (
          <Avatar name={clientName} size="xl" online />
        ) : (
          <div className="w-full max-w-xl aspect-video bg-navy-800 border border-navy-700 rounded-xl2 flex items-center justify-center relative overflow-hidden mx-6">
            <div className="absolute inset-0 bg-gradient-to-br from-navy-700 via-navy-800 to-navy-900" />
            <Avatar name={clientName} size="xl" />
            <div className="absolute bottom-3 right-3 w-24 h-16 rounded-lg bg-navy-900 border border-navy-600 flex items-center justify-center text-[10px] text-slate-500">
              You
            </div>
          </div>
        )}
        <div className="text-center">
          <p className="font-display font-semibold text-white text-lg">{clientName}</p>
          <p className="text-sm text-slate-400 mt-1 capitalize">{mode} consultation in progress</p>
        </div>
      </div>

      <div className="pb-10 flex items-center justify-center gap-4">
        <button
          onClick={() => setMuted((m) => !m)}
          className={`w-14 h-14 rounded-full flex items-center justify-center text-lg transition-colors ${
            muted ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-navy-800 text-slate-200 border border-navy-600'
          }`}
          aria-label="Toggle mute"
        >
          {muted ? '🔇' : '🎙'}
        </button>
        {mode === 'video' && (
          <button
            onClick={() => setVideoOff((v) => !v)}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-lg transition-colors ${
              videoOff ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-navy-800 text-slate-200 border border-navy-600'
            }`}
            aria-label="Toggle video"
          >
            {videoOff ? '📷' : '🎥'}
          </button>
        )}
        <button
          onClick={() => navigate(-1)}
          className="w-16 h-14 rounded-full bg-red-500 text-white flex items-center justify-center text-xl hover:bg-red-600 transition-colors"
          aria-label="End call"
        >
          ⏹
        </button>
      </div>
    </div>
  )
}
