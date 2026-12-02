import React from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../common/Avatar'
import { Badge } from '../common/Badge'
import Button from '../common/Button'
import { formatINR } from '../../utils/helpers'

const modeIcon = { chat: '💬', voice: '📞', video: '🎥' }
const statusTone = { upcoming: 'accent', completed: 'verified', cancelled: 'rejected' }

export default function BookingCard({ booking, onCancel }) {
  const navigate = useNavigate()

  function startConsultation() {
    if (booking.mode === 'chat') navigate(`/dashboard/messages`)
    else navigate(`/dashboard/call/${booking.id}?mode=${booking.mode}`)
  }

  return (
    <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
      <Avatar name={booking.clientName} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="font-semibold text-white text-sm">{booking.clientName}</h4>
          <Badge tone={statusTone[booking.status]}>{booking.status}</Badge>
        </div>
        <p className="text-sm text-slate-400 mt-1">{booking.topic}</p>
        <p className="text-xs text-slate-500 mt-1">
          {modeIcon[booking.mode]} {booking.mode} · {booking.slot} · {formatINR(booking.fee)}
        </p>
      </div>
      {booking.status === 'upcoming' && (
        <div className="flex gap-2 shrink-0">
          <Button variant="danger" size="sm" onClick={() => onCancel(booking.id)}>
            Cancel
          </Button>
          <Button size="sm" onClick={startConsultation}>
            Start
          </Button>
        </div>
      )}
    </div>
  )
}
