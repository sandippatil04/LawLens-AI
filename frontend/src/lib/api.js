
import { API_BASE } from '../config'

export function getToken() {
  return localStorage.getItem('lawlens_token')
}

export function setAuth(data) {
  localStorage.setItem('lawlens_token', data.access_token)
  localStorage.setItem('lawlens_user', JSON.stringify({
    user_id: data.user_id, email: data.email, name: data.name
  }))
}

export function clearAuth() {
  localStorage.removeItem('lawlens_token')
  localStorage.removeItem('lawlens_user')
}

export function getStoredUser() {
  try { return JSON.parse(localStorage.getItem('lawlens_user') || 'null') } catch { return null }
}

export async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(options.body instanceof FormData) && options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (response.status === 401) {
    clearAuth()
    window.dispatchEvent(new Event('lawlens-auth-expired'))
  }
  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try { const data = await response.json(); detail = data.detail || detail } catch {}
    throw new Error(detail)
  }
  return response
}

export async function login(email, password) {
  const r = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  const data = await r.json(); setAuth(data); return data
}

export async function signup(name, email, password) {
  const r = await request('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) })
  const data = await r.json(); setAuth(data); return data
}

export async function queryLegalAssistant(query, category, top_k = 5) {
  const r = await request('/query', { method: 'POST', body: JSON.stringify({ query, category, top_k }) })
  return r.json()
}

export async function getHistory() {
  const r = await request('/history')
  return r.json()
}

export async function analyzeContract(file) {
  const body = new FormData(); body.append('file', file)
  const r = await request('/analyze-contract', { method: 'POST', body })
  return r.json()
}

export async function compareContracts(fileA, fileB) {
  const body = new FormData(); body.append('file_a', fileA); body.append('file_b', fileB)
  const r = await request('/compare-contracts', { method: 'POST', body })
  return r.json()
}

export async function generateDocument(document_type, details, instructions) {
  const r = await request('/generate-document', {
    method: 'POST', body: JSON.stringify({ document_type, details, instructions })
  })
  return r.blob()
}

export async function downloadQAReport(payload) {
  const r = await request('/report/qa', { method: 'POST', body: JSON.stringify(payload) })
  return r.blob()
}

export async function directorySearch(kind, location) {
  const r = await request(`/directory/places?kind=${encodeURIComponent(kind)}&location=${encodeURIComponent(location || 'India')}`)
  return r.json()
}


export async function queryMultilingualAssistant(query, language, category, top_k = 5, speak = true, inputIsEnglish = false) {
  const r = await request('/multilingual/query', {
    method: 'POST',
    body: JSON.stringify({ query, language, category, top_k, speak, input_is_english: inputIsEnglish })
  })
  return r.json()
}

export async function speechToEnglish(file, language) {
  const body = new FormData()
  body.append('file', file)
  const r = await request(`/multilingual/speech-to-text?language=${encodeURIComponent(language)}`, {
    method: 'POST',
    body
  })
  return r.json()
}

export async function multilingualTTS(text, language) {
  const r = await request('/multilingual/tts', {
    method: 'POST',
    body: JSON.stringify({ text, language })
  })
  return r.json()
}


export async function createPaymentOrder(bookingId) {
  const r = await request(`/payments/orders?booking_id=${encodeURIComponent(bookingId)}`, { method: 'POST' })
  return r.json()
}

export async function verifyPayment(payload) {
  const r = await request('/payments/verify', { method: 'POST', body: JSON.stringify(payload) })
  return r.json()
}


export async function completeDemoPayment(bookingId) {
  const r = await request(`/payments/demo-complete?booking_id=${encodeURIComponent(bookingId)}`, { method: 'POST' })
  return r.json()
}

export async function getMyPayments() {
  const r = await request('/payments/mine')
  return r.json()
}

export async function getMyBookings() {
  const r = await request('/bookings/mine')
  return r.json()
}

export async function getLawyerMessages(lawyerId) {
  const r = await request(`/lawyers/${encodeURIComponent(lawyerId)}/messages`)
  return r.json()
}

export async function sendLawyerMessage(lawyerId, message) {
  const r = await request('/messages', { method: 'POST', body: JSON.stringify({ lawyer_id: lawyerId, message }) })
  return r.json()
}

export async function submitLawyerReview(payload) {
  const r = await request('/reviews', { method: 'POST', body: JSON.stringify(payload) })
  return r.json()
}


export async function sendAgentMessage(message, conversationId = null) {
  const r = await request('/agent', {
    method: 'POST',
    body: JSON.stringify({ message, conversation_id: conversationId }),
  })
  return r.json()
}
