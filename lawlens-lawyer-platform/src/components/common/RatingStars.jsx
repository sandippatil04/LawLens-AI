import React from 'react'

export default function RatingStars({ rating = 0, count, size = 14 }) {
  const full = Math.round(rating)
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 20 20"
            fill={i <= full ? '#48BEFB' : 'none'}
            stroke={i <= full ? '#48BEFB' : '#3B4C6B'}
            strokeWidth="1.3"
          >
            <path d="M10 1.5l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.1 6.1-.6z" />
          </svg>
        ))}
      </span>
      <span className="text-sm font-semibold text-white">{rating}</span>
      {count !== undefined && <span className="text-xs text-slate-400">({count})</span>}
    </span>
  )
}
