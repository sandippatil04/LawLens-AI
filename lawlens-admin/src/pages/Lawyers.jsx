import { useEffect, useMemo, useState } from 'react'
import { FileText, MapPin, Briefcase, Star, CheckCircle2, XCircle, ShieldOff, BadgeCheck } from 'lucide-react'
import SearchInput from '../components/common/SearchInput.jsx'
import FilterSelect from '../components/common/FilterSelect.jsx'
import Badge from '../components/common/Badge.jsx'
import Loading from '../components/common/Loading.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import Modal from '../components/common/Modal.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getLawyers, updateLawyerStatus } from '../services/lawyerService.js'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Suspended', label: 'Suspended' },
  { value: 'Rejected', label: 'Rejected' },
]

const SPECIALIZATION_OPTIONS = [
  { value: 'all', label: 'All specializations' },
  { value: 'Corporate Law', label: 'Corporate Law' },
  { value: 'Family Law', label: 'Family Law' },
  { value: 'Criminal Law', label: 'Criminal Law' },
  { value: 'Intellectual Property', label: 'Intellectual Property' },
  { value: 'Real Estate', label: 'Real Estate' },
  { value: 'Labor Law', label: 'Labor Law' },
  { value: 'Tax Law', label: 'Tax Law' },
  { value: 'Civil Litigation', label: 'Civil Litigation' },
]

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Lawyers() {
  const { showToast } = useToast()
  const [lawyers, setLawyers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [specFilter, setSpecFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null) // { lawyer, nextStatus, label }

  useEffect(() => {
    getLawyers().then((data) => {
      setLawyers(data)
      setLoading(false)
    })
  }, [])

  const filtered = useMemo(() => {
    return lawyers.filter((l) => {
      const matchesSearch =
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        l.email.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'all' || l.status === statusFilter
      const matchesSpec = specFilter === 'all' || l.specialization === specFilter
      return matchesSearch && matchesStatus && matchesSpec
    })
  }, [lawyers, search, statusFilter, specFilter])

  const handleAction = async () => {
    if (!confirmAction) return
    const { lawyer, nextStatus } = confirmAction
    const updated = await updateLawyerStatus(lawyer.id, nextStatus)
    setLawyers((prev) => prev.map((l) => (l.id === lawyer.id ? updated : l)))
    if (selected?.id === lawyer.id) setSelected(updated)
    showToast(`${lawyer.name} has been ${nextStatus.toLowerCase()}.`, nextStatus === 'Rejected' || nextStatus === 'Suspended' ? 'info' : 'success')
    setConfirmAction(null)
  }

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Lawyers</h2>
          <p className="text-sm text-slate-500 mt-0.5">{filtered.length} of {lawyers.length} registered lawyers</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or email…" />
          <FilterSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} label="Filter by status" />
          <FilterSelect value={specFilter} onChange={setSpecFilter} options={SPECIALIZATION_OPTIONS} label="Filter by specialization" />
        </div>
      </div>

      {loading ? (
        <Loading rows={6} />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-card">
          <EmptyState title="No lawyers match your filters" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((l) => (
            <div key={l.id} className="rounded-2xl bg-white border border-slate-200 shadow-card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display font-semibold text-navy-900 truncate">{l.name}</p>
                  <p className="text-xs text-slate-400 truncate">{l.specialization}</p>
                </div>
                <Badge label={l.status} />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> {l.city}
                <span className="text-slate-300">·</span>
                <Briefcase className="h-3.5 w-3.5" /> {l.experienceYears} yrs
              </div>
              <div className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {l.rating} · {l.consultsCompleted} consults
              </div>
              <button
                onClick={() => setSelected(l)}
                className="mt-1 text-xs font-medium text-accent-600 hover:text-accent-700 border border-accent-200 hover:bg-accent-50 rounded-lg px-3 py-2 transition-colors"
              >
                View profile &amp; documents
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || ''} size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">{selected.specialization} · {selected.city}</p>
                <div className="flex items-center gap-1 text-sm text-amber-600 font-medium mt-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {selected.rating} rating · {selected.consultsCompleted} consults completed
                </div>
              </div>
              <Badge label={selected.status} />
            </div>

            <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl px-4 py-3.5">
              {selected.bio}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <InfoRow label="Email" value={selected.email} />
              <InfoRow label="Phone" value={selected.phone} />
              <InfoRow label="Bar Council ID" value={selected.barCouncilId} />
              <InfoRow label="Applied on" value={formatDate(selected.appliedOn)} />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">Verification documents</p>
              <ul className="space-y-2">
                {selected.documents.map((doc) => (
                  <li key={doc.name} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 shrink-0">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-navy-800 font-medium truncate">{doc.name}</p>
                        <p className="text-xs text-slate-400">{doc.type} · uploaded {formatDate(doc.uploadedOn)}</p>
                      </div>
                    </div>
                    <Badge label="Demo file" tone="slate" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              {selected.status === 'Pending' && (
                <>
                  <button
                    onClick={() => setConfirmAction({ lawyer: selected, nextStatus: 'Rejected' })}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg px-4 py-2"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                  <button
                    onClick={() => setConfirmAction({ lawyer: selected, nextStatus: 'Approved' })}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg px-4 py-2"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve
                  </button>
                </>
              )}
              {selected.status === 'Approved' && (
                <button
                  onClick={() => setConfirmAction({ lawyer: selected, nextStatus: 'Suspended' })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg px-4 py-2"
                >
                  <ShieldOff className="h-4 w-4" /> Suspend
                </button>
              )}
              {(selected.status === 'Suspended' || selected.status === 'Rejected') && (
                <button
                  onClick={() => setConfirmAction({ lawyer: selected, nextStatus: 'Approved' })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg px-4 py-2"
                >
                  <BadgeCheck className="h-4 w-4" /> Reinstate / approve
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleAction}
        title={`${confirmAction?.nextStatus} this lawyer?`}
        message={
          confirmAction
            ? `${confirmAction.lawyer.name} will be marked as ${confirmAction.nextStatus.toLowerCase()}. This will be visible across the platform.`
            : ''
        }
        confirmLabel={confirmAction ? confirmAction.nextStatus : 'Confirm'}
        tone={confirmAction?.nextStatus === 'Rejected' || confirmAction?.nextStatus === 'Suspended' ? 'danger' : 'primary'}
      />
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-navy-800 font-medium">{value}</p>
    </div>
  )
}
