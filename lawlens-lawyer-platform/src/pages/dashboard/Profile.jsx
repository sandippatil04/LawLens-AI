import React, { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { updateProfile } from '../../services/api'
import Avatar from '../../components/common/Avatar'
import { Badge, VerifiedBadge } from '../../components/common/Badge'
import Button from '../../components/common/Button'
import { SPECIALIZATIONS, LANGUAGES } from '../../mockData/lawyers'
import { formatINR } from '../../utils/helpers'

const inputCls =
  'w-full bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-skyline-400/60 disabled:opacity-60'

function Chip({ label, active, onClick, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
        active
          ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
          : 'bg-navy-900/50 border-navy-700 text-slate-400 hover:border-navy-500'
      } disabled:opacity-60`}
    >
      {label}
    </button>
  )
}

export default function Profile() {
  const { lawyer, updateLawyer } = useAuth()
  const { showToast } = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(lawyer)

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }
  function toggleMulti(field, value) {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter((v) => v !== value) : [...f[field], value],
    }))
  }

  async function save() {
    try { const updated = await updateProfile({ full_name: form.name, phone: form.phone, city: form.city, bio: form.bio, experience_years: Number(form.experienceYears || 0), specialization: form.specializations.join(', '), consultation_fee: Number(form.feePerConsult || 0) }); updateLawyer({ name: updated.full_name, phone: updated.phone, city: updated.city, bio: updated.bio, experienceYears: updated.experience_years, specialization: updated.specialization, feePerConsult: updated.consultation_fee, specializations: updated.practice_areas || form.specializations }); setEditing(false); showToast('Profile updated successfully', 'success') } catch (err) { showToast(err.message || 'Update failed', 'error') }
  }
  function cancel() {
    setForm(lawyer)
    setEditing(false)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={lawyer.name} size="xl" online={lawyer.online} />
          <div>
            <h2 className="font-display font-bold text-xl text-white">{lawyer.name}</h2>
            <p className="text-sm text-slate-400 mt-0.5">{lawyer.city}</p>
            <div className="mt-2">{lawyer.verified && <VerifiedBadge />}</div>
          </div>
        </div>
        {!editing ? (
          <Button variant="secondary" onClick={() => setEditing(true)}>Edit Profile</Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={cancel}>Cancel</Button>
            <Button onClick={save}>Save Changes</Button>
          </div>
        )}
      </div>

      <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6 space-y-5">
        <h3 className="font-display font-semibold text-white">Basic information</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Full name</label>
            <input disabled={!editing} value={form.name} onChange={(e) => update('name', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">City</label>
            <input disabled={!editing} value={form.city} onChange={(e) => update('city', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
            <input disabled={!editing} value={form.email} onChange={(e) => update('email', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Phone</label>
            <input disabled={!editing} value={form.phone} onChange={(e) => update('phone', e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Bio</label>
          <textarea disabled={!editing} rows="3" value={form.bio} onChange={(e) => update('bio', e.target.value)} className={inputCls} />
        </div>
      </div>

      <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6 space-y-5">
        <h3 className="font-display font-semibold text-white">Practice details</h3>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">Specializations</label>
          <div className="flex flex-wrap gap-2">
            {SPECIALIZATIONS.map((s) => (
              <Chip key={s} label={s} disabled={!editing} active={form.specializations.includes(s)} onClick={() => toggleMulti('specializations', s)} />
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">Languages</label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <Chip key={l} label={l} disabled={!editing} active={form.languages.includes(l)} onClick={() => toggleMulti('languages', l)} />
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Years of experience</label>
            <input disabled={!editing} type="number" value={form.experienceYears} onChange={(e) => update('experienceYears', Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Consultation fee (₹)</label>
            <input disabled={!editing} type="number" value={form.feePerConsult} onChange={(e) => update('feePerConsult', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
        {!editing && (
          <p className="text-xs text-slate-500">Current fee shown to clients: {formatINR(form.feePerConsult)}</p>
        )}
      </div>

      <div className="bg-navy-800/60 border border-navy-700 rounded-xl2 p-6">
        <h3 className="font-display font-semibold text-white mb-4">Education</h3>
        <div className="space-y-3">
          {lawyer.education.map((e, i) => (
            <div key={i} className="flex justify-between text-sm">
              <div>
                <p className="text-slate-200 font-medium">{e.degree}</p>
                <p className="text-slate-500 text-xs">{e.institute}</p>
              </div>
              <span className="text-slate-500 text-xs">{e.year}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
