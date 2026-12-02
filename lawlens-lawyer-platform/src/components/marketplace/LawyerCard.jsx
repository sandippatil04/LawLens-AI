import React from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../common/Avatar'
import { Badge, VerifiedBadge } from '../common/Badge'
import RatingStars from '../common/RatingStars'
import Button from '../common/Button'
import { formatINR } from '../../utils/helpers'

export default function LawyerCard({ lawyer }) {
  const navigate = useNavigate()

  return (
    <div className="group bg-navy-800/60 border border-navy-700 rounded-xl2 p-5 hover:border-skyline-400/40 hover:shadow-glow transition-all duration-200 flex flex-col">
      <div className="flex items-start gap-3">
        <Avatar name={lawyer.name} size="lg" online={lawyer.online} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-semibold text-white text-[15px] leading-tight truncate">
              {lawyer.name}
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">{lawyer.city} · {lawyer.experienceYears} yrs experience</p>
          <div className="mt-1.5">
            <RatingStars rating={lawyer.rating} count={lawyer.reviewCount} size={12} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-4">
        {lawyer.verified && <VerifiedBadge />}
        {lawyer.specializations.slice(0, 2).map((s) => (
          <Badge key={s} tone="default">{s}</Badge>
        ))}
      </div>

      <p className="text-xs text-slate-400 mt-3 line-clamp-2">{lawyer.tagline}</p>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {lawyer.languages.map((l) => (
          <span key={l} className="text-[11px] text-slate-400 bg-navy-900/60 px-2 py-0.5 rounded-md border border-navy-700">
            {l}
          </span>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-navy-700 flex items-center justify-between">
        <div>
          <p className="text-[11px] text-slate-500">Consultation fee</p>
          <p className="font-display font-semibold text-white text-sm">{formatINR(lawyer.feePerConsult)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-500">Next slot</p>
          <p className="text-xs font-medium text-skyline-300">{lawyer.nextSlot}</p>
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <Button variant="secondary" size="sm" className="flex-1" onClick={() => navigate(`/lawyers/${lawyer.id}`)}>
          View Profile
        </Button>
        <Button size="sm" className="flex-1" onClick={() => navigate(`/lawyers/${lawyer.id}?action=chat`)}>
          Chat Now
        </Button>
      </div>
    </div>
  )
}
