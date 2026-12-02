import { apiFetch } from './apiClient'
export async function getFeedback() { const d=await (await apiFetch('/admin/feedback')).json(); return (d.items||[]).map(f=>({ ...f, userName:f.user_name || f.email || 'User', submittedOn:f.created_at, feature:f.category || 'General', comment:f.comment || '' })) }
