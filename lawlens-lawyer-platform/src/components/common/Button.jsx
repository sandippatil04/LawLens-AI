import React from 'react'

const variants = {
  primary:
    'bg-gradient-to-r from-skyline-400 to-skyline-600 text-navy-950 font-semibold hover:brightness-110 shadow-glow',
  secondary:
    'bg-navy-800 text-white border border-navy-600 hover:border-skyline-400/50 hover:bg-navy-700',
  ghost: 'text-skyline-300 hover:bg-navy-800/60',
  danger: 'bg-red-500/10 text-red-300 border border-red-500/30 hover:bg-red-500/20',
  outline: 'border border-skyline-400/40 text-skyline-300 hover:bg-skyline-400/10',
}

const sizes = {
  sm: 'text-xs px-3 py-1.5 rounded-lg',
  md: 'text-sm px-4 py-2.5 rounded-xl',
  lg: 'text-base px-6 py-3 rounded-xl',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon,
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
