import { apiFetch, setToken, clearToken } from './apiClient'
const SESSION_KEY = 'lawlens_admin_session'

export async function login(email, password) {
  const r = await apiFetch('/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  const data = await r.json()
  setToken(data.access_token)
  const session = { id: data.user_id, name: data.name, email: data.email, role: data.role, avatarInitials: (data.name || 'LA').split(' ').map(x => x[0]).slice(0,2).join('').toUpperCase() }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}
export function logout() { clearToken(); return Promise.resolve(true) }
export function getSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null') } catch { return null } }
