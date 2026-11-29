import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { jobApi, reviewApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import {
  Briefcase, CheckCircle, Star, Wallet,
  Bell, ChevronDown, Wrench, Shield, BarChart3,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

export default function TechnicianDashboardPage() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [topUserOpen, setTopUserOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setTopUserOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const { data: jobs = [] } = useQuery<{
    id: string; status: string; createdAt: string; completedAt?: string; finalAmount?: number;
  }[]>({
    queryKey: ['tech-jobs'],
    queryFn: () => jobApi.get('/jobs/my').then(r => r.data),
  })

  const { data: reviews = [] } = useQuery<{ id: string; rating: number; comment?: string; createdAt: string }[]>({
    queryKey: ['tech-reviews'],
    queryFn: () => reviewApi.get('/reviews/my').then(r => r.data),
  })

  const completedJobs = jobs.filter(j => j.status === 'COMPLETED')
  const activeJobs = jobs.filter(j => ['ASSIGNED', 'TECHNICIAN_EN_ROUTE', 'IN_PROGRESS'].includes(j.status))
  const totalEarnings = completedJobs.reduce((s, j) => s + (j.finalAmount ?? 0), 0)
  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—'

  // Job trend from real data
  const jobsByMonth = jobs.reduce<Record<string, number>>((acc, j) => {
    const month = new Date(j.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[month] = (acc[month] ?? 0) + 1
    return acc
  }, {})
  const jobTrend = Object.entries(jobsByMonth).map(([month, count]) => ({ month, jobs: count }))

  const recentJobs = jobs.slice(0, 5)

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">

        {/* Top navbar — technician links */}
        <div className="bg-white border-b border-gray-100 px-6 h-14 flex items-center justify-between shadow-sm sticky top-0 z-10">
          <div className="flex items-center gap-6 text-sm font-medium text-gray-600">
            {([
              ['/', 'Home'],
              ['/dashboard/jobs', 'My Jobs'],
              ['/reviews', 'Reviews'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
            ] as [string, string][]).map(([to, label]) => (
              <Link key={to} to={to} className="hover:text-primary-600 transition-colors whitespace-nowrap">{label}</Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard/notifications" className="relative p-1.5 hover:bg-gray-100 rounded-full transition-colors">
              <Bell className="w-5 h-5 text-gray-600" />
            </Link>
            <div className="relative" ref={userMenuRef}>
              <button onClick={() => setTopUserOpen(o => !o)}
                className="flex items-center gap-2 hover:bg-gray-50 rounded-full px-3 py-1.5 transition-colors">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.firstName} className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </div>
                )}
                <span className="text-sm font-medium text-gray-700">{user?.firstName} {user?.lastName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>
              {topUserOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                  <Link to="/dashboard" onClick={() => setTopUserOpen(false)} className="block px-4 py-2 text-sm hover:bg-gray-50">Dashboard</Link>
                  <Link to="/dashboard/profile" onClick={() => setTopUserOpen(false)} className="block px-4 py-2 text-sm hover:bg-gray-50">Profile</Link>
                  <hr className="my-1 border-gray-100" />
                  <button onClick={() => { logout(); navigate('/') }} className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Logout</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">

          {/* Welcome hero */}
          <div className="relative rounded-2xl overflow-hidden h-40 shadow-md">
            <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-right" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-900/85 via-primary-800/65 to-transparent" />
            <div className="absolute inset-0 flex items-center px-8 gap-5">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0 backdrop-blur-sm border border-white/30">
                <Wrench className="w-8 h-8 text-white" />
              </div>
              <div className="text-white">
                <h1 className="text-2xl font-bold mb-0.5">Welcome back, {user?.firstName}!</h1>
                <p className="text-white/75 text-sm mb-3">Here's an overview of your work in Debre Markos.</p>
                <Link to="/dashboard/jobs" className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold px-5 py-2 rounded-full border border-white/20 transition-colors">
                  View My Jobs
                </Link>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Jobs"      value={jobs.length}         icon={Briefcase}    iconColor="text-primary-600" iconBg="bg-primary-50" />
            <StatCard title="Completed"       value={completedJobs.length} icon={CheckCircle} iconColor="text-green-600"   iconBg="bg-green-50" />
            <StatCard title="Avg. Rating"     value={avgRating}            icon={Star}        iconColor="text-yellow-500"  iconBg="bg-yellow-50" subtitle={`${reviews.length} reviews`} />
            <StatCard title="Total Earnings"  value={totalEarnings > 0 ? `ETB ${totalEarnings.toLocaleString()}` : '—'} icon={Wallet} iconColor="text-purple-600" iconBg="bg-purple-50" />
          </div>

          {/* Charts + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Job trend */}
            <div className="lg:col-span-2 card">
              <h2 className="font-bold text-gray-900 text-sm mb-4">Job Activity</h2>
              {jobTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={jobTrend}>
                    <defs>
                      <linearGradient id="jgrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#1d4ed8" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} width={20} />
                    <Tooltip />
                    <Area type="monotone" dataKey="jobs" stroke="#1d4ed8" strokeWidth={2} fill="url(#jgrad)" dot={{ fill: '#1d4ed8', r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No job history yet</div>
              )}
            </div>

            {/* Quick actions */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'My Jobs',       to: '/dashboard/jobs',         Icon: Briefcase,  bg: 'bg-primary-50', color: 'text-primary-600' },
                  { label: 'Verification',  to: '/dashboard/verification', Icon: Shield,     bg: 'bg-blue-50',    color: 'text-blue-600'    },
                  { label: 'Reviews',       to: '/reviews',                Icon: Star,       bg: 'bg-yellow-50',  color: 'text-yellow-600'  },
                  { label: 'Reports',       to: '/dashboard/settings',     Icon: BarChart3,  bg: 'bg-green-50',   color: 'text-green-600'   },
                ].map(({ label, to, Icon, bg, color }) => (
                  <Link key={label} to={to} className={`flex flex-col items-center gap-2 p-4 ${bg} rounded-2xl hover:scale-105 transition-transform text-center`}>
                    <Icon className={`w-6 h-6 ${color}`} />
                    <span className="text-xs font-semibold text-gray-700 leading-tight">{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Recent jobs */}
          <div className="card overflow-hidden p-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Recent Jobs</h2>
              <Link to="/dashboard/jobs" className="text-xs text-primary-600 font-semibold hover:underline">View All</Link>
            </div>
            {recentJobs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-y border-gray-100">
                    <tr>{['#', 'Job ID', 'Date', 'Earnings', 'Status'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {recentJobs.map((j, i) => (
                      <tr key={j.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-500 text-xs">{i + 1}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-600">{j.id.slice(0, 8)}…</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{formatDateTime(j.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold text-gray-700">{j.finalAmount ? `ETB ${j.finalAmount}` : '—'}</td>
                        <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400">
                <Briefcase className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No jobs yet</p>
                <Link to="/dashboard/verification" className="text-primary-600 text-xs font-semibold hover:underline mt-1 inline-block">
                  Complete verification to get started
                </Link>
              </div>
            )}
          </div>

          {/* Active jobs alert */}
          {activeJobs.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-orange-800 text-sm">You have {activeJobs.length} active job{activeJobs.length > 1 ? 's' : ''}</p>
                <p className="text-orange-600 text-xs mt-0.5">Update your job status to keep customers informed.</p>
              </div>
              <Link to="/dashboard/jobs" className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-full transition-colors">
                Update Status
              </Link>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}

