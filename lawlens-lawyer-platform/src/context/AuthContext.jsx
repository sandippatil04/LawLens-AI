import React, { createContext, useContext, useEffect, useState } from 'react'
import { clearAuth, getAuthMeta, getProfile, login as apiLogin, register as apiRegister, updateLawyerStatus } from '../services/api'

const AuthContext = createContext(null)

function normalize(p, meta = {}) {
  return {
    id: p.id,
    name: p.full_name,
    email: meta.email,
    phone: p.phone || '',
    city: p.city || '',
    state: p.state || '',
    barCouncilId: p.bar_council_id,
    experienceYears: p.experience_years || 0,
    bio: p.bio || '',
    specialization: p.specialization || '',
    specializations: p.practice_areas || [],
    languages: p.languages || [],
    feePerConsult: p.consultation_fee || 0,
    verified: p.verification_status === 'verified',
    verificationStatus: p.verification_status,
    online: p.availability_status === 'online',
    education: p.education || [],
    documents: p.documents || [],
    services: p.services || [],
    availability: p.availability || [],
    rating: p.rating || 0,
    totalReviews: p.total_reviews || 0,
    lawyerId: p.id,
  }
}

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [lawyer, setLawyer] = useState(null)
  const [online, setOnline] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const boot = async () => {
      const meta = getAuthMeta()
      if (!meta) {
        if (active) setLoading(false)
        return
      }

      try {
        const profile = await getProfile()
        if (!active) return
        const normalized = normalize(profile, meta)
        setLawyer(normalized)
        setOnline(normalized.online)
        setIsAuthenticated(true)
      } catch {
        if (!active) return
        clearAuth()
        setLawyer(null)
        setIsAuthenticated(false)
      } finally {
        if (active) setLoading(false)
      }
    }

    boot()

    const expired = () => {
      if (!active) return
      setLawyer(null)
      setIsAuthenticated(false)
      setLoading(false)
    }
    window.addEventListener('lawyer-auth-expired', expired)

    return () => {
      active = false
      window.removeEventListener('lawyer-auth-expired', expired)
    }
  }, [])

  const login = async (email, password) => {
    const meta = await apiLogin(email, password)
    const profile = await getProfile()
    const normalized = normalize(profile, meta)
    setLawyer(normalized)
    setOnline(normalized.online)
    setIsAuthenticated(true)
    return normalized
  }

  const register = async (payload) => {
    const meta = await apiRegister(payload)
    const profile = await getProfile()
    const normalized = normalize(profile, meta)
    setLawyer(normalized)
    setOnline(normalized.online)
    setIsAuthenticated(true)
    return normalized
  }

  const logout = () => {
    clearAuth()
    setLawyer(null)
    setIsAuthenticated(false)
  }

  const toggleOnline = async () => { const next = online ? 'offline' : 'online'; const result = await updateLawyerStatus(next); setOnline(result.availability_status === 'online'); setLawyer(prev => prev ? {...prev, online: result.availability_status === 'online'} : prev) }
  const updateLawyer = (patch) => setLawyer(prev => (prev ? { ...prev, ...patch } : prev))

  return (
    <AuthContext.Provider value={{ isAuthenticated, loading, login, register, logout, lawyer, updateLawyer, online, toggleOnline }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
