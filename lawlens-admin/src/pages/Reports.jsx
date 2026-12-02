import { useEffect, useState } from 'react'
import { Download, Users, Scale, MessageSquareWarning, Star, FileText, FileSearch, MessageCircle } from 'lucide-react'
import StatCard from '../components/common/StatCard.jsx'
import Loading from '../components/common/Loading.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { getDashboardStats } from '../services/reportService.js'

export default function Reports() {
  const { showToast } = useToast()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getDashboardStats().then(setStats)
  }, [])

  const handleExport = () => {
    showToast('In the connected version, this will export a PDF/CSV report from live backend data.', 'info')
  }

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Reports</h2>
          <p className="text-sm text-slate-500 mt-0.5">Snapshot of platform activity for the current period</p>
        </div>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg px-4 py-2.5 transition-colors self-start"
        >
          <Download className="h-4 w-4" /> Export report
        </button>
      </div>

      {!stats ? (
        <Loading rows={4} />
      ) : (
        <>
          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 mb-3">Users &amp; lawyers</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total users" value={stats.totalUsers} icon={Users} accent="accent" />
              <StatCard label="Active users" value={stats.activeUsers} icon={Users} accent="emerald" />
              <StatCard label="Registered lawyers" value={stats.totalLawyers} icon={Scale} accent="accent" />
              <StatCard label="Pending lawyer reviews" value={stats.pendingLawyers} icon={Scale} accent="amber" />
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 mb-3">Support &amp; satisfaction</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Open complaints" value={stats.openComplaints} icon={MessageSquareWarning} accent="rose" />
              <StatCard label="Total complaints" value={stats.totalComplaints} icon={MessageSquareWarning} accent="accent" />
              <StatCard label="Average rating" value={`${stats.avgRating} / 5`} icon={Star} accent="amber" />
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 mb-3">AI legal activity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total AI queries" value={stats.totalQueries.toLocaleString()} icon={MessageCircle} accent="accent" />
              <StatCard label="Documents generated" value={stats.documentsGenerated.toLocaleString()} icon={FileText} accent="emerald" />
              <StatCard label="Contracts analyzed" value={stats.contractsAnalyzed.toLocaleString()} icon={FileSearch} accent="accent" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
