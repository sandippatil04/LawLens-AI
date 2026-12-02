import React from 'react'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM',
  '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM',
]

export function WorkingDaysPicker({ workingDays, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {DAYS.map((day) => (
        <button
          key={day}
          onClick={() =>
            onChange(workingDays.includes(day) ? workingDays.filter((d) => d !== day) : [...workingDays, day])
          }
          className={`w-14 h-14 rounded-xl border text-sm font-semibold transition-colors ${
            workingDays.includes(day)
              ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
              : 'bg-navy-900/50 border-navy-700 text-slate-500 hover:border-navy-500'
          }`}
        >
          {day}
        </button>
      ))}
    </div>
  )
}

export function SlotPicker({ selectedSlots, onChange }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
      {SLOTS.map((slot) => (
        <button
          key={slot}
          onClick={() =>
            onChange(selectedSlots.includes(slot) ? selectedSlots.filter((s) => s !== slot) : [...selectedSlots, slot])
          }
          className={`py-2.5 rounded-lg border text-xs font-medium transition-colors ${
            selectedSlots.includes(slot)
              ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
              : 'bg-navy-900/50 border-navy-700 text-slate-400 hover:border-navy-500'
          }`}
        >
          {slot}
        </button>
      ))}
    </div>
  )
}

export function MiniMonthCalendar({ blockedDates, onToggleDate, monthLabel, days }) {
  return (
    <div>
      <p className="text-sm font-semibold text-white mb-3">{monthLabel}</p>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-[11px] text-slate-500 font-medium py-1">
            {d}
          </div>
        ))}
        {days.map((day, i) =>
          day === null ? (
            <div key={i} />
          ) : (
            <button
              key={i}
              onClick={() => onToggleDate(day)}
              className={`aspect-square rounded-lg text-xs font-medium transition-colors ${
                blockedDates.includes(day)
                  ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                  : 'bg-navy-900/50 text-slate-300 border border-navy-700 hover:border-skyline-400/40'
              }`}
            >
              {day}
            </button>
          )
        )}
      </div>
      <p className="text-xs text-slate-500 mt-3">Click a date to mark it unavailable.</p>
    </div>
  )
}
