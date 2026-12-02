import { useEffect, useState } from 'react'
import {
  Users, Scale, MessageSquareWarning, Star, ArrowUpRight,
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts'
import StatCard from '../components/common/StatCard.jsx'
import Loading from '../components/common/Loading.jsx'
import { getDashboardStats, getQueryVolumeSeries, getUserGrowthSeries, getComplaintBreakdown } from '../services/reportService.js'
import { useAuth } from '../context/AuthContext.jsx'

const PIE_COLORS = ['#4FA8FF', '#2E86F0', '#8FCBFF', '#1A2F5C', '#6BB6FF']

export default function Dashboard() {
  const { admin } = useAuth()
  const [stats, setStats] = useState(null)
  const [volume, setVolume] = useState([])
  const [growth, setGrowth] = useState([])
  const [breakdown, setBreakdown] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getDashboardStats(), getQueryVolumeSeries(), getUserGrowthSeries(), getComplaintBreakdown()])
      .then(([s, v, g, b]) => { setStats(s); setVolume(v); setGrowth(g); setBreakdown(b) })
      .catch((err) => console.error('Admin dashboard load failed:', err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">

      <div>
        <h2 className="font-display text-xl font-semibold text-navy-900">
          Welcome back{admin?.name ? `, ${admin.name.split(' ')[0]}` : ''}
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">Here's what's happening across LawLens AI today.</p>
      </div>

      {loading ? (
        <Loading rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Total users" value={stats.totalUsers.toLocaleString()} icon={Users} accent="accent" trend="+8.2%" trendLabel="vs last month" />
            <StatCard label="Registered lawyers" value={stats.totalLawyers} icon={Scale} accent="emerald" trend={`${stats.pendingLawyers} pending`} trendLabel="review" />
            <StatCard label="Open complaints" value={stats.openComplaints} icon={MessageSquareWarning} accent="rose" trend={`${stats.totalComplaints} total`} trendLabel="all time" />
            <StatCard label="Avg. feedback rating" value={`${stats.avgRating} / 5`} icon={Star} accent="amber" trend="+0.3" trendLabel="vs last month" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-navy-900">AI query &amp; document volume</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Last 7 days, live data</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 rounded-full px-2.5 py-1">
                  <ArrowUpRight className="h-3.5 w-3.5" /> Trending up
                </span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={volume}>
                  <defs>
                    <linearGradient id="colorQueries" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4FA8FF" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4FA8FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1A2F5C" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1A2F5C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEEF6" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #EAEEF6', fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="queries" name="AI queries" stroke="#2E86F0" fill="url(#colorQueries)" strokeWidth={2} />
                  <Area type="monotone" dataKey="documents" name="Documents generated" stroke="#1A2F5C" fill="url(#colorDocs)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5">
              <h3 className="font-display text-sm font-semibold text-navy-900">Complaints by category</h3>
              <p className="text-xs text-slate-400 mt-0.5 mb-2">Demo data snapshot</p>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={breakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {breakdown.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #EAEEF6', fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-1 justify-center">
                {breakdown.map((entry, i) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    {entry.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-card p-5">
            <h3 className="font-display text-sm font-semibold text-navy-900">User growth</h3>
            <p className="text-xs text-slate-400 mt-0.5 mb-2">User accounts over the selected period</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={growth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAEEF6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #EAEEF6', fontSize: 13 }} />
                <Bar dataKey="users" name="Total users" fill="#4FA8FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  )
}
