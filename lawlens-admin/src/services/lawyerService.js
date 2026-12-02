import { apiFetch } from './apiClient'
function mapLawyer(l) {
  return { ...l, id:l.id, name:l.full_name, experienceYears:l.experience_years, barCouncilId:l.bar_council_id, fee:l.consultation_fee, rating:l.rating, consultsCompleted:l.total_reviews, status:l.verification_status === 'verified' ? 'Approved' : l.verification_status === 'rejected' ? 'Rejected' : l.verification_status === 'suspended' ? 'Suspended' : 'Pending', appliedOn:l.created_at, specialization:l.specialization || '—', documents:l.documents || [] }
}
export async function getLawyers() { const d=await (await apiFetch('/admin/lawyers')).json(); return (d.items||[]).map(mapLawyer) }
export async function getLawyerById(id) { const r=await apiFetch(`/lawyers/${id}`); return mapLawyer(await r.json()) }
export async function updateLawyerStatus(id, status) {
  const backend = {Approved:'verified',Rejected:'rejected',Suspended:'suspended',Pending:'pending'}[status] || status
  const r=await apiFetch(`/admin/lawyers/${id}/verification?status=${encodeURIComponent(backend)}`, {method:'PATCH'})
  await r.json()
  const all = await getLawyers()
  return all.find(x => x.id === id) || { id, status }
}
