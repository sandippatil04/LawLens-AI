import { apiFetch } from './apiClient'
export async function getDashboardStats() {
  const d=await apiFetch('/admin/dashboard').then(r=>r.json())
  return { totalUsers:d.users, activeUsers:d.active_users, totalLawyers:d.lawyers, pendingLawyers:d.pending_lawyers, openComplaints:d.open_complaints, totalComplaints:d.total_complaints, avgRating:d.avg_rating ? Number(d.avg_rating).toFixed(1) : '—', totalQueries:d.total_queries, documentsGenerated:d.documents_generated, contractsAnalyzed:d.contracts_analyzed }
}
export async function getQueryVolumeSeries() { const d=await apiFetch('/admin/dashboard/series?days=7').then(r=>r.json()); return d.daily||[] }
export async function getUserGrowthSeries() { const d=await apiFetch('/admin/dashboard/series?days=31').then(r=>r.json()); return (d.daily||[]).filter((x,i)=>i%5===0 || i===d.daily.length-1).map(x=>({month:x.day,users:x.users||0})) }
export async function getComplaintBreakdown() { const d=await apiFetch('/admin/complaints').then(r=>r.json()); const counts={}; (d.items||[]).forEach(x=>{const k=x.category||'Other';counts[k]=(counts[k]||0)+1}); return Object.entries(counts).map(([name,value])=>({name,value})) }
