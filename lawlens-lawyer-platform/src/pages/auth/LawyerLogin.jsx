import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import ThemeToggle from '../../components/common/ThemeToggle'

import LawLensLogo from '../../components/common/LawLensLogo'
export default function LawyerLogin() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [password, setPassword] = useState('')
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true)
    try { const lawyer = await login(email, password); showToast(`Welcome back, ${lawyer.name}`, 'success'); navigate('/dashboard') } catch (err) { setError(err.message || 'Unable to sign in') } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen relative bg-navy-950 bg-grid flex items-center justify-center px-5 py-10">
      <div className="absolute top-5 right-5 z-10"><ThemeToggle /></div>
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center mb-8">
          <LawLensLogo />
        </Link>

        <div className="bg-navy-800/70 border border-navy-700 rounded-xl2 p-8 shadow-card">
          <h1 className="font-display font-bold text-2xl text-text text-center">Lawyer Sign In</h1>
          <p className="text-sm text-slate-400 text-center mt-1.5">
            Access your consultations, bookings and earnings dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-skyline-400/60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-navy-900 border border-navy-600 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-skyline-400/60"
              />
            </div>
            {error && <p className="text-xs text-red-300 bg-red-950/30 border border-red-900 rounded-lg px-3 py-2">{error}</p>}
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-400">
                <input type="checkbox" className="accent-skyline-400" defaultChecked />
                Remember me
              </label>
              <button type="button" className="text-skyline-300 hover:text-skyline-200">
                Forgot password?
              </button>
            </div>
            <Button type="submit" disabled={loading} className="w-full" size="lg">{loading ? 'Signing In…' : 'Sign In'}</Button>
          </form>

          <p className="text-xs text-slate-500 text-center mt-3">
            Use the lawyer account created through the LawLens backend.
          </p>
        </div>

        <p className="text-sm text-slate-400 text-center mt-6">
          New to LawLens?{' '}
          <Link to="/register" className="text-skyline-300 font-medium hover:text-skyline-200">
            Register as a lawyer
          </Link>
        </p>
      </div>
    </div>
  )
}
