import { Info } from 'lucide-react'

export default function DemoBanner({ text = 'This page displays demo data for prototype purposes. Connect the FastAPI backend to see live records.' }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-accent-500/10 border border-accent-500/20 px-3 py-2 mb-4">
      <Info className="h-4 w-4 text-accent-600 mt-0.5 shrink-0" />
      <p className="text-xs text-navy-700 leading-snug">{text}</p>
    </div>
  )
}
