const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
export const getToken = () => localStorage.getItem('lawlens_lawyer_token')
export const setAuth = (data) => { localStorage.setItem('lawlens_lawyer_token', data.access_token); localStorage.setItem('lawlens_lawyer_meta', JSON.stringify(data)) }
export const clearAuth = () => { localStorage.removeItem('lawlens_lawyer_token'); localStorage.removeItem('lawlens_lawyer_meta') }
export const getAuthMeta = () => { try { return JSON.parse(localStorage.getItem('lawlens_lawyer_meta') || 'null') } catch { return null } }
export async function request(path, options={}) { const headers=new Headers(options.headers||{}); const token=getToken(); if(token) headers.set('Authorization',`Bearer ${token}`); if(!(options.body instanceof FormData)&&options.body!==undefined) headers.set('Content-Type','application/json'); const r=await fetch(`${API_BASE}${path}`,{...options,headers}); if(r.status===401){clearAuth(); window.dispatchEvent(new Event('lawyer-auth-expired'))}; if(!r.ok){let msg=`Request failed (${r.status})`; try{const d=await r.json();msg=d.detail||msg}catch{}; throw new Error(msg)} return r }
export async function login(email,password){const d=await (await request('/lawyers/login',{method:'POST',body:JSON.stringify({email,password})})).json();setAuth(d);return d}
export async function register(payload){const d=await (await request('/lawyers/register',{method:'POST',body:JSON.stringify(payload)})).json();setAuth(d);return d}
export async function getProfile(){return (await request('/lawyers/me')).json()}
export async function updateProfile(payload){return (await request('/lawyers/me',{method:'PATCH',body:JSON.stringify(payload)})).json()}
export async function addEducation(payload){return (await request('/lawyers/me/education',{method:'POST',body:JSON.stringify(payload)})).json()}
export async function addPracticeArea(value){return (await request('/lawyers/me/practice-areas',{method:'POST',body:JSON.stringify({value})})).json()}
export async function addLanguage(value){return (await request('/lawyers/me/languages',{method:'POST',body:JSON.stringify({value})})).json()}
export async function addService(payload){return (await request('/lawyers/me/services',{method:'POST',body:JSON.stringify(payload)})).json()}
export async function addAvailability(payload){return (await request('/lawyers/me/availability',{method:'POST',body:JSON.stringify(payload)})).json()}
export async function uploadDocument(file,documentType){const body=new FormData();body.append('file',file);return (await request(`/lawyers/me/documents?document_type=${encodeURIComponent(documentType)}`,{method:'POST',body})).json()}
export async function getBookings(){return (await request('/lawyers/me/bookings')).json()}
export async function updateBooking(id,status){return (await request(`/bookings/${id}`,{method:'PATCH',body:JSON.stringify({status})})).json()}
export async function getReviews(lawyerId){return (await request(`/lawyers/${lawyerId}/reviews`)).json()}
export async function getMessages(userId){return (await request(`/lawyers/me/messages/${userId}`)).json()}
export async function replyMessage(userId,message){return (await request('/lawyers/me/messages/reply',{method:'POST',body:JSON.stringify({user_id:userId,message})})).json()}
export async function searchLawyers(params={}){const q=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=='')q.set(k,v)});return (await request(`/lawyers/search?${q}`)).json()}

export async function getEarnings(){return (await request('/lawyers/me/earnings')).json()}

export async function updateLawyerStatus(status){return (await request('/lawyers/me/status',{method:'POST',body:JSON.stringify({availability_status:status})})).json()}
export async function getSettings(){return (await request('/lawyers/me/settings')).json()}
export async function updateSettings(payload){return (await request('/lawyers/me/settings',{method:'PATCH',body:JSON.stringify(payload)})).json()}
export async function getNotifications(){return (await request('/lawyers/me/notifications')).json()}
