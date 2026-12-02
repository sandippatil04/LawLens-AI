import { useEffect, useMemo, useState } from 'react'
import { Mail, Phone, MapPin, Calendar, MessageCircle, FileText, Activity, ShieldOff, ShieldCheck } from 'lucide-react'
import SearchInput from '../components/common/SearchInput.jsx'
import FilterSelect from '../components/common/FilterSelect.jsx'
import Badge from '../components/common/Badge.jsx'
import Loading from '../components/common/Loading.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import Modal from '../components/common/Modal.jsx'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getUsers, getUserChatHistory, getUserActivity, updateUserStatus } from '../services/userService.js'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Suspended', label: 'Suspended' },
  { value: 'Pending Verification', label: 'Pending verification' },
]

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Users() {
  const { showToast } = useToast()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [selectedUser, setSelectedUser] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')
  const [chatHistory, setChatHistory] = useState([])
  const [activity, setActivity] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)

  const [confirmAction, setConfirmAction] = useState(null) // { user, nextStatus }

  const loadUsers = () => {
    setLoading(true)
    getUsers().then(setUsers).catch((err) => console.error(err)).finally(() => setLoading(false))
  }

  useEffect(() => { loadUsers() }, [])

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [users, search, statusFilter])

  const openDetail = (user) => {
    setSelectedUser(user)
    setActiveTab('profile')
    setDetailLoading(true)
    Promise.all([getUserChatHistory(user.id), getUserActivity(user.id)]).then(([chats, acts]) => {
      setChatHistory(chats)
      setActivity(acts)
      setDetailLoading(false)
    })
  }

  const handleStatusChange = async () => {
    if (!confirmAction) return
    const { user, nextStatus } = confirmAction
    await updateUserStatus(user.id, nextStatus)
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)))
    if (selectedUser?.id === user.id) setSelectedUser({ ...selectedUser, status: nextStatus })
    showToast(`${user.name} is now ${nextStatus.toLowerCase()}.`, 'success')
    setConfirmAction(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Users</h2>
          <p className="text-sm text-slate-500 mt-0.5">{filtered.length} of {users.length} accounts</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or email…" />
          <FilterSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} label="Filter by status" />
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-5"><Loading rows={6} /></div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No users match your filters" message="Try a different search term or reset your filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-400 uppercase tracking-wide">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium hidden md:table-cell">AI queries</th>
                  <th className="px-5 py-3 font-medium hidden lg:table-cell">Bookings</th>
                  <th className="px-5 py-3 font-medium hidden lg:table-cell">Joined</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <button onClick={() => openDetail(u)} className="flex items-center gap-3 text-left group">
                        <span
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white text-xs font-semibold"
                          style={{ backgroundColor: u.avatarColor }}
                        >
                          {u.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium text-navy-900 group-hover:text-accent-600 transition-colors truncate">{u.name}</span>
                          <span className="block text-xs text-slate-400 truncate">{u.email}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell text-slate-600">{u.queryCount}</td>
                    <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{u.bookingCount}</td>
                    <td className="px-5 py-3.5 hidden lg:table-cell text-slate-600">{formatDate(u.joinedOn)}</td>
                    <td className="px-5 py-3.5"><Badge label={u.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openDetail(u)}
                          className="text-xs font-medium text-accent-600 hover:text-accent-700 px-2.5 py-1.5 rounded-lg hover:bg-accent-50"
                        >
                          View
                        </button>
                        {u.status === 'Suspended' ? (
                          <button
                            onClick={() => setConfirmAction({ user: u, nextStatus: 'Active' })}
                            className="text-xs font-medium text-emerald-600 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
                          >
                            Reactivate
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmAction({ user: u, nextStatus: 'Suspended' })}
                            className="text-xs font-medium text-rose-600 hover:text-rose-700 px-2.5 py-1.5 rounded-lg hover:bg-rose-50"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || ''}
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <span
                className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white text-lg font-semibold"
                style={{ backgroundColor: selectedUser.avatarColor }}
              >
                {selectedUser.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
              </span>
              <div className="min-w-0">
                <p className="font-display font-semibold text-navy-900 text-base">{selectedUser.name}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge label={selectedUser.status} />
                </div>
              </div>
            </div>

            <div className="flex gap-1 border-b border-slate-200">
              {[
                { id: 'profile', label: 'Profile', icon: Mail },
                { id: 'activity', label: 'Activity', icon: Activity },
                { id: 'chats', label: 'Legal chat history', icon: MessageCircle },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                    activeTab === tab.id ? 'border-accent-500 text-accent-600' : 'border-transparent text-slate-500 hover:text-navy-700'
                  }`}
                >
                  <tab.icon className="h-4 w-4" /> {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InfoRow icon={Mail} label="Email" value={selectedUser.email} />
                <InfoRow icon={Phone} label="Phone" value={selectedUser.phone} />
                <InfoRow icon={Calendar} label="Joined on" value={formatDate(selectedUser.joinedOn)} />
                <InfoRow icon={Activity} label="AI queries" value={selectedUser.queryCount} />
                <InfoRow icon={FileText} label="Lawyer bookings" value={selectedUser.bookingCount} />
              </div>
            )}

            {activeTab === 'activity' && (
              detailLoading ? <Loading rows={3} /> : (
                <ul className="space-y-2.5">
                  {activity.map((a) => (
                    <li key={a.id} className="flex items-start gap-3 rounded-xl border border-slate-100 px-3.5 py-3">
                      <span className="h-2 w-2 rounded-full bg-accent-500 mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-navy-800">{a.activity}: {a.details}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{formatDate(a.date)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            )}

            {activeTab === 'chats' && (
              detailLoading ? <Loading rows={3} /> : chatHistory.length === 0 ? (
                <EmptyState title="No chat sessions" message="This user hasn't used the AI legal assistant yet." />
              ) : (
                <ul className="space-y-3">
                  {chatHistory.map((c) => (
                    <li key={c.id} className="rounded-xl border border-slate-100 px-4 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-navy-900">{c.category || 'Legal question'}</p>
                        <span className="text-xs text-slate-400 shrink-0">{formatDate(c.date)}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{c.query}</p>
                      <details className="mt-2"><summary className="text-xs text-accent-600 cursor-pointer">View AI response</summary><p className="text-xs text-slate-500 mt-2 whitespace-pre-wrap">{c.response}</p></details>
                    </li>
                  ))}
                </ul>
              )
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              {selectedUser.status === 'Suspended' ? (
                <button
                  onClick={() => setConfirmAction({ user: selectedUser, nextStatus: 'Active' })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-4 py-2 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" /> Reactivate account
                </button>
              ) : (
                <button
                  onClick={() => setConfirmAction({ user: selectedUser, nextStatus: 'Suspended' })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg px-4 py-2 transition-colors"
                >
                  <ShieldOff className="h-4 w-4" /> Suspend account
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleStatusChange}
        title={confirmAction?.nextStatus === 'Suspended' ? 'Suspend this user?' : 'Reactivate this user?'}
        message={
          confirmAction
            ? `${confirmAction.user.name} will ${confirmAction.nextStatus === 'Suspended' ? 'lose access to the LawLens AI platform immediately.' : 'regain full access to their account.'}`
            : ''
        }
        confirmLabel={confirmAction?.nextStatus === 'Suspended' ? 'Suspend user' : 'Reactivate user'}
        tone={confirmAction?.nextStatus === 'Suspended' ? 'danger' : 'primary'}
      />
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 shrink-0">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm text-navy-800 font-medium truncate">{value}</p>
      </div>
    </div>
  )
}
