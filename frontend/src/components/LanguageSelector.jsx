
import { useState, useRef, useEffect } from 'react'
import { Globe, Check, ChevronDown } from 'lucide-react'
import { languages } from '../config'

export default function LanguageSelector() {
  const [open,setOpen]=useState(false)
  const [selected,setSelected]=useState(()=>languages.find(x=>x.code===localStorage.getItem('lawlens_language'))||languages[0])
  const ref=useRef(null)
  useEffect(()=>{const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[])
  const choose=lang=>{
    setSelected(lang)
    localStorage.setItem('lawlens_language',lang.code)
    window.dispatchEvent(new CustomEvent('lawlens-language-changed',{detail:lang.code}))
    setOpen(false)
  }
  return <div ref={ref} className="relative">
    <button onClick={()=>setOpen(v=>!v)} className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-muted hover:text-text hover:bg-surface-2"><Globe className="h-4 w-4"/><span className="hidden sm:inline">{selected.label}</span><ChevronDown className="h-3.5 w-3.5"/></button>
    {open&&<div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-border bg-surface p-1.5 shadow-pop z-50">
      <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Response Language</p>
      {languages.map(lang=><button key={lang.code} onClick={()=>choose(lang)} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-surface-2"><span>{lang.label}</span>{selected.code===lang.code&&<Check className="h-4 w-4 text-accent"/>}</button>)}
    </div>}
  </div>
}
