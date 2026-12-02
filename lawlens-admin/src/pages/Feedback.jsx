import { useEffect, useMemo, useState } from 'react'
import SearchInput from '../components/common/SearchInput.jsx'
import FilterSelect from '../components/common/FilterSelect.jsx'
import StarRating from '../components/common/StarRating.jsx'
import Badge from '../components/common/Badge.jsx'
import Loading from '../components/common/Loading.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import { getFeedback } from '../services/feedbackService.js'

const FEATURE_OPTIONS = [
  { value: 'all', label: 'All features' },
  { value: 'AI Chat', label: 'AI Chat' },
  { value: 'Document Generation', label: 'Document Generation' },
  { value: 'Contract Analysis', label: 'Contract Analysis' },
  { value: 'Lawyer Booking', label: 'Lawyer Booking' },
  { value: 'Mobile App', label: 'Mobile App' },
]

const RATING_OPTIONS = [
  { value: 'all', label: 'All ratings' },
  { value: '5', label: '5 stars' },
  { value: '4', label: '4 stars' },
  { value: '3', label: '3 stars' },
  { value: '2', label: '2 stars' },
  { value: '1', label: '1 star' },
]

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Feedback() {
  const [feedback, setFeedback] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [featureFilter, setFeatureFilter] = useState('all')
  const [ratingFilter, setRatingFilter] = useState('all')

  useEffect(() => {
    getFeedback().then(setFeedback).catch((err) => console.error(err)).finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return feedback.filter((f) => {
      const matchesSearch =
        f.comment.toLowerCase().includes(search.toLowerCase()) ||
        f.userName.toLowerCase().includes(search.toLowerCase())
      const matchesFeature = featureFilter === 'all' || f.feature === featureFilter
      const matchesRating = ratingFilter === 'all' || String(f.rating) === ratingFilter
      return matchesSearch && matchesFeature && matchesRating
    })
  }, [feedback, search, featureFilter, ratingFilter])

  const avgRating = feedback.length
    ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
    : '—'

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Feedback</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {filtered.length} of {feedback.length} reviews · average {avgRating} / 5
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search comment or user…" />
          <FilterSelect value={featureFilter} onChange={setFeatureFilter} options={FEATURE_OPTIONS} label="Filter by feature" />
          <FilterSelect value={ratingFilter} onChange={setRatingFilter} options={RATING_OPTIONS} label="Filter by rating" />
        </div>
      </div>

      {loading ? (
        <Loading rows={5} />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-card">
          <EmptyState title="No feedback matches your filters" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((f) => (
            <div key={f.id} className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-navy-900 text-sm">{f.userName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDate(f.submittedOn)}</p>
                </div>
                <StarRating rating={f.rating} />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{f.comment}</p>
              <div>
                <Badge label={f.feature} tone="sky" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
