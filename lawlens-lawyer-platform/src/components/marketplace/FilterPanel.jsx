import React from 'react'
import { SPECIALIZATIONS, LANGUAGES, CITIES } from '../../mockData/lawyers'

function CheckboxGroup({ title, options, selected, onChange }) {
  function toggle(opt) {
    onChange(selected.includes(opt) ? selected.filter((o) => o !== opt) : [...selected, opt])
  }
  return (
    <div>
      <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2.5">{title}</p>
      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 scrollbar-none">
        {options.map((opt) => (
          <label key={opt} className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer group">
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                selected.includes(opt)
                  ? 'bg-skyline-400 border-skyline-400'
                  : 'border-navy-500 group-hover:border-skyline-400/60'
              }`}
            >
              {selected.includes(opt) && (
                <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="#050B16" strokeWidth="3">
                  <path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <input type="checkbox" className="sr-only" checked={selected.includes(opt)} onChange={() => toggle(opt)} />
            {opt}
          </label>
        ))}
      </div>
    </div>
  )
}

export default function FilterPanel({ filters, setFilters, onReset }) {
  return (
    <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-5 space-y-6 sticky top-24">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-white text-sm">Filters</h3>
        <button onClick={onReset} className="text-xs text-skyline-300 hover:text-skyline-200 font-medium">
          Reset all
        </button>
      </div>

      <CheckboxGroup
        title="Specialization"
        options={SPECIALIZATIONS}
        selected={filters.specializations}
        onChange={(v) => setFilters((f) => ({ ...f, specializations: v }))}
      />

      <CheckboxGroup
        title="City"
        options={CITIES}
        selected={filters.cities}
        onChange={(v) => setFilters((f) => ({ ...f, cities: v }))}
      />

      <CheckboxGroup
        title="Language"
        options={LANGUAGES}
        selected={filters.languages}
        onChange={(v) => setFilters((f) => ({ ...f, languages: v }))}
      />

      <div>
        <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2.5">
          Min. experience: {filters.minExperience}+ yrs
        </p>
        <input
          type="range"
          min="0"
          max="20"
          value={filters.minExperience}
          onChange={(e) => setFilters((f) => ({ ...f, minExperience: Number(e.target.value) }))}
          className="w-full accent-skyline-400"
        />
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2.5">
          Max. fee: ₹{filters.maxFee}
        </p>
        <input
          type="range"
          min="500"
          max="3500"
          step="100"
          value={filters.maxFee}
          onChange={(e) => setFilters((f) => ({ ...f, maxFee: Number(e.target.value) }))}
          className="w-full accent-skyline-400"
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
        <span
          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
            filters.availableOnly ? 'bg-skyline-400 border-skyline-400' : 'border-navy-500'
          }`}
        >
          {filters.availableOnly && (
            <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="#050B16" strokeWidth="3">
              <path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <input
          type="checkbox"
          className="sr-only"
          checked={filters.availableOnly}
          onChange={(e) => setFilters((f) => ({ ...f, availableOnly: e.target.checked }))}
        />
        Available today only
      </label>
    </div>
  )
}
