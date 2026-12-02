export default function StatCard({ label, value, icon: Icon, trend, trendLabel, accent = 'accent' }) {
  const accentClasses = {
    accent: 'bg-accent-500/10 text-accent-600',
    emerald: 'bg-emerald-500/10 text-emerald-600',
    amber: 'bg-amber-500/10 text-amber-600',
    rose: 'bg-rose-500/10 text-rose-600',
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        {Icon && (
          <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${accentClasses[accent]}`}>
            <Icon className="h-4.5 w-4.5" />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between">
        <p className="text-2xl font-bold text-navy-900">{value}</p>
        {trend && (
          <span className={`text-xs font-medium ${trend.startsWith('-') ? 'text-rose-500' : 'text-emerald-500'}`}>
            {trend} {trendLabel && <span className="text-slate-400 font-normal">{trendLabel}</span>}
          </span>
        )}
      </div>
    </div>
  )
}
