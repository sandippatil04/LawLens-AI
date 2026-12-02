import { useEffect, useMemo, useState } from 'react'
import { User, Calendar, Tag, CheckCircle2 } from 'lucide-react'
import SearchInput from '../components/common/SearchInput.jsx'
import FilterSelect from '../components/common/FilterSelect.jsx'
import Badge from '../components/common/Badge.jsx'
import Loading from '../components/common/Loading.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import Modal from '../components/common/Modal.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getComplaints, updateComplaint } from '../services/complaintService.js'

const PRIORITY_OPTIONS = [
  { value: 'all', label: 'All priorities' },
  { value: 'Critical', label: 'Critical' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
]

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Open', label: 'Open' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Closed', label: 'Closed' },
]

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Complaints() {
  const { showToast } = useToast()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getComplaints().then(setComplaints).catch((err) => console.error(err)).finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      const matchesSearch =
        c.subject.toLowerCase().includes(search.toLowerCase()) ||
        c.userName.toLowerCase().includes(search.toLowerCase())
      const matchesPriority = priorityFilter === 'all' || c.priority === priorityFilter
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter
      return matchesSearch && matchesPriority && matchesStatus
    })
  }, [complaints, search, priorityFilter, statusFilter])

  const openDetail = (complaint) => {
    setSelected(complaint)
    setNotes(complaint.resolutionNotes || '')
  }

  const handleSave = async (nextStatus) => {
    if (!selected) return
    setSaving(true)
    const updated = await updateComplaint(selected.id, { status: nextStatus, admin_notes: notes })
    setComplaints((prev) => prev.map((c) => (c.id === selected.id ? updated : c)))
    setSelected(updated)
    setSaving(false)
    showToast(`Complaint marked as ${nextStatus.toLowerCase()}.`, 'success')
  }

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Complaints</h2>
          <p className="text-sm text-slate-500 mt-0.5">{filtered.length} of {complaints.length} complaints</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search subject or user…" />
          <FilterSelect value={priorityFilter} onChange={setPriorityFilter} options={PRIORITY_OPTIONS} label="Filter by priority" />
          <FilterSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} label="Filter by status" />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-5"><Loading rows={6} /></div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No complaints match your filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-400 uppercase tracking-wide">
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium hidden md:table-cell">User</th>
                  <th className="px-5 py-3 font-medium hidden lg:table-cell">Category</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 max-w-xs">
                      <button onClick={() => openDetail(c)} className="text-left font-medium text-navy-900 hover:text-accent-600 transition-colors truncate block">
                        {c.subject}
                      </button>
                      <span className="text-xs text-slate-400">{formatDate(c.submittedOn)}</span>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell text-slate-600">{c.userName}</td>
                    <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{c.category}</td>
                    <td className="px-5 py-3.5"><Badge label={c.priority} /></td>
                    <td className="px-5 py-3.5"><Badge label={c.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => openDetail(c)}
                        className="text-xs font-medium text-accent-600 hover:text-accent-700 px-2.5 py-1.5 rounded-lg hover:bg-accent-50"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Complaint details" size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge label={selected.priority} />
              <Badge label={selected.status} />
              <Badge label={selected.category} tone="navy" />
            </div>

            <h3 className="font-display text-base font-semibold text-navy-900">{selected.subject}</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <User className="h-4 w-4 text-slate-400" /> {selected.userName}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="h-4 w-4 text-slate-400" /> Submitted {formatDate(selected.submittedOn)}
              </div>
              <div className="flex items-center gap-2 text-slate-600 sm:col-span-2">
                <Tag className="h-4 w-4 text-slate-400" /> {selected.category}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1.5">Complaint details</p>
              <p className="text-sm text-navy-700 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl px-4 py-3.5">
                {selected.details}
              </p>
            </div>

            <div>
              <label htmlFor="resolutionNotes" className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1.5 block">
                Resolution notes
              </label>
              <textarea
                id="resolutionNotes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add internal notes about how this complaint was investigated or resolved…"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-accent-400 resize-none"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => handleSave('In Review')}
                disabled={saving}
                className="text-sm font-medium text-navy-700 border border-slate-200 hover:bg-slate-50 rounded-lg px-4 py-2 disabled:opacity-50"
              >
                Mark In Review
              </button>
              <button
                onClick={() => handleSave('Resolved')}
                disabled={saving}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg px-4 py-2 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" /> {saving ? 'Saving…' : 'Mark Resolved'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
