import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { jobApi, reviewApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import StatusBadge from '../../components/StatusBadge'
import {
  Briefcase, CheckCircle, Star, Wallet,
  Shield, ChevronRight, TrendingUp, Clock, AlertCircle,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

interface Job {
  id: string; status: string; createdAt: string; finalAmount?: number;
  serviceCategoryId?: string; location?: string;
}

export default function TechnicianDashboardPage() {
  const { user } = useAuthStore()
  const u = user as { firstName?: string; lastName?: string; avatarUrl?: string; trustScore?: number; avgRating?: number; totalJobs?: number }

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['tech-jobs'],
    queryFn: () => jobApi.get('/jobs/my').then(r => r.data),
  })

  const { data: reviews = [] } = useQuery<{ id: string; rating: number; createdAt: string }[]>({
    queryKey: ['tech-reviews'],
    queryFn: () => reviewApi.get('/reviews/my').then(r => r.data).catch(() => []),
  })

  const completedJobs = jobs.filter(j => j.status === 'COMPLETED')
  const activeJobs    = jobs.filter(j => ['ASSIGNED','TECHNICIAN_EN_ROUTE','IN_PROGRESS'].includes(j.status))
  const totalEarnings = completedJobs.reduce((s, j) => s + (j.finalAmount ?? 0), 0)
  const avgRating     = u?.avgRating ?? 0

  // Build monthly job trend
  const jobsByMonth = jobs.reduce<Record<string, number>>((acc, j) => {
    const m = new Date(j.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[m] = (acc[m] ?? 0) + 1
    return acc
  }, {})
  const chartData = Object.entries(jobsByMonth).map(([month, jobs]) => ({ month, jobs }))

  const stats = [
    { label: 'Total Jobs',   value: jobs.length,         icon: Briefcase,    iconBg: 'bg-primary-50', iconColor: 'text-primary-600' },
    { label: 'Completed',    value: completedJobs.length, icon: CheckCircle,  iconBg: 'bg-green-50',   iconColor: 'text-green-600'   },
    { label: 'Avg. Rating',  value: avgRating > 0 ? avgRating.toFixed(1) : '—', icon: Star, iconBg: 'bg-yellow-50', iconColor: 'text-yellow-500' },
    { label: 'Earnings',     value: totalEarnings > 0 ? `ETB ${totalEarnings.toLocaleString()}` : '—', icon: Wallet, iconBg: 'bg-purple-50', iconColor: 'text-purple-600' },
  ]

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <div className="dashboard-content">

          {/* Welcome hero */}
          <div className="relative rounded-2xl overflow-hidden h-40 shadow-md">
            <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-right" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-900/90 via-primary-800/70 to-transparent" />
            <div className="absolute inset-0 flex items-center px-8 gap-5">
              <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20 flex-shrink-0">
                {u?.avatarUrl
                  ? <img src={u.avatarUrl} className="w-14 h-14 rounded-2xl object-cover" alt="" />
                  : <span className="text-white text-xl font-bold">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
                }
              </div>
              <div className="text-white flex-1">
                <p className="text-sm text-white/70 font-medium">Hello,</p>
                <h1 className="text-2xl font-bold">{user?.firstName}!</h1>
                <p className="text-white/60 text-sm mt-0.5">Here's your work overview for today</p>
              </div>
              {/* Trust score */}
              {(u?.trustScore ?? 0) > 0 && (
                <div className="text-center bg-white/15 rounded-2xl px-4 py-2 backdrop-blur-sm border border-white/20">
                  <p className="text-2xl font-bold text-white">{u?.trustScore}</p>
                  <p className="text-white/70 text-xs">Trust Score</p>
                </div>
              )}
            </div>
          </div>

          {/* Active job alert */}
          {activeJobs.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="font-bold text-orange-800 text-sm">
                    {activeJobs.length} active job{activeJobs.length > 1 ? 's' : ''} in progress
                  </p>
                  <p className="text-orange-600 text-xs">Update job status to keep customers informed</p>
                </div>
              </div>
              <Link to="/dashboard/jobs" className="btn-orange text-xs px-4 py-2">Update Status</Link>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map(({ label, value, icon: Icon, iconBg, iconColor }) => (
              <div key={label} className="card flex items-center gap-4">
                <div className={`${iconBg} rounded-xl p-3 flex-shrink-0`}>
                  <Icon className={`w-6 h-6 ${iconColor}`} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Chart + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Job activity chart */}
            <div className="lg:col-span-2 card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary-600" />
                  <h2 className="font-bold text-gray-900">Job Activity</h2>
                </div>
                <span className="text-xs text-gray-400">Monthly</span>
              </div>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="jg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#1d4ed8" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} width={20} />
                    <Tooltip />
                    <Area type="monotone" dataKey="jobs" stroke="#1d4ed8" strokeWidth={2} fill="url(#jg)" dot={{ fill: '#1d4ed8', r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-gray-300">
                  <Briefcase className="w-10 h-10 mb-2" />
                  <p className="text-sm">Job activity will appear here after your first jobs</p>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                {[
                  { label: 'My Jobs',       to: '/dashboard/jobs',         icon: Briefcase, desc: 'View all assigned jobs', bg: 'bg-primary-50', color: 'text-primary-700' },
                  { label: 'Verification',  to: '/dashboard/verification', icon: Shield,    desc: 'Check your status',     bg: 'bg-blue-50',    color: 'text-blue-700'    },
                  { label: 'My Reviews',    to: '/reviews',                icon: Star,      desc: 'View your ratings',     bg: 'bg-yellow-50',  color: 'text-yellow-700'  },
                  { label: 'Profile',       to: '/dashboard/profile',      icon: Clock,     desc: 'Update your profile',   bg: 'bg-green-50',   color: 'text-green-700'   },
                ].map(({ label, to, icon: Icon, desc, bg, color }) => (
                  <Link key={label} to={to}
                    className={`flex items-center gap-3 p-3 ${bg} rounded-xl hover:opacity-90 transition-opacity`}>
                    <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                    <div>
                      <p className={`text-sm font-semibold ${color}`}>{label}</p>
                      <p className="text-xs text-gray-400">{desc}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Jobs */}
          <div className="card overflow-hidden p-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Recent Jobs</h2>
              <Link to="/dashboard/jobs" className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="p-5 space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-12" />)}</div>
            ) : jobs.length === 0 ? (
              <div className="empty-state py-10">
                <Briefcase className="w-10 h-10 text-gray-200 mb-2" />
                <p className="text-sm font-semibold text-gray-500 mb-1">No jobs yet</p>
                <p className="text-xs text-gray-400 mb-3">Complete verification to start receiving jobs</p>
                <Link to="/dashboard/verification" className="btn-primary text-xs px-4 py-2">Check Verification</Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Job ID', 'Service', 'Date', 'Earnings', 'Status'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {jobs.slice(0, 5).map(j => (
                      <tr key={j.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{j.id.slice(0, 8)}…</td>
                        <td className="px-4 py-3 font-medium text-gray-800">{j.serviceCategoryId ?? 'Service'}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{formatDateTime(j.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold text-gray-700">{j.finalAmount ? `ETB ${j.finalAmount}` : '—'}</td>
                        <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  )
}
