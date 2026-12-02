import { useState } from 'react'
import {
  MapPin,
  Navigation,
  Shield,
  Landmark,
  Search,
  Loader2,
} from 'lucide-react'
import { directorySearch } from '../lib/api'

export default function FinderPage() {
  const [kind, setKind] = useState('police')
  const [location, setLocation] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const search = async () => {
    setLoading(true)
    setError('')

    try {
      setItems(
        (await directorySearch(kind, location || 'India')).items || []
      )
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const Icon = kind === 'police' ? Shield : Landmark

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 lg:px-6 lg:py-8">
      <div className="mb-6">
        <h1 className="section-title">Police Station</h1>

        <p className="mt-1 text-sm text-muted">
          Search live OpenStreetMap directory results through the backend.
          Verify official details before relying on them.
        </p>
      </div>

      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="select"
          >
            <option value="police">Police stations</option>
            {/* <option value="court">Courts</option> */}
          </select>

          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="input"
            placeholder="City, area or locality e.g. Nashik"
          />

          <button
            onClick={search}
            disabled={loading}
            className="btn-primary"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}

            Search
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {items.map((x) => (
          <div
            key={x.id}
            className="card-hover p-4"
          >
            <div className="flex gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
                <Icon className="h-5 w-5 text-accent" />
              </div>

              <div className="flex-1">
                <h3 className="text-sm font-semibold">
                  {x.name}
                </h3>

                <p className="mt-1 text-xs text-muted">
                  {x.address}
                </p>

                <a
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${x.latitude},${x.longitude}`}
                  className="btn-outline mt-3 inline-flex px-3 py-2 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Get Directions
                </a>
              </div>
            </div>
          </div>
        ))}

        {!loading && !items.length && (
          <div className="py-14 text-center text-sm text-muted">
            Search for a city or area to load real directory results.
          </div>
        )}
      </div>
    </div>
  )
}