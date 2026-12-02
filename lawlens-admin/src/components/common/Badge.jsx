const TONES = {
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  navy: 'bg-navy-800/5 text-navy-800 ring-navy-800/10',
}

const STATUS_TONE_MAP = {
  Active: 'emerald',
  Approved: 'emerald',
  Verified: 'emerald',
  Completed: 'emerald',
  Resolved: 'emerald',
  Open: 'sky',
  Pending: 'amber',
  'Pending Review': 'amber',
  'In Review': 'amber',
  'Flagged for review': 'amber',
  Suspended: 'rose',
  Rejected: 'rose',
  Missing: 'rose',
  Inactive: 'slate',
  Low: 'emerald',
  Medium: 'amber',
  High: 'rose',
}

export default function Badge({ label, tone }) {
  const resolvedTone = tone || STATUS_TONE_MAP[label] || 'slate'
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${TONES[resolvedTone]}`}
    >
      {label}
    </span>
  )
}
