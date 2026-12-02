import React,{useEffect,useState} from 'react'
import {StatCard} from '../../components/common/StatCard'
import {getEarnings} from '../../services/api'
import {formatINR} from '../../utils/helpers'
import {Badge} from '../../components/common/Badge'
import {useToast} from '../../context/ToastContext'

export default function Earnings(){
 const [data,setData]=useState(null); const {showToast}=useToast()
 const load=()=>getEarnings().then(setData).catch(e=>showToast(e.message,'error'))
 useEffect(()=>{load(); const t=setInterval(load,10000); return()=>clearInterval(t)},[])
 const rows=data?.transactions||[]
 return <div className="space-y-6">
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
   <StatCard label="Completed Earnings" value={formatINR(data?.gross_earnings||0)} accent/>
   <StatCard label="Paid Consultations" value={data?.completed_paid_consultations||0}/>
   <StatCard label="Upcoming Paid Value" value={formatINR(data?.pending_consultation_value||0)}/>
   <StatCard label="Payment Status" value="Live" sublabel="Based on verified payment records"/>
  </div>
  <div className="rounded-xl2 border border-navy-700 bg-navy-800/60 p-5">
   <div className="mb-4 flex items-center justify-between"><h3 className="font-display font-semibold text-white">Earnings & payment history</h3><span className="text-xs text-slate-500">Auto-refreshes</span></div>
   {!rows.length?<p className="text-sm text-slate-500">No consultation payment records yet.</p>:<div className="space-y-2">{rows.map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-700 py-3 last:border-0">
    <div><p className="text-sm font-medium text-slate-200">{r.client_name||'Client'}</p><p className="text-xs text-slate-500">{r.booking_date} · {r.service_type||r.status}</p></div>
    <div className="text-right"><p className="font-display font-semibold text-white">{formatINR(Number(r.amount||0))}</p><div className="mt-1 flex gap-1 justify-end"><Badge tone={r.payment_status==='paid'?'verified':'pending'}>{r.payment_status||'unpaid'}</Badge><Badge tone={r.status==='completed'?'verified':'accent'}>{r.status}</Badge></div></div>
   </div>)}</div>}
  </div>
  <div className="rounded-xl2 border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Consultation payments are recorded from the verified online payment gateway. Automatic lawyer bank payouts are not enabled yet; the earnings shown here are real paid consultation records, not simulated payout amounts.</div>
 </div>
}
