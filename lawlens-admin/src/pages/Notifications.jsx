import { useEffect, useState } from 'react'
import { Bell, Scale, MessageSquareWarning, Star, FileBarChart, AlertTriangle, CheckCheck } from 'lucide-react'
import EmptyState from '../components/common/EmptyState.jsx'
import Loading from '../components/common/Loading.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getNotifications, markAsRead, markAllAsRead } from '../services/notificationService.js'

const TYPE_ICON = {
  Lawyer: Scale,
  Complaint: MessageSquareWarning,
  Report: FileBarChart,
  Feedback: Star,
  System: AlertTriangle,
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Notifications() {
  const { showToast } = useToast()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getNotifications().then((data) => {
      setNotifications(data)
      setLoading(false)
    })
  }, [])

  const handleMarkRead = async (id) => {
    const updated = await markAsRead(id)
    setNotifications(updated)
  }

  const handleMarkAllRead = async () => {
    const updated = await markAllAsRead()
    setNotifications(updated)
    showToast('All notifications marked as read.', 'success')
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Notifications</h2>
          <p className="text-sm text-slate-500 mt-0.5">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-600 hover:text-accent-700 border border-accent-200 hover:bg-accent-50 rounded-lg px-4 py-2 self-start"
          >
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-5"><Loading rows={5} /></div>
        ) : notifications.length === 0 ? (
          <EmptyState title="No notifications" message="You're all caught up." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => {
              const Icon = TYPE_ICON[n.type] || Bell
              return (
                <li
                  key={n.id}
                  className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${!n.read ? 'bg-accent-500/5' : ''}`}
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500/10 text-accent-600 shrink-0">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${!n.read ? 'font-semibold text-navy-900' : 'font-medium text-navy-700'}`}>{n.title}</p>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-accent-500 shrink-0 mt-1.5" />}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">{n.body}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <p className="text-xs text-slate-400">{formatDate(n.date)}</p>
                      {!n.read && (
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="text-xs font-medium text-accent-600 hover:text-accent-700"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
