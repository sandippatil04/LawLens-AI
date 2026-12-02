import { apiFetch } from './apiClient'
const KEY='lawlens_admin_read_notifications'
function readSet(){try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{return new Set()}}
function save(s){localStorage.setItem(KEY,JSON.stringify([...s]))}
export async function getNotifications(){const d=await apiFetch('/admin/notifications').then(r=>r.json());const read=readSet();return (d.items||[]).map(x=>({...x,read:read.has(x.id)}))}
export async function markAsRead(id){const s=readSet();s.add(id);save(s);return getNotifications()}
export async function markAllAsRead(){const d=await apiFetch('/admin/notifications').then(r=>r.json());const s=readSet();(d.items||[]).forEach(x=>s.add(x.id));save(s);return getNotifications()}
