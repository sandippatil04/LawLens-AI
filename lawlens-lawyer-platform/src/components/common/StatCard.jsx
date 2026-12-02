import React from 'react'

export function StatCard({ label, value, sublabel, accent }) {
  return (
    <div className="bg-navy-800/70 border border-navy-700 rounded-xl2 p-5 hover:border-skyline-400/30 transition-colors">
      <p className="text-xs uppercase tracking-wide text-slate-400 font-medium">{label}</p>
      <p className={`font-display text-2xl font-bold mt-2 ${accent ? 'text-skyline-300' : 'text-white'}`}>
        {value}
      </p>
      {sublabel && <p className="text-xs text-slate-500 mt-1">{sublabel}</p>}
    </div>
  )
}

export function EmptyState({ icon = '📄', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="text-4xl mb-3 opacity-80">{icon}</div>
      <h4 className="font-display font-semibold text-white text-base mb-1">{title}</h4>
      {description && <p className="text-sm text-slate-400 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
