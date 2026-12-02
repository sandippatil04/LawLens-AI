import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button'
import { SPECIALIZATIONS, LANGUAGES, CITIES } from '../../mockData/lawyers'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import ThemeToggle from '../../components/common/ThemeToggle'
import { uploadDocument, addEducation } from '../../services/api'

import LawLensLogo from '../../components/common/LawLensLogo'
const STEPS = ['Personal Details', 'Bar & Qualifications', 'Practice Details', 'Verification']

const initialForm = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  city: '',
  barCouncilId: '',
  degree: '',
  institute: '',
  graduationYear: '',
  specializations: [],
  experienceYears: '',
  languages: [],
  fee: '',
  bio: '',
  documents: [],
}

function Field({ label, children }) {
  return (
    <div>
      <div className="absolute top-5 right-5 z-10"><ThemeToggle /></div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

const inputCls =
  'w-full bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-skyline-400/60'

function Chip({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
        active
          ? 'bg-skyline-400/15 border-skyline-400/40 text-skyline-300'
          : 'bg-navy-900/50 border-navy-700 text-slate-400 hover:border-navy-500'
      }`}
    >
      {label}
    </button>
  )
}

export default function LawyerRegister() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(initialForm)
  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function toggleMulti(field, value) {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter((v) => v !== value) : [...f[field], value],
    }))
  }

  function handleFileAdd(e) {
    const files = Array.from(e.target.files || []).map((file) => ({ name: file.name, file, id: Date.now() + Math.random() }))
    setForm((f) => ({ ...f, documents: [...f.documents, ...files] }))
  }

  function removeFile(id) {
    setForm((f) => ({ ...f, documents: f.documents.filter((d) => d.id !== id) }))
  }

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1)
  }
  function back() {
    if (step > 0) setStep(step - 1)
  }

  async function submit(e) {
    e.preventDefault()
    try {
      const lawyer = await register({ full_name: form.fullName, email: form.email, password: form.password || 'Lawyer@123', phone: form.phone, bar_council_id: form.barCouncilId, experience_years: Number(form.experienceYears || 0), bio: form.bio, specialization: form.specializations.join(', '), city: form.city, consultation_fee: Number(form.fee || 0), languages: form.languages, practice_areas: form.specializations })
      if (form.degree) await addEducation({ degree: form.degree, university: form.institute, year: form.graduationYear })
      for (const doc of form.documents) { if (doc.file) await uploadDocument(doc.file, 'verification') }
      showToast(`Application submitted for ${lawyer.name}. Your profile is pending verification.`, 'success')
      navigate('/dashboard')
    } catch (err) { showToast(err.message || 'Registration failed', 'error') }
  }

  return (
    <div className="min-h-screen relative bg-navy-950 bg-grid py-10 px-5">
      <div className="absolute top-5 right-5 z-10"><ThemeToggle /></div>
      <div className="max-w-2xl mx-auto">
        <Link to="/" className="flex items-center justify-center mb-8">
          <LawLensLogo />
        </Link>

        <div className="flex items-center justify-between mb-8">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1 flex items-center">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-colors ${
                    i < step
                      ? 'bg-skyline-400 border-skyline-400 text-navy-950'
                      : i === step
                      ? 'border-skyline-400 text-skyline-300'
                      : 'border-navy-600 text-slate-500'
                  }`}
                >
                  {i < step ? '✓' : i + 1}
                </div>
                <span className={`text-[10px] mt-1.5 text-center ${i === step ? 'text-skyline-300' : 'text-slate-500'}`}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 -mt-4 ${i < step ? 'bg-skyline-400' : 'bg-navy-700'}`} />
              )}
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="bg-navy-800/70 border border-navy-700 rounded-xl2 p-8 shadow-card space-y-5">
          {step === 0 && (
            <>
              <h2 className="font-display font-semibold text-white text-lg mb-1">Personal details</h2>
              <p className="text-xs text-slate-500 mb-4">Tell us a bit about yourself.</p>
              <Field label="Full name">
                <input required value={form.fullName} onChange={(e) => update('fullName', e.target.value)} className={inputCls} placeholder="Adv. Your Name" />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Email address">
                  <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className={inputCls} placeholder="you@example.com" />
                </Field>
                <Field label="Phone number">
                  <input required value={form.phone} onChange={(e) => update('phone', e.target.value)} className={inputCls} placeholder="+91 98765 43210" />
                </Field>
              </div>
              <Field label="Password">
                <input required minLength="6" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} className={inputCls} placeholder="Create a password" />
              </Field>
              <Field label="City">
                <select required value={form.city} onChange={(e) => update('city', e.target.value)} className={inputCls}>
                  <option value="">Select city</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="font-display font-semibold text-white text-lg mb-1">Bar Council & qualifications</h2>
              <p className="text-xs text-slate-500 mb-4">Your enrollment and academic background.</p>
              <Field label="Bar Council ID">
                <input required value={form.barCouncilId} onChange={(e) => update('barCouncilId', e.target.value)} className={inputCls} placeholder="MH/1234/2015" />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Highest degree">
                  <input required value={form.degree} onChange={(e) => update('degree', e.target.value)} className={inputCls} placeholder="LL.M." />
                </Field>
                <Field label="Graduation year">
                  <input required value={form.graduationYear} onChange={(e) => update('graduationYear', e.target.value)} className={inputCls} placeholder="2015" />
                </Field>
              </div>
              <Field label="Institute">
                <input required value={form.institute} onChange={(e) => update('institute', e.target.value)} className={inputCls} placeholder="Government Law College" />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display font-semibold text-white text-lg mb-1">Practice details</h2>
              <p className="text-xs text-slate-500 mb-4">Help clients find you for the right kind of case.</p>
              <Field label="Specializations (choose up to 3)">
                <div className="flex flex-wrap gap-2">
                  {SPECIALIZATIONS.map((s) => (
                    <Chip key={s} label={s} active={form.specializations.includes(s)} onClick={() => toggleMulti('specializations', s)} />
                  ))}
                </div>
              </Field>
              <Field label="Languages spoken">
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((l) => (
                    <Chip key={l} label={l} active={form.languages.includes(l)} onClick={() => toggleMulti('languages', l)} />
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Years of experience">
                  <input required type="number" min="0" value={form.experienceYears} onChange={(e) => update('experienceYears', e.target.value)} className={inputCls} placeholder="8" />
                </Field>
                <Field label="Consultation fee (₹)">
                  <input required type="number" min="0" value={form.fee} onChange={(e) => update('fee', e.target.value)} className={inputCls} placeholder="1500" />
                </Field>
              </div>
              <Field label="Short professional bio">
                <textarea rows="3" value={form.bio} onChange={(e) => update('bio', e.target.value)} className={inputCls} placeholder="Tell clients about your practice..." />
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="font-display font-semibold text-white text-lg mb-1">Verification documents</h2>
              <p className="text-xs text-slate-500 mb-4">
                Upload your Bar Council certificate and ID proof. Documents are uploaded securely to the LawLens backend for admin verification.
              </p>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-navy-600 rounded-xl2 py-10 cursor-pointer hover:border-skyline-400/50 transition-colors">
                <span className="text-2xl">📤</span>
                <span className="text-sm text-slate-300 font-medium">Click to upload documents</span>
                <span className="text-xs text-slate-500">PDF, JPG or PNG — max 10MB each</span>
                <input type="file" multiple className="hidden" onChange={handleFileAdd} />
              </label>
              {form.documents.length > 0 && (
                <div className="space-y-2 mt-4">
                  {form.documents.map((d) => (
                    <div key={d.id} className="flex items-center justify-between bg-navy-900/60 border border-navy-700 rounded-lg px-4 py-2.5 text-sm">
                      <span className="text-slate-300 truncate">📄 {d.name}</span>
                      <button type="button" onClick={() => removeFile(d.id)} className="text-red-300 text-xs hover:text-red-200">
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-2 mt-4">
                Your profile will remain Pending until an admin verifies your documents.
              </p>
            </>
          )}

          <div className="flex justify-between pt-3">
            {step > 0 ? (
              <Button type="button" variant="secondary" onClick={back}>Back</Button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={next}>Continue</Button>
            ) : (
              <Button type="submit">Submit Application</Button>
            )}
          </div>
        </form>

        <p className="text-sm text-slate-400 text-center mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-skyline-300 font-medium hover:text-skyline-200">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
