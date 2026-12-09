import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { bookingApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/utils'
import { Search, CalendarCheck, MapPin, RefreshCw } from 'lucide-react'

interface Booking {
  id: string; customerId: string; technicianId?: string
  serviceCategoryId: string; problemDescription: string
  location: string; preferredSchedule: string
  status: string; createdAt: string
}

const STATUSES = ['ALL','PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED']

export default function AdminBookingsPage() {
  const [search, setSearch]   = useState('')
  const [status, setStatus]   = useState('ALL')

  const { data: bookings = [], isLoading, refetch } = useQuery<Booking[]>({
    queryKey: ['admin-bookings'],
    queryFn: () => bookingApi.get('/bookings/admin').then(r => r.data),
  })

  const filtered = bookings.filter(b => {
    const matchStatus = status === 'ALL' || b.status === status
    const matchSearch = !search || `${b.serviceCategoryId} ${b.location} ${b.customerId}`.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })

  const stats = STATUSES.slice(1).map(s => ({
    label: s, value: bookings.filter(b => b.status === s).length,
  }))

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Booking Management" subtitle="All platform bookings" />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            <div className="card col-span-3 sm:col-span-1 bg-primary-50 text-primary-700 py-3">
              <p className="text-xl font-bold">{bookings.length}</p>
              <p className="text-xs font-medium">Total</p>
            </div>
            {stats.slice(0,5).map(s => (
              <div key={s.label} className="card py-3">
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500 font-medium">{s.label.replace('_',' ')}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="card flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 flex-1 min-w-48">
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by service, location…"
                className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400" />
            </div>
            <select value={status} onChange={e => setStatus(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none bg-white text-gray-700">
              {STATUSES.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s.replace('_',' ')}</option>)}
            </select>
            <button onClick={() => refetch()} className="inline-flex items-center gap-1.5 text-sm text-gray-500 border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Table */}
          <div className="card overflow-hidden p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-gray-50 rounded-xl animate-pulse" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16">
                <CalendarCheck className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No bookings found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {['Service','Location','Scheduled','Status','Customer ID','Technician ID','Created'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map(b => (
                      <tr key={b.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900">{b.serviceCategoryId}</p>
                          <p className="text-xs text-gray-400 truncate max-w-[180px]">{b.problemDescription}</p>
                        </td>
                        <td className="px-4 py-3"><span className="flex items-center gap-1 text-gray-600 text-xs"><MapPin className="w-3 h-3" />{b.location}</span></td>
                        <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(b.preferredSchedule)}</td>
                        <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{b.customerId.slice(0,8)}…</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{b.technicianId ? b.technicianId.slice(0,8)+'…' : '—'}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDateTime(b.createdAt)}</td>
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
