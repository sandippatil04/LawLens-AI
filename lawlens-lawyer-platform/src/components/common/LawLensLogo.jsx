export default function LawLensLogo({ compact = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span className={`${compact ? 'h-9 w-9' : 'h-10 w-10'} flex items-center justify-center rounded-xl bg-accent shadow-soft shrink-0`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`${compact ? 'h-5 w-5' : 'h-5 w-5'} text-accent-fg`} aria-hidden="true">
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M6 7 3.5 13a3 3 0 0 0 5 0L6 7Z" />
          <path d="M18 7 15.5 13a3 3 0 0 0 5 0L18 7Z" />
          <path d="M8 21h8" />
        </svg>
      </span>
      <div className="leading-tight">
        <p className="font-display font-bold text-lg tracking-tight text-text">LawLens <span className="text-accent">AI</span></p>
        {!compact && <p className="text-xs text-muted">Clarity in every clause</p>}
      </div>
    </div>
  )
}
