import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { bookingApi, trustScoreService } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import {
  CalendarCheck, CheckCircle, Star, Wallet,
  Wrench, Headphones, ChevronRight, TrendingUp, Shield,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'
import { useT } from '../../hooks/useTranslation'
import { getTrustLevel } from '../../components/TrustScoreBadge'
import type { TrustBreakdown } from '../../components/TrustScorePanel'

interface Booking {
  id: string; serviceCategoryId: string; preferredSchedule: string;
  status: string; location: string;
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { t } = useT()
  const isTech = user?.role === 'TECHNICIAN'

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['my-bookings'],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data?.data ?? r.data),
  })

  // Trust score for customers only
  const { data: trustData } = useQuery<TrustBreakdown>({
    queryKey: ['trust-breakdown', user?.id],
    queryFn: () => trustScoreService.getBreakdown(user!.id),
    enabled: !isTech && !!user?.id,
    retry: false,
    staleTime: 60_000,
  })

  const completed = bookings.filter(b => b.status === 'COMPLETED').length
  const active    = bookings.filter(b => ['PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS'].includes(b.status)).length
  const totalSpent = completed * 500 // placeholder until payment-service returns real amount

  const stats = [
    { label: t('dashboard.totalBookings'),     value: bookings.length,            icon: CalendarCheck, iconBg: 'bg-blue-50',   iconColor: 'text-blue-600'   },
    { label: t('dashboard.completedServices'), value: completed,                   icon: CheckCircle,   iconBg: 'bg-green-50',  iconColor: 'text-green-600'  },
    { label: t('dashboard.activeBookings'),    value: active,                      icon: TrendingUp,    iconBg: 'bg-orange-50', iconColor: 'text-orange-600' },
    { label: t('dashboard.totalSpent'),        value: `ETB ${totalSpent.toLocaleString()}`, icon: Wallet, iconBg: 'bg-purple-50', iconColor: 'text-purple-600' },
  ]

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={`${t('dashboard.welcome')}, ${user?.firstName}!`} subtitle="Find trusted home repair services in Debre Markos" />
        <div className="dashboard-content">

          {/* Hero banner — CTA only, greeting is in topbar */}
          <div className="relative rounded-2xl overflow-hidden h-36 shadow-md">
            <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-right" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-900/90 via-primary-800/70 to-transparent" />
            <div className="absolute inset-0 flex items-center px-8 justify-between">
              <div className="text-white">
                <p className="text-lg font-bold">{t('common.fixItRight')}</p>
                <p className="text-white/70 text-sm mt-0.5">Debre Markos, Ethiopia</p>
              </div>
              <Link to="/book" className="btn-orange shadow-lg flex-shrink-0">
                + {t('dashboard.bookService')}
              </Link>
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
                <h2 className="font-bold text-gray-900">{t('dashboard.recentBookings')}</h2>
                <Link to="/dashboard/bookings" className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                  {t('dashboard.viewAll')} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {isLoading ? (
                <div className="p-5 space-y-3">
                  {[1,2,3].map(i => <div key={i} className="skeleton h-12" />)}
                </div>
              ) : bookings.length === 0 ? (
                <div className="empty-state py-10">
                  <CalendarCheck className="w-10 h-10 text-gray-200 mb-2" />
                  <p className="text-sm font-semibold text-gray-500 mb-1">{t('dashboard.noBookings')}</p>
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
              <h2 className="font-bold text-gray-900 mb-4">{t('dashboard.quickActions')}</h2>
              <div className="space-y-3">
                {[
                  { label: t('dashboard.bookService'),   to: '/book',              icon: CalendarCheck, desc: 'Find & book technicians',  bg: 'bg-primary-50', color: 'text-primary-700' },
                  { label: t('dashboard.findTechnician'),to: '/technicians',       icon: Wrench,        desc: 'Browse verified experts',  bg: 'bg-orange-50',  color: 'text-orange-700' },
                  { label: t('dashboard.viewReviews'),   to: '/reviews',           icon: Star,          desc: 'Rate your services',       bg: 'bg-yellow-50',  color: 'text-yellow-700' },
                  { label: t('dashboard.getSupport'),    to: '/dashboard/support', icon: Headphones,    desc: '24/7 customer support',    bg: 'bg-green-50',   color: 'text-green-700'  },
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

              {/* Customer Trust Score widget — hidden from technicians, never shown publicly */}
              {!isTech && trustData && (() => {
                const c = getTrustLevel(trustData.total)
                return (
                  <div className={`mt-5 rounded-2xl border ${c.border} bg-gradient-to-br from-white to-gray-50 shadow-sm overflow-hidden`}>
                    {/* Header */}
                    <div className={`px-4 pt-4 pb-2 ${c.bg} border-b ${c.border}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center`}>
                            <Shield className={`w-3.5 h-3.5 ${c.text}`} />
                          </div>
                          <span className="text-xs font-bold text-gray-700">Your Trust Score</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${c.text} bg-white/70 border ${c.border}`}>
                          {c.label.split(' ')[0]}
                        </span>
                      </div>
                    </div>

                    {/* Score + bar */}
                    <div className="px-4 pt-4 pb-3">
                      <div className="flex items-end justify-between mb-3">
                        <div>
                          <span className={`text-4xl font-extrabold ${c.text} leading-none`}>{trustData.total}</span>
                          <span className="text-sm text-gray-400 font-medium"> / 100</span>
                        </div>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
                        <div className={`h-2 rounded-full ${c.ring} transition-all duration-700`} style={{ width: `${trustData.total}%` }} />
                      </div>
                      <p className="text-[11px] text-gray-500 leading-relaxed mb-3">
                        Score improves as you complete bookings and maintain good conduct. Only you can see this.
                      </p>
                      <Link
                        to="/dashboard/profile"
                        className={`flex items-center justify-center gap-1 text-xs font-semibold ${c.text} hover:opacity-80 transition-opacity py-2 rounded-lg ${c.bg} border ${c.border}`}
                      >
                        View Full Breakdown <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )
              })()}
            </div>

          </div>
        </div>
      </main>
    </div>
  )
}
