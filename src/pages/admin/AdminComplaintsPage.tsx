import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reviewApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDate } from '../../lib/utils'
import { AlertTriangle, ChevronDown, ChevronUp, Loader2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

interface Complaint {
  id: string; customerId: string; technicianId?: string; bookingId?: string
  subject: string; description: string; status: string; createdAt: string
}

const STATUSES = ['ALL','OPEN','IN_REVIEW','RESOLVED','CLOSED']

export default function AdminComplaintsPage() {
  const qc = useQueryClient()
  const [statusFilter, setStatus] = useState('ALL')
  const [expanded, setExpanded]   = useState<string | null>(null)
  const [reason, setReason]       = useState<Record<string, string>>({})

  const { data: complaints = [], isLoading, refetch } = useQuery<Complaint[]>({
    queryKey: ['admin-complaints'],
    queryFn: () => reviewApi.get('/complaints').then(r => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: string; note?: string }) =>
      reviewApi.patch(`/complaints/${id}/status`, { status, adminNote: note }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-complaints'] })
      toast.success('Complaint status updated')
    },
    onError: () => toast.error('Failed to update status'),
  })

  const filtered = complaints.filter(c => statusFilter === 'ALL' || c.status === statusFilter)

  const stats = {
    total:     complaints.length,
    open:      complaints.filter(c => c.status === 'OPEN').length,
    inReview:  complaints.filter(c => c.status === 'IN_REVIEW').length,
    resolved:  complaints.filter(c => c.status === 'RESOLVED').length,
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Complaints" subtitle="Customer complaints and disputes" />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Total',    value: stats.total,    color: 'bg-gray-50 text-gray-700'    },
              { label: 'Open',     value: stats.open,     color: 'bg-red-50 text-red-700'      },
              { label: 'In Review',value: stats.inReview, color: 'bg-orange-50 text-orange-700'},
              { label: 'Resolved', value: stats.resolved, color: 'bg-green-50 text-green-700'  },
            ].map(s => (
              <div key={s.label} className={`card ${s.color} py-3`}>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs font-medium mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filter */}
          <div className="card flex flex-wrap gap-2 items-center">
            {STATUSES.map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {s === 'ALL' ? 'All' : s.replace('_',' ')}
              </button>
            ))}
            <button onClick={() => refetch()} className="ml-auto inline-flex items-center gap-1.5 text-sm text-gray-500 border border-gray-200 px-3 py-1.5 rounded-xl hover:bg-gray-50">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Complaints list */}
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-16 animate-pulse bg-gray-50" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="card text-center py-16">
              <AlertTriangle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No complaints</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(c => {
                const isOpen = expanded === c.id
                return (
                  <div key={c.id} className="card overflow-hidden p-0">
                    <div className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50"
                      onClick={() => setExpanded(isOpen ? null : c.id)}>
                      <AlertTriangle className={`w-5 h-5 flex-shrink-0 ${c.status === 'OPEN' ? 'text-red-500' : c.status === 'RESOLVED' ? 'text-green-500' : 'text-orange-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">{c.subject}</p>
                        <p className="text-xs text-gray-400 mt-0.5">Customer: {c.customerId.slice(0,8)}… · {formatDate(c.createdAt)}</p>
                      </div>
                      <StatusBadge status={c.status} />
                      {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                    </div>
                    {isOpen && (
                      <div className="border-t border-gray-50 px-5 py-4 bg-gray-50 space-y-4">
                        <p className="text-sm text-gray-700 leading-relaxed">{c.description}</p>
                        {c.bookingId && <p className="text-xs text-gray-400">Booking: <span className="font-mono">{c.bookingId.slice(0,8)}…</span></p>}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-gray-600">Admin Note (optional)</label>
                          <input className="input text-sm" placeholder="Add a note…"
                            value={reason[c.id] ?? ''} onChange={e => setReason(r => ({ ...r, [c.id]: e.target.value }))} />
                          <div className="flex gap-2 flex-wrap">
                            {['IN_REVIEW','RESOLVED','CLOSED'].map(s => (
                              <button key={s} onClick={() => updateMutation.mutate({ id: c.id, status: s, note: reason[c.id] })}
                                disabled={updateMutation.isPending || c.status === s}
                                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-40 ${
                                  s === 'RESOLVED' ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                  : s === 'CLOSED'   ? 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                                  : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                                }`}>
                                {updateMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin inline" /> : null} Mark {s.replace('_',' ')}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
