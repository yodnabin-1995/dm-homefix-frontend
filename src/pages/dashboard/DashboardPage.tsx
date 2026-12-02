import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { bookingApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import StatusBadge from '../../components/StatusBadge'
import {
  CalendarCheck, CheckCircle, Star, Wallet,
  Wrench, Headphones, ChevronRight, TrendingUp,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'

interface Booking {
  id: string; serviceCategoryId: string; preferredSchedule: string;
  status: string; location: string;
}

export default function DashboardPage() {
  const { user } = useAuthStore()

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['my-bookings'],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data),
  })

  const completed = bookings.filter(b => b.status === 'COMPLETED').length
  const active    = bookings.filter(b => ['PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS'].includes(b.status)).length
  const totalSpent = completed * 500 // placeholder until payment-service returns real amount

  const stats = [
    { label: 'Total Bookings',     value: bookings.length,            icon: CalendarCheck, iconBg: 'bg-blue-50',   iconColor: 'text-blue-600'   },
    { label: 'Completed Services', value: completed,                   icon: CheckCircle,   iconBg: 'bg-green-50',  iconColor: 'text-green-600'  },
    { label: 'Active Bookings',    value: active,                      icon: TrendingUp,    iconBg: 'bg-orange-50', iconColor: 'text-orange-600' },
    { label: 'Total Spent',        value: `ETB ${totalSpent.toLocaleString()}`, icon: Wallet, iconBg: 'bg-purple-50', iconColor: 'text-purple-600' },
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
                {user?.avatarUrl
                  ? <img src={user.avatarUrl} className="w-14 h-14 rounded-2xl object-cover" alt="" />
                  : <span className="text-white text-xl font-bold">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
                }
              </div>
              <div className="text-white">
                <p className="text-sm text-white/70 font-medium">Welcome back,</p>
                <h1 className="text-2xl font-bold">{user?.firstName} {user?.lastName}!</h1>
                <p className="text-white/60 text-sm mt-0.5">Find trusted home repair services in Debre Markos</p>
              </div>
              <div className="ml-auto">
                <Link to="/book" className="btn-orange shadow-lg">
                  + Book a Service
                </Link>
              </div>
            </div>
          </div>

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

          {/* Recent bookings + Quick actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Recent bookings */}
            <div className="lg:col-span-2 card overflow-hidden p-0">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-900">Recent Bookings</h2>
                <Link to="/dashboard/bookings" className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {isLoading ? (
                <div className="p-5 space-y-3">
                  {[1,2,3].map(i => <div key={i} className="skeleton h-12" />)}
                </div>
              ) : bookings.length === 0 ? (
                <div className="empty-state py-10">
                  <CalendarCheck className="w-10 h-10 text-gray-200 mb-2" />
                  <p className="text-sm font-semibold text-gray-500 mb-1">No bookings yet</p>
                  <p className="text-xs text-gray-400 mb-3">Book your first home repair service today</p>
                  <Link to="/book" className="btn-primary text-xs px-4 py-2">Book a Service</Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Service', 'Scheduled', 'Status', ''].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {bookings.slice(0, 5).map(b => (
                        <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-900 text-sm">{b.serviceCategoryId}</p>
                            <p className="text-xs text-gray-400 truncate max-w-[150px]">{b.location}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                            {formatDateTime(b.preferredSchedule)}
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                          <td className="px-4 py-3">
                            <Link to="/dashboard/bookings" className="text-xs text-primary-600 font-medium hover:underline">
                              View Details
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-3">
                {[
                  { label: 'Book a Service',   to: '/book',              icon: CalendarCheck, desc: 'Find & book technicians',  bg: 'bg-primary-50', color: 'text-primary-700' },
                  { label: 'Find Technician',  to: '/technicians',       icon: Wrench,        desc: 'Browse verified experts',  bg: 'bg-orange-50',  color: 'text-orange-700' },
                  { label: 'My Reviews',       to: '/reviews',           icon: Star,          desc: 'Rate your services',       bg: 'bg-yellow-50',  color: 'text-yellow-700' },
                  { label: 'Get Support',      to: '/dashboard/support', icon: Headphones,    desc: '24/7 customer support',    bg: 'bg-green-50',   color: 'text-green-700'  },
                ].map(({ label, to, icon: Icon, desc, bg, color }) => (
                  <Link key={label} to={to}
                    className={`flex items-center gap-3 p-3 ${bg} rounded-xl hover:opacity-90 transition-opacity`}>
                    <div className={`w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-sm flex-shrink-0`}>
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
        </div>
      </main>
    </div>
  )
}
