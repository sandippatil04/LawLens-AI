
import { useState } from 'react'
import { Upload, FileText, ShieldAlert, HelpCircle, CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react'
import { analyzeContract } from '../lib/api'

const riskConfig={low:{badge:'badge-success',icon:CheckCircle2,label:'Low Risk'},medium:{badge:'badge-warning',icon:AlertTriangle,label:'Medium Risk'},high:{badge:'badge-danger',icon:XCircle,label:'High Risk'}}

export default function DocumentAnalysisPage(){
 const [file,setFile]=useState(null),[stage,setStage]=useState('upload'),[data,setData]=useState(null),[error,setError]=useState('')
 const run=async()=>{if(!file)return;setError('');setStage('analyzing');try{setData(await analyzeContract(file));setStage('results')}catch(e){setError(e.message);setStage('upload')}}
 if(stage==='analyzing')return <div className="mx-auto max-w-4xl px-4 py-16 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div><h2 className="mt-4 font-serif text-xl font-semibold">Analyzing your document…</h2><p className="mt-1 text-sm text-muted">LawLens is extracting the PDF and analyzing its clauses.</p></div>
 return <div className="mx-auto max-w-4xl px-4 py-6 lg:px-6 lg:py-8">
  <div className="mb-6"><h1 className="section-title">Document Analysis</h1><p className="mt-1 text-sm text-muted">Upload a PDF and get a plain-language analysis from the backend AI service.</p></div>
  {stage==='upload'&&<div className="card p-6"><label className="flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface-2/40 text-center hover:border-accent"><Upload className="h-8 w-8 text-muted"/><p className="mt-3 text-sm font-semibold">{file?file.name:'Choose a PDF contract or legal document'}</p><p className="mt-1 text-xs text-muted">PDF only · maximum 10 MB</p><input type="file" accept=".pdf,application/pdf" className="hidden" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>{error&&<p className="mt-3 text-sm text-danger">{error}</p>}<button disabled={!file} onClick={run} className="btn-primary mt-4 w-full">Analyze Document</button></div>}
  {stage==='results'&&data&&<div className="space-y-4">
   <div className="card p-5"><div className="flex items-start gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft"><FileText className="h-5 w-5 text-accent"/></div><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Document Type</p><h2 className="font-serif text-lg font-semibold">{data.document_type}</h2></div></div><p className="mt-4 text-sm leading-6 text-muted">{data.summary}</p></div>
   <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Key Clauses</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{data.key_clauses.map((c,i)=>{const cfg=riskConfig[c.risk_level]||riskConfig.medium;const Icon=cfg.icon;return <div key={i} className="rounded-xl border border-border p-4"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{c.title}</h3><span className={cfg.badge}><Icon className="h-3 w-3"/>{cfg.label}</span></div><p className="mt-2 text-sm leading-6 text-muted">{c.explanation}</p></div>})}</div></div>
   <div className="card p-5"><div className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-danger"/><h2 className="font-serif text-lg font-semibold">Items to Review</h2></div>{data.red_flags.length?<ul className="mt-3 space-y-2">{data.red_flags.map((x,i)=><li key={i} className="rounded-lg bg-danger-soft p-3 text-sm text-danger">{x}</li>)}</ul>:<p className="mt-3 text-sm text-muted">No specific red flags were identified by the analysis.</p>}</div>
   <div className="card p-5"><div className="flex items-center gap-2"><HelpCircle className="h-5 w-5 text-accent"/><h2 className="font-serif text-lg font-semibold">Questions to Ask</h2></div><ol className="mt-3 space-y-2">{data.recommended_questions.map((x,i)=><li key={i} className="text-sm text-muted"><span className="mr-2 font-semibold text-accent">{i+1}.</span>{x}</li>)}</ol></div>
   <button onClick={()=>{setFile(null);setData(null);setStage('upload')}} className="btn-outline w-full">Analyze Another Document</button>
  </div>}
 </div>
}
