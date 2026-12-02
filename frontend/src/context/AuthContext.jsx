
import { createContext, useContext, useEffect, useState } from 'react'
import { clearAuth, getStoredUser, login as apiLogin, signup as apiSignup } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser)

  useEffect(() => {
    const expired = () => setUser(null)
    window.addEventListener('lawlens-auth-expired', expired)
    return () => window.removeEventListener('lawlens-auth-expired', expired)
  }, [])

  const login = async (email, password) => {
    const data = await apiLogin(email, password); setUser({ user_id: data.user_id, email: data.email, name: data.name }); return data
  }
  const signup = async (name, email, password) => {
    const data = await apiSignup(name, email, password); setUser({ user_id: data.user_id, email: data.email, name: data.name }); return data
  }
  const logout = () => { clearAuth(); setUser(null) }

  return <AuthContext.Provider value={{ user, login, signup, logout }}>{children}</AuthContext.Provider>
}
export function useAuth() { return useContext(AuthContext) }
