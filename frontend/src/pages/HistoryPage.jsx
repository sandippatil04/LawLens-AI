
import { useEffect, useMemo, useState } from 'react'
import { Search, MessageSquare, Calendar, Loader2 } from 'lucide-react'
import { getHistory } from '../lib/api'
import { categories } from '../config'

export default function HistoryPage(){
 const [items,setItems]=useState([]),[search,setSearch]=useState(''),[filter,setFilter]=useState('All'),[loading,setLoading]=useState(true),[error,setError]=useState('')
useEffect(() => {
  let cancelled = false

  const loadHistory = async () => {
    try {
      const data = await getHistory()

      if (!cancelled) {
        setItems(data.items || [])
      }
    } catch (e) {
      if (!cancelled) {
        setError(e.message)
      }
    } finally {
      if (!cancelled) {
        setLoading(false)
      }
    }
  }

  loadHistory()

  return () => {
    cancelled = true
  }
}, [])
 const labels=Object.fromEntries(categories.map(c=>[c.id,c.label]))
 const filtered=useMemo(()=>items.filter(i=>(filter==='All'||labels[i.category]===filter)&&(i.query.toLowerCase().includes(search.toLowerCase())||i.response.toLowerCase().includes(search.toLowerCase()))),[items,search,filter])
 return <div className="mx-auto max-w-4xl px-4 py-6 lg:px-6 lg:py-8"><div className="mb-6"><h1 className="section-title">History</h1><p className="mt-1 text-sm text-muted">Your saved consultations from the backend database.</p></div><div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5"><Search className="h-4 w-4 text-muted"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search conversations…" className="flex-1 bg-transparent text-sm focus:outline-none"/></div><div className="mb-4 flex gap-1.5 overflow-x-auto">{['All',...categories.map(c=>c.label)].map(x=><button key={x} onClick={()=>setFilter(x)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${filter===x?'bg-accent text-accent-fg':'border border-border bg-surface text-muted'}`}>{x}</button>)}</div>{loading?<div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-accent"/></div>:error?<p className="text-sm text-danger">{error}</p>:<div className="space-y-2">{filtered.map(item=><div key={item.id} className="card-hover p-4"><div className="flex gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft"><MessageSquare className="h-5 w-5 text-accent"/></div><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold">{item.query}</h3><p className="mt-1 text-sm text-muted line-clamp-3 whitespace-pre-wrap">{item.response}</p><div className="mt-2 flex items-center gap-2 text-xs text-muted"><span className="badge-accent">{labels[item.category]||item.category}</span><span className="flex items-center gap-1"><Calendar className="h-3 w-3"/>{new Date(item.created_at).toLocaleString()}</span></div></div></div></div>)}{!filtered.length&&<div className="py-16 text-center text-sm text-muted">No conversations found.</div>}</div>}</div>
}
