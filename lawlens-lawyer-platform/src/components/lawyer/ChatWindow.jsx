import React, { useEffect, useRef, useState } from 'react'
import Avatar from '../common/Avatar'
import Button from '../common/Button'
import { Badge } from '../common/Badge'

export default function ChatWindow({ conversation, onSend, onStartCall }) {
  const [draft, setDraft] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages?.length])

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
        Select a conversation to start chatting
      </div>
    )
  }

  function handleSend() {
    if (!draft.trim()) return
    onSend(conversation.id, draft.trim())
    setDraft('')
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-navy-700 shrink-0">
        <div className="flex items-center gap-3">
          <Avatar name={conversation.clientName} size="sm" />
          <div>
            <p className="font-semibold text-white text-sm">{conversation.clientName}</p>
            <Badge tone="verified" className="mt-0.5">Client</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onStartCall('voice')}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-navy-700 hover:text-skyline-300"
            aria-label="Start voice call"
          >
            📞
          </button>
          <button
            onClick={() => onStartCall('video')}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-navy-700 hover:text-skyline-300"
            aria-label="Start video call"
          >
            🎥
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {conversation.messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'lawyer' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                m.from === 'lawyer'
                  ? 'bg-gradient-to-br from-skyline-500 to-skyline-600 text-navy-950 rounded-br-sm font-medium'
                  : 'bg-navy-700 text-slate-100 rounded-bl-sm'
              }`}
            >
              {m.text}
              <p className={`text-[10px] mt-1 ${m.from === 'lawyer' ? 'text-navy-900/60' : 'text-slate-400'}`}>
                {m.time}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t border-navy-700 shrink-0 flex items-center gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message..."
          className="flex-1 bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-skyline-400/60"
        />
        <Button size="md" onClick={handleSend}>
          Send
        </Button>
      </div>
    </div>
  )
}
