import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'No records found', message = 'Try adjusting your search or filters.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
        <Inbox className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium text-navy-800">{title}</p>
      <p className="text-sm text-slate-400 mt-1">{message}</p>
    </div>
  )
}
