import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingService } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/utils'
import { CalendarCheck, Search, XCircle, Eye, Loader2, Filter } from 'lucide-react'
import { useT } from '../../hooks/useTranslation'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'

interface Booking {
  id: string; serviceCategoryId: string; problemDescription: string;
  location: string; preferredSchedule: string; status: string;
  technicianId?: string; createdAt: string;
}

const STATUS_FILTERS = ['ALL','PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED']

export default function BookingsPage() {
  const qc = useQueryClient()
  const { t } = useT()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['my-bookings'],
    queryFn: () => bookingService.list().then((r: { data?: Booking[] }) => r.data ?? (r as unknown as Booking[])),
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) => bookingService.cancel(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-bookings'] }); toast.success('Booking cancelled') },
    onError: () => toast.error('Cannot cancel at this stage'),
  })

  const filtered = bookings.filter(b => {
    const matchSearch = `${b.serviceCategoryId} ${b.location}`.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || b.status === statusFilter
    return matchSearch && matchStatus
  })

  const stats = [
    { label: t('bookings.total'),     value: bookings.length,                                                 cls: 'bg-primary-50 text-primary-700' },
    { label: t('bookings.active'),    value: bookings.filter(b => ['PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS'].includes(b.status)).length, cls: 'bg-blue-50 text-blue-700' },
    { label: t('bookings.completed'), value: bookings.filter(b => b.status === 'COMPLETED').length,           cls: 'bg-green-50 text-green-700'  },
    { label: t('bookings.cancelled'), value: bookings.filter(b => b.status === 'CANCELLED').length,           cls: 'bg-red-50 text-red-700'      },
  ]

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={t('bookings.title')} subtitle={t('bookings.subtitle')} />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map(s => (
              <div key={s.label} className={`card ${s.cls} py-4`}>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-sm font-medium mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="card flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 flex-1 min-w-48">
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by service or location…"
                className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none bg-white text-gray-700">
                {STATUS_FILTERS.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <Link to="/book" className="btn-primary">{t('bookings.newBooking')}</Link>
          </div>

          {/* Table */}
          <div className="card overflow-hidden p-0">
            {isLoading ? (
              <div className="p-8 space-y-3">
                {[1,2,3].map(i => <div key={i} className="skeleton h-14" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <CalendarCheck className="w-12 h-12 text-gray-200 mb-3" />
                <p className="text-base font-semibold text-gray-600 mb-1">
                  {bookings.length === 0 ? t('bookings.noBookings') : 'No bookings match your filter'}
                </p>
                <p className="text-sm text-gray-400 mb-4">
                  {bookings.length === 0 ? t('bookings.noBookingsDesc') : 'Try changing the status filter.'}
                </p>
                {bookings.length === 0 && <Link to="/book" className="btn-primary">{t('bookings.bookNow')}</Link>}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {[t('bookings.service'), t('bookings.location'), t('bookings.scheduled'), t('bookings.status'), t('bookings.actions')].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map(b => (
                      <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900">{b.serviceCategoryId}</p>
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{b.problemDescription}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{b.location}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(b.preferredSchedule)}</td>
                        <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Link 
                              to={`/dashboard/bookings/${b.id}`}
                              className="btn-ghost py-1 px-2 text-xs">
                              <Eye className="w-3.5 h-3.5" /> View
                            </Link>
                            {['PENDING','CONFIRMED'].includes(b.status) && (
                              <button
                                onClick={() => { if (confirm('Cancel this booking?')) cancelMutation.mutate(b.id) }}
                                disabled={cancelMutation.isPending}
                                className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-medium transition-colors px-2 py-1 rounded-lg hover:bg-red-50">
                                {cancelMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                                Cancel
                              </button>
                            )}
                          </div>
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
