
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, Settings, LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ProfileMenu() {
  const { user, logout } = useAuth(); const [open,setOpen]=useState(false); const ref=useRef(null); const navigate=useNavigate()
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[])
  const initials=(user?.name||user?.email||'U').split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase()
  return <div ref={ref} className="relative">
    <button onClick={()=>setOpen(v=>!v)} className="flex items-center gap-2 rounded-xl border border-border bg-surface py-1 pl-1 pr-2.5"><div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-fg">{initials}</div><span className="hidden text-sm font-semibold md:inline">{(user?.name||'User').split(' ')[0]}</span><ChevronDown className="h-3.5 w-3.5 text-muted"/></button>
    {open&&<div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-border bg-surface p-1.5 shadow-pop z-50">
      <div className="border-b border-border-soft px-3 py-3"><p className="text-sm font-semibold">{user?.name||'User'}</p><p className="truncate text-xs text-muted">{user?.email}</p></div>
      <button onClick={()=>{setOpen(false);navigate('/profile')}} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-surface-2"><User className="h-4 w-4 text-muted"/>Profile</button>
      <button onClick={()=>{setOpen(false);navigate('/settings')}} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-surface-2"><Settings className="h-4 w-4 text-muted"/>Settings</button>
      <button onClick={()=>{logout();navigate('/login')}} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-danger hover:bg-danger-soft"><LogOut className="h-4 w-4"/>Logout</button>
    </div>}
  </div>
}
