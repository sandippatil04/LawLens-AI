import React from 'react'
import { initials, avatarGradient } from '../../utils/helpers'

export default function Avatar({ name, size = 'md', online }) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  }
  return (
    <div className="relative inline-block shrink-0">
      <div
        className={`${sizes[size]} rounded-full bg-gradient-to-br ${avatarGradient(
          name
        )} flex items-center justify-center font-display font-semibold text-white ring-1 ring-white/10`}
      >
        {initials(name)}
      </div>
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-navy-900 ${
            online ? 'bg-emerald-400' : 'bg-navy-500'
          }`}
        />
      )}
    </div>
  )
}
