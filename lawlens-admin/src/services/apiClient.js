const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

export function getToken() { return localStorage.getItem('lawlens_admin_token') }
export function setToken(token) { localStorage.setItem('lawlens_admin_token', token) }
export function clearToken() { localStorage.removeItem('lawlens_admin_token'); sessionStorage.removeItem('lawlens_admin_session') }

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(options.body instanceof FormData) && options.body !== undefined) headers.set('Content-Type', 'application/json')
  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  if (res.status === 401) clearToken()
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try { const data = await res.json(); message = data.detail || message } catch {}
    throw new Error(message)
  }
  return res
}
