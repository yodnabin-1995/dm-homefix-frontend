import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { accountApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { formatDate } from '../../lib/utils'
import {
  Search, User, XCircle, ChevronDown, ChevronUp,
  Phone, Mail, Briefcase, RefreshCw, Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface UserRecord {
  id: string; email?: string; phone?: string; firstName: string; lastName: string
  role: string; status: string; avatarUrl?: string; tagline?: string
  specialization?: string; yearsOfExperience?: number; hourlyRate?: number
  availability?: string; serviceLocation?: string; trustScore?: number
  avgRating?: number; totalJobs?: number; createdAt: string; updatedAt: string
}

const STATUS_COLOR: Record<string, string> = {
  ACTIVE:               'bg-green-100 text-green-700',
  PENDING_VERIFICATION: 'bg-yellow-100 text-yellow-700',
  PENDING_ADMIN_REVIEW: 'bg-orange-100 text-orange-700',
  SUSPENDED:            'bg-red-100 text-red-700',
  DEACTIVATED:          'bg-gray-100 text-gray-500',
}
const ROLE_COLOR: Record<string, string> = {
  CUSTOMER:   'bg-blue-50 text-blue-700',
  TECHNICIAN: 'bg-purple-50 text-purple-700',
  ADMIN:      'bg-primary-50 text-primary-700',
}

export default function AdminUsersPage() {
  const qc = useQueryClient()
  const [search, setSearch]   = useState('')
  const [roleFilter, setRole] = useState('ALL')
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: users = [], isLoading, refetch } = useQuery<UserRecord[]>({
    queryKey: ['admin-users'],
    queryFn: () => accountApi.get('/admin/users').then(r => r.data),
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      accountApi.patch(`/admin/users/${id}/${action}`),
    onSuccess: (_, { action }) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast.success(`User ${action}d successfully`)
    },
    onError: () => toast.error('Action failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountApi.delete(`/admin/users/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('User deleted') },
    onError: () => toast.error('Delete failed'),
  })

  const filtered = users.filter(u => {
    const matchRole   = roleFilter === 'ALL' || u.role === roleFilter
    const matchSearch = !search || `${u.firstName} ${u.lastName} ${u.email ?? ''} ${u.phone ?? ''}`.toLowerCase().includes(search.toLowerCase())
    return matchRole && matchSearch
  })

  const stats = {
    total:       users.length,
    customers:   users.filter(u => u.role === 'CUSTOMER').length,
    technicians: users.filter(u => u.role === 'TECHNICIAN').length,
    active:      users.filter(u => u.status === 'ACTIVE').length,
    suspended:   users.filter(u => u.status === 'SUSPENDED').length,
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="User Management" subtitle="Manage all platform accounts" />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total',       value: stats.total,       color: 'bg-gray-50 text-gray-700'      },
              { label: 'Customers',   value: stats.customers,   color: 'bg-blue-50 text-blue-700'      },
              { label: 'Technicians', value: stats.technicians, color: 'bg-purple-50 text-purple-700'  },
              { label: 'Active',      value: stats.active,      color: 'bg-green-50 text-green-700'    },
              { label: 'Suspended',   value: stats.suspended,   color: 'bg-red-50 text-red-700'        },
            ].map(s => (
              <div key={s.label} className={`card ${s.color} py-3`}>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs font-medium mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="card flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 flex-1 min-w-48">
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, email or phone…"
                className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400" />
            </div>
            <div className="flex gap-2">
              {['ALL','CUSTOMER','TECHNICIAN','ADMIN'].map(r => (
                <button key={r} onClick={() => setRole(r)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${roleFilter === r ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {r === 'ALL' ? 'All Roles' : r}
                </button>
              ))}
            </div>
            <button onClick={() => refetch()} className="inline-flex items-center gap-1.5 text-sm text-gray-500 border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* User list */}
          <div className="card overflow-hidden p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-14 bg-gray-50 rounded-xl animate-pulse" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16">
                <User className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No users found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {filtered.map(u => {
                  const isOpen = expanded === u.id
                  const initials = `${u.firstName[0]}${u.lastName[0]}`
                  return (
                    <div key={u.id}>
                      <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => setExpanded(isOpen ? null : u.id)}>
                        {/* Avatar */}
                        <div className="flex-shrink-0">
                          {u.avatarUrl
                            ? <img src={u.avatarUrl} className="w-10 h-10 rounded-full object-cover" alt="" />
                            : <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white text-sm font-bold">{initials}</div>
                          }
                        </div>
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-gray-900 text-sm">{u.firstName} {u.lastName}</p>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_COLOR[u.role] ?? 'bg-gray-100 text-gray-600'}`}>{u.role}</span>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[u.status] ?? 'bg-gray-100 text-gray-600'}`}>{u.status.replace(/_/g,' ')}</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">{u.email ?? u.phone ?? '—'} · Joined {formatDate(u.createdAt)}</p>
                        </div>
                        {/* Quick actions */}
                        <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                          {u.status === 'ACTIVE' && (
                            <button onClick={() => actionMutation.mutate({ id: u.id, action: 'suspend' })}
                              disabled={actionMutation.isPending}
                              className="text-xs text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg font-semibold transition-colors">
                              Suspend
                            </button>
                          )}
                          {u.status === 'SUSPENDED' && (
                            <button onClick={() => actionMutation.mutate({ id: u.id, action: 'activate' })}
                              disabled={actionMutation.isPending}
                              className="text-xs text-green-600 bg-green-50 hover:bg-green-100 border border-green-200 px-3 py-1.5 rounded-lg font-semibold transition-colors">
                              Activate
                            </button>
                          )}
                          {['PENDING_VERIFICATION','PENDING_ADMIN_REVIEW'].includes(u.status) && (
                            <button onClick={() => actionMutation.mutate({ id: u.id, action: 'activate' })}
                              disabled={actionMutation.isPending}
                              className="text-xs text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-200 px-3 py-1.5 rounded-lg font-semibold transition-colors">
                              Activate
                            </button>
                          )}
                        </div>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
                      </div>

                      {/* Expanded detail */}
                      {isOpen && (
                        <div className="bg-gray-50 border-t border-gray-100 px-5 py-4 space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div><span className="text-gray-400">ID</span><p className="font-mono text-gray-700 mt-0.5">{u.id.slice(0,16)}…</p></div>
                            {u.email && <div><span className="text-gray-400 flex items-center gap-1"><Mail className="w-3 h-3" /> Email</span><p className="font-semibold text-gray-700 mt-0.5">{u.email}</p></div>}
                            {u.phone && <div><span className="text-gray-400 flex items-center gap-1"><Phone className="w-3 h-3" /> Phone</span><p className="font-semibold text-gray-700 mt-0.5">{u.phone}</p></div>}
                            {u.role === 'TECHNICIAN' && (
                              <>
                                {u.specialization && <div><span className="text-gray-400 flex items-center gap-1"><Briefcase className="w-3 h-3" /> Specialization</span><p className="font-semibold text-gray-700 mt-0.5">{u.specialization}</p></div>}
                                <div><span className="text-gray-400">Trust Score</span><p className="font-semibold text-gray-700 mt-0.5">{u.trustScore ?? 0}/100</p></div>
                                <div><span className="text-gray-400">Avg Rating</span><p className="font-semibold text-gray-700 mt-0.5">{u.avgRating ?? 0}</p></div>
                                <div><span className="text-gray-400">Jobs Done</span><p className="font-semibold text-gray-700 mt-0.5">{u.totalJobs ?? 0}</p></div>
                              </>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {u.status !== 'DEACTIVATED' && (
                              <button onClick={() => actionMutation.mutate({ id: u.id, action: 'deactivate' })}
                                disabled={actionMutation.isPending}
                                className="inline-flex items-center gap-1.5 text-xs text-orange-600 bg-orange-50 border border-orange-200 hover:bg-orange-100 px-3 py-1.5 rounded-lg font-semibold transition-colors">
                                <XCircle className="w-3.5 h-3.5" /> Deactivate
                              </button>
                            )}
                            {u.role !== 'ADMIN' && (
                              <button
                                onClick={() => { if (confirm(`Delete ${u.firstName} ${u.lastName}? This cannot be undone.`)) deleteMutation.mutate(u.id) }}
                                disabled={deleteMutation.isPending}
                                className="inline-flex items-center gap-1.5 text-xs text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 px-3 py-1.5 rounded-lg font-semibold transition-colors">
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
