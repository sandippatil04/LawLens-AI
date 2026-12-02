import { useEffect, useState } from 'react'
import { MessageSquare, FileText, FileSearch, Flag } from 'lucide-react'
import Badge from '../components/common/Badge.jsx'
import Loading from '../components/common/Loading.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import { getAiQueries, getGeneratedDocuments, getContractAnalyses } from '../services/activityService.js'

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const TABS = [
  { id: 'queries', label: 'AI queries', icon: MessageSquare },
  { id: 'documents', label: 'Generated documents', icon: FileText },
  { id: 'contracts', label: 'Contract analysis', icon: FileSearch },
]

export default function LegalActivity() {
  const [tab, setTab] = useState('queries')
  const [queries, setQueries] = useState([])
  const [documents, setDocuments] = useState([])
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getAiQueries(), getGeneratedDocuments(), getContractAnalyses()])
      .then(([q, d, c]) => { setQueries(q); setDocuments(d); setContracts(c) })
      .catch((err) => console.error('Legal activity load failed:', err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-5">

      <div>
        <h2 className="font-display text-xl font-semibold text-navy-900">Legal activity</h2>
        <p className="text-sm text-slate-500 mt-0.5">Monitor AI assistant usage across the platform</p>
      </div>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${
              tab === t.id ? 'border-accent-500 text-accent-600' : 'border-transparent text-slate-500 hover:text-navy-700'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading rows={6} />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
          {tab === 'queries' && (
            queries.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-400 uppercase tracking-wide">
                      <th className="px-5 py-3 font-medium">Query</th>
                      <th className="px-5 py-3 font-medium hidden md:table-cell">User</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Category</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Response time</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queries.map((q) => (
                      <tr key={q.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 max-w-sm">
                          <p className="text-navy-900 truncate">{q.query}</p>
                          {q.flagged && (
                            <span className="inline-flex items-center gap-1 text-xs text-amber-600 mt-1">
                              <Flag className="h-3 w-3" /> Flagged for review
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 hidden md:table-cell text-slate-600">{q.userName}</td>
                        <td className="px-5 py-3.5 hidden lg:table-cell"><Badge label={q.category} tone="sky" /></td>
                        <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{q.responseTimeMs} ms</td>
                        <td className="px-5 py-3.5 text-slate-600">{formatDate(q.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {tab === 'documents' && (
            documents.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-400 uppercase tracking-wide">
                      <th className="px-5 py-3 font-medium">Document type</th>
                      <th className="px-5 py-3 font-medium hidden md:table-cell">User</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Pages</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Generated on</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((d) => (
                      <tr key={d.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 text-navy-900 font-medium">{d.documentType}</td>
                        <td className="px-5 py-3.5 hidden md:table-cell text-slate-600">{d.userName}</td>
                        <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{d.pages}</td>
                        <td className="px-5 py-3.5"><Badge label={d.status} /></td>
                        <td className="px-5 py-3.5 text-slate-600">{formatDate(d.generatedOn)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {tab === 'contracts' && (
            contracts.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-400 uppercase tracking-wide">
                      <th className="px-5 py-3 font-medium">File</th>
                      <th className="px-5 py-3 font-medium hidden md:table-cell">User</th>
                      <th className="px-5 py-3 font-medium">Risk level</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Clauses flagged</th>
                      <th className="px-5 py-3 font-medium">Analyzed on</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contracts.map((c) => (
                      <tr key={c.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 text-navy-900 font-medium">{c.fileName}</td>
                        <td className="px-5 py-3.5 hidden md:table-cell text-slate-600">{c.userName}</td>
                        <td className="px-5 py-3.5"><Badge label={c.riskLevel} /></td>
                        <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{c.clausesFlagged}</td>
                        <td className="px-5 py-3.5 text-slate-600">{formatDate(c.analyzedOn)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
