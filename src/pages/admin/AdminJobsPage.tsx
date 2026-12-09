import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { jobApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/utils'
import { Search, Briefcase, RefreshCw } from 'lucide-react'

interface Job {
  id: string; bookingId: string; technicianId: string
  status: string; createdAt: string; updatedAt: string
  serviceCategoryId?: string; location?: string
}

const STATUSES = ['ALL','ASSIGNED','TECHNICIAN_EN_ROUTE','IN_PROGRESS','COMPLETED','CANCELLED']

export default function AdminJobsPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')

  const { data: jobs = [], isLoading, refetch } = useQuery<Job[]>({
    queryKey: ['admin-jobs'],
    queryFn: () => jobApi.get('/jobs/admin').then(r => r.data),
  })

  const filtered = jobs.filter(j => {
    const matchStatus = status === 'ALL' || j.status === status
    const matchSearch = !search || `${j.serviceCategoryId ?? ''} ${j.location ?? ''} ${j.technicianId}`.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Job Management" subtitle="All active and completed jobs" />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            <div className="card bg-primary-50 text-primary-700 py-3">
              <p className="text-xl font-bold">{jobs.length}</p>
              <p className="text-xs font-medium">Total Jobs</p>
            </div>
            {[
              { label: 'In Progress', key: 'IN_PROGRESS',  color: 'text-orange-600' },
              { label: 'Completed',   key: 'COMPLETED',    color: 'text-green-600'  },
              { label: 'Assigned',    key: 'ASSIGNED',     color: 'text-blue-600'   },
              { label: 'Cancelled',   key: 'CANCELLED',    color: 'text-red-600'    },
            ].map(s => (
              <div key={s.key} className="card py-3">
                <p className={`text-xl font-bold ${s.color}`}>{jobs.filter(j => j.status === s.key).length}</p>
                <p className="text-xs text-gray-500 font-medium">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="card flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 flex-1 min-w-48">
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by service or technician ID…"
                className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400" />
            </div>
            <select value={status} onChange={e => setStatus(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none bg-white text-gray-700">
              {STATUSES.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s.replace(/_/g,' ')}</option>)}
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
                <Briefcase className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No jobs found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {['Service','Location','Status','Technician ID','Booking ID','Created','Updated'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map(j => (
                      <tr key={j.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-semibold text-gray-900">{j.serviceCategoryId ?? '—'}</td>
                        <td className="px-4 py-3 text-xs text-gray-600">{j.location ?? '—'}</td>
                        <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{j.technicianId.slice(0,8)}…</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{j.bookingId.slice(0,8)}…</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDateTime(j.createdAt)}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDateTime(j.updatedAt)}</td>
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
