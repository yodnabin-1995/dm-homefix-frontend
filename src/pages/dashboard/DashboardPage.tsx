import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { bookingApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import {
  CalendarCheck, CheckCircle, Star, Wallet, CalendarDays,
  Bell, ChevronDown, Handshake, Home, Wrench, Headphones,
} from 'lucide-react'
import { formatDateTime } from '../../lib/utils'
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'

const PIE_COLORS = ['#3b82f6', '#f97316', '#8b5cf6', '#10b981', '#9ca3af']

export default function DashboardPage() {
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

  const { data: bookings = [] } = useQuery<{
    id: string; serviceCategoryId: string; preferredSchedule: string; status: string;
  }[]>({
    queryKey: ['my-bookings'],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data),
  })

  const completed = bookings.filter(b => b.status === 'COMPLETED').length

  // Booking trend from real data
  const bookingsByMonth = bookings.reduce<Record<string, number>>((acc, b) => {
    const month = new Date(b.preferredSchedule).toLocaleString('en-US', { month: 'short' })
    acc[month] = (acc[month] ?? 0) + 1
    return acc
  }, {})
  const bookingChartData = Object.entries(bookingsByMonth).map(([month, count]) => ({ month, bookings: count }))

  // Services breakdown from real data
  const serviceCount = bookings.reduce<Record<string, number>>((acc, b) => {
    acc[b.serviceCategoryId] = (acc[b.serviceCategoryId] ?? 0) + 1
    return acc
  }, {})
  const pieData = Object.entries(serviceCount).map(([name, value]) => ({ name, value }))

  const recentBookings = bookings.slice(0, 3)

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">

        {/* Top navbar */}
        <div className="bg-white border-b border-gray-100 px-6 h-14 flex items-center justify-between shadow-sm sticky top-0 z-10">
          <div className="flex items-center gap-6 text-sm font-medium text-gray-600">
            {(user?.role === 'TECHNICIAN'
              ? ([['/', 'Home'], ['/dashboard/jobs', 'My Jobs'], ['/dashboard/bookings', 'Bookings'], ['/reviews', 'Reviews'], ['/contact', 'Contact']] as [string, string][])
              : ([['/', 'Home'], ['/services', 'Services'], ['/technicians', 'Find a Technician'], ['/about', 'About'], ['/reviews', 'Reviews'], ['/contact', 'Contact']] as [string, string][])
            ).map(([to, label]) => (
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
                <Handshake className="w-8 h-8 text-white" />
              </div>
              <div className="text-white">
                <h1 className="text-2xl font-bold mb-0.5">Welcome back, {user?.firstName}!</h1>
                <p className="text-white/75 text-sm mb-3">Find trusted home repair services in Debre Markos.</p>
                <Link to="/book" className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold px-5 py-2 rounded-full border border-white/20 transition-colors">
                  Book a Service
                </Link>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Bookings"     value={bookings.length} icon={CalendarCheck} iconColor="text-primary-600" iconBg="bg-primary-50" />
            <StatCard title="Completed Services" value={completed}       icon={CheckCircle}   iconColor="text-green-600"   iconBg="bg-green-50" />
            <StatCard title="Your Rating"        value="—"               icon={Star}          iconColor="text-yellow-500"  iconBg="bg-yellow-50" subtitle="No ratings yet" />
            <StatCard title="Total Spent"        value="ETB 0"           icon={Wallet}        iconColor="text-purple-600"  iconBg="bg-purple-50" />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-1 card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary-600" /> Your Booking Overview
                </h2>
              </div>
              {bookingChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={bookingChartData}>
                    <defs>
                      <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#1d4ed8" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} width={20} />
                    <Tooltip />
                    <Area type="monotone" dataKey="bookings" stroke="#1d4ed8" strokeWidth={2} fill="url(#grad)" dot={{ fill: '#1d4ed8', r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No booking history yet</div>
              )}
            </div>

            <div className="card">
              <h2 className="font-bold text-gray-900 text-sm mb-3">Services Used</h2>
              {pieData.length > 0 ? (
                <>
                  <div className="flex justify-center mb-2">
                    <ResponsiveContainer width={140} height={140}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value">
                          {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-1">
                    {pieData.map((d, i) => (
                      <div key={d.name} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-gray-600 truncate max-w-[100px]">{d.name}</span>
                        </div>
                        <span className="font-semibold text-gray-700">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No services booked yet</div>
              )}
            </div>

            <div className="relative rounded-2xl overflow-hidden shadow-md">
              <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-primary-700/82" />
              <div className="relative z-10 p-5 h-full flex flex-col justify-between">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-white text-base">Need a Home Repair?</h3>
                    <p className="text-white/70 text-xs mt-1">Book now and get fast, reliable and affordable service in Debre Markos.</p>
                  </div>
                  <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center flex-shrink-0 ml-3">
                    <Home className="w-6 h-6 text-white" />
                  </div>
                </div>
                <Link to="/book" className="inline-flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-full transition-colors self-start mt-2">
                  Book a Service
                </Link>
              </div>
            </div>
          </div>

          {/* Bookings + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 card overflow-hidden p-0">
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="font-bold text-gray-900">Recent Bookings</h2>
                <Link to="/dashboard/bookings" className="text-xs text-primary-600 font-semibold hover:underline">View All</Link>
              </div>
              {recentBookings.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-y border-gray-100">
                      <tr>{['#', 'Service', 'Date & Time', 'Status', 'Action'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {recentBookings.map((b, i) => (
                        <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-gray-500 text-xs">{i + 1}</td>
                          <td className="px-4 py-3 font-semibold text-gray-800">{b.serviceCategoryId}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{formatDateTime(b.preferredSchedule)}</td>
                          <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                          <td className="px-4 py-3">
                            <Link to="/dashboard/bookings" className="text-xs border border-gray-300 text-gray-600 px-3 py-1 rounded-full hover:bg-gray-50 font-medium">View</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400">
                  <CalendarCheck className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-medium">No bookings yet</p>
                  <Link to="/book" className="text-primary-600 text-xs font-semibold hover:underline mt-1 inline-block">Book your first service</Link>
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Book a Service',  to: '/book',             Icon: CalendarCheck, bg: 'bg-primary-50', color: 'text-primary-600' },
                  { label: 'Find Technician', to: '/technicians',      Icon: Wrench,        bg: 'bg-orange-50',  color: 'text-orange-600'  },
                  { label: 'View Reviews',    to: '/reviews',          Icon: Star,          bg: 'bg-yellow-50',  color: 'text-yellow-600'  },
                  { label: 'Get Support',     to: '/dashboard/support',Icon: Headphones,    bg: 'bg-green-50',   color: 'text-green-600'   },
                ].map(({ label, to, Icon, bg, color }) => (
                  <Link key={label} to={to} className={`flex flex-col items-center gap-2 p-4 ${bg} rounded-2xl hover:scale-105 transition-transform text-center`}>
                    <Icon className={`w-6 h-6 ${color}`} />
                    <span className="text-xs font-semibold text-gray-700 leading-tight">{label}</span>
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
