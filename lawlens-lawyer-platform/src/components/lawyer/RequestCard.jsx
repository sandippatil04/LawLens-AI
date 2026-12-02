import React from 'react'
import Avatar from '../common/Avatar'
import { Badge } from '../common/Badge'
import Button from '../common/Button'

const modeIcon = { chat: '💬', voice: '📞', video: '🎥' }

export default function RequestCard({ request, onAccept, onReject, onReschedule }) {
  return (
    <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
      <Avatar name={request.clientName} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="font-semibold text-white text-sm">{request.clientName}</h4>
          <Badge tone="accent">{modeIcon[request.mode]} {request.mode}</Badge>
        </div>
        <p className="text-sm text-slate-400 mt-1">{request.topic}</p>
        <p className="text-xs text-skyline-300 mt-1 font-medium">Requested: {request.requestedSlot}</p>
        {request.note && <p className="text-xs text-slate-500 mt-1 italic">"{request.note}"</p>}
      </div>
      <div className="flex gap-2 shrink-0">
        <Button variant="secondary" size="sm" onClick={() => onReschedule(request)}>
          Reschedule
        </Button>
        <Button variant="danger" size="sm" onClick={() => onReject(request.id)}>
          Decline
        </Button>
        <Button size="sm" onClick={() => onAccept(request.id)}>
          Accept
        </Button>
      </div>
    </div>
  )
}
