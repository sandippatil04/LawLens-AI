import React from 'react'

export function Badge({ children, tone = 'default', className = '' }) {
  const tones = {
    default: 'bg-navy-700 text-slate-200 border-navy-600',
    verified: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30',
    pending: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
    rejected: 'bg-red-400/10 text-red-300 border-red-400/30',
    accent: 'bg-skyline-400/10 text-skyline-300 border-skyline-400/30',
  }
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

export function VerifiedBadge({ className = '' }) {
  return (
    <Badge tone="verified" className={className}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Verified
    </Badge>
  )
}
