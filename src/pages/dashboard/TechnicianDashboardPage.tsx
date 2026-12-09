import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { jobService } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { useT } from '../../hooks/useTranslation'
import {
  Briefcase, CheckCircle, Star, Wallet, MapPin,
  Clock, ChevronRight, TrendingUp, AlertCircle, ArrowUpRight,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts'

interface Job {
  id: string; status: string; createdAt: string; finalAmount?: number;
  serviceCategoryId?: string; location?: string;
}

export default function TechnicianDashboardPage() {
  const { user } = useAuthStore()
  const { t } = useT()
  const u = user as { firstName?: string; lastName?: string; avatarUrl?: string; trustScore?: number; avgRating?: number; totalJobs?: number }

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['tech-jobs'],
    queryFn: jobService.list,
  })

  const completedJobs = jobs.filter(j => j.status === 'COMPLETED')
  const activeJobs    = jobs.filter(j => ['ASSIGNED','TECHNICIAN_EN_ROUTE','IN_PROGRESS'].includes(j.status))
  const totalEarnings = completedJobs.reduce((s, j) => s + (j.finalAmount ?? 0), 0)
  const avgRating     = u?.avgRating ?? 0

  // Build monthly earnings trend
  const earningsByMonth = completedJobs.reduce<Record<string, number>>((acc, j) => {
    const m = new Date(j.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[m] = (acc[m] ?? 0) + (j.finalAmount ?? 0)
    return acc
  }, {})
  const earningsChartData = Object.entries(earningsByMonth).map(([month, earnings]) => ({ month, earnings }))

  // Build job status breakdown
  const statusBreakdown = jobs.reduce<Record<string, number>>((acc, j) => {
    acc[j.status] = (acc[j.status] ?? 0) + 1
    return acc
  }, {})
  const statusChartData = Object.entries(statusBreakdown).map(([status, count]) => ({ 
    status: status.replace('_', ' '), 
    count 
  }))

  const stats = [
    { 
      label: t('jobs.totalJobs'), 
      value: jobs.length, 
      change: jobs.length > 0 ? '+12%' : null,
      trend: 'up',
      icon: Briefcase, 
      iconBg: 'bg-blue-50', 
      iconColor: 'text-blue-600' 
    },
    { 
      label: t('jobs.completed'), 
      value: completedJobs.length, 
      change: completedJobs.length > 0 ? '+8%' : null,
      trend: 'up',
      icon: CheckCircle, 
      iconBg: 'bg-green-50', 
      iconColor: 'text-green-600' 
    },
    { 
      label: t('dashboard.earnings'), 
      value: totalEarnings > 0 ? `ETB ${totalEarnings.toLocaleString()}` : 'ETB 0', 
      change: totalEarnings > 0 ? '+15%' : null,
      trend: 'up',
      icon: Wallet, 
      iconBg: 'bg-purple-50', 
      iconColor: 'text-purple-600' 
    },
    { 
      label: t('dashboard.avgRating'), 
      value: avgRating > 0 ? avgRating.toFixed(1) : '—', 
      subtext: avgRating > 0 ? 'out of 5.0' : 'No ratings yet',
      icon: Star, 
      iconBg: 'bg-yellow-50', 
      iconColor: 'text-yellow-500' 
    },
  ]

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar 
          title={`${t('dashboard.welcome')}, ${u?.firstName || 'Technician'}`} 
          subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        />
        <div className="dashboard-content">

          {/* Active job alert */}
          {activeJobs.length > 0 && (
            <div className="bg-gradient-to-r from-orange-50 to-orange-100/50 border-l-4 border-orange-500 rounded-lg p-4 flex items-start justify-between shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-orange-900 text-base">
                    {activeJobs.length} Active Job{activeJobs.length > 1 ? 's' : ''} Requiring Attention
                  </p>
                  <p className="text-orange-700 text-sm mt-1">Keep customers informed by updating job status regularly</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {activeJobs.slice(0, 3).map(j => (
                      <Link 
                        key={j.id}
                        to={`/dashboard/jobs/${j.id}`}
                        className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg text-xs font-medium text-orange-800 hover:shadow-md transition-shadow"
                      >
                        <span className="font-mono">{j.id.slice(0, 8)}</span>
                        <StatusBadge status={j.status} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
              <Link to="/dashboard/jobs" className="btn-orange text-sm px-5 py-2 whitespace-nowrap">
                View All
              </Link>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map(({ label, value, change, trend, subtext, icon: Icon, iconBg, iconColor }) => (
              <div key={label} className="card bg-white hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className={`${iconBg} rounded-xl p-3`}>
                    <Icon className={`w-6 h-6 ${iconColor}`} />
                  </div>
                  {change && (
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      trend === 'up' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {change}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-gray-500 mb-1">{label}</p>
                <p className="text-3xl font-bold text-gray-900">{value}</p>
                {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            
            {/* Earnings Trend */}
            <div className="card">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Earnings Trend</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Monthly revenue overview</p>
                </div>
                <div className="flex items-center gap-1 text-green-600">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-semibold">+15%</span>
                </div>
              </div>
              {earningsChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={earningsChartData}>
                    <defs>
                      <linearGradient id="earnings-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      width={50}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #e5e7eb', 
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value) => value !== undefined ? [`ETB ${value}`, 'Earnings'] : ['', '']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="earnings" 
                      stroke="#7c3aed" 
                      strokeWidth={3} 
                      fill="url(#earnings-gradient)" 
                      dot={{ fill: '#7c3aed', r: 4, strokeWidth: 2, stroke: 'white' }}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[200px] flex flex-col items-center justify-center text-gray-300">
                  <Wallet className="w-12 h-12 mb-2" />
                  <p className="text-sm text-gray-500">No earnings data yet</p>
                  <p className="text-xs text-gray-400">Complete jobs to see your earnings trend</p>
                </div>
              )}
            </div>

            {/* Job Status Breakdown */}
            <div className="card">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Job Distribution</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Status breakdown</p>
                </div>
              </div>
              {statusChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={statusChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis 
                      dataKey="status" 
                      tick={{ fontSize: 10, fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      width={30}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #e5e7eb', 
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                      formatter={(value) => value !== undefined ? [value, 'Jobs'] : ['', '']}
                    />
                    <Bar 
                      dataKey="count" 
                      fill="#1d4ed8" 
                      radius={[8, 8, 0, 0]}
                      maxBarSize={60}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[200px] flex flex-col items-center justify-center text-gray-300">
                  <Briefcase className="w-12 h-12 mb-2" />
                  <p className="text-sm text-gray-500">No jobs yet</p>
                  <p className="text-xs text-gray-400">Job distribution will appear here</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Jobs Table */}
          <div className="card overflow-hidden p-0">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Recent Jobs</h2>
                <p className="text-xs text-gray-500 mt-0.5">Your latest job assignments</p>
              </div>
              <Link 
                to="/dashboard/jobs" 
                className="inline-flex items-center gap-1.5 text-sm text-primary-600 font-semibold hover:text-primary-700 transition-colors"
              >
                View All <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1,2,3,4].map(i => <div key={i} className="skeleton h-16 rounded-lg" />)}
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                  <Briefcase className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-base font-semibold text-gray-700 mb-1">No Jobs Yet</p>
                <p className="text-sm text-gray-500 mb-6">Complete your verification to start receiving job assignments</p>
                <Link to="/dashboard/verification" className="btn-primary px-6 py-2.5">
                  Complete Verification
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Job</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Service</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Location</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Earnings</th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                      <th className="text-right px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {jobs.slice(0, 5).map(j => (
                      <tr key={j.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-mono text-xs text-gray-500">{j.id.slice(0, 8)}…</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
                              <Briefcase className="w-4 h-4 text-primary-600" />
                            </div>
                            <span className="font-medium text-gray-900 text-sm">{j.serviceCategoryId ?? 'Service'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{j.location ?? 'Debre Markos'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{formatDateTime(j.createdAt)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {j.finalAmount ? (
                            <span className="font-bold text-gray-900 text-sm">ETB {j.finalAmount.toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400 text-sm">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={j.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/dashboard/jobs/${j.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
                          >
                            View <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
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
