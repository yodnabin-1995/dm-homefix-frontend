import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { jobApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/utils'
import { Briefcase, CheckCircle, Clock, MapPin, ChevronRight, Loader2, TrendingUp, AlertCircle } from 'lucide-react'
import { useT } from '../../hooks/useTranslation'
import toast from 'react-hot-toast'

interface Job {
  id: string; status: string; createdAt: string;
  completedAt?: string; finalAmount?: number;
  bookingId?: string; location?: string; serviceCategoryId?: string;
}

const STATUS_STEPS: Record<string, { next: string; label: string; color: string }> = {
  ASSIGNED:            { next: 'TECHNICIAN_EN_ROUTE', label: 'jobs.markEnRoute', color: 'bg-blue-600 hover:bg-blue-700'   },
  TECHNICIAN_EN_ROUTE: { next: 'IN_PROGRESS',         label: 'jobs.startJob',    color: 'bg-orange-500 hover:bg-orange-600' },
  IN_PROGRESS:         { next: 'COMPLETED',            label: 'jobs.completeJob', color: 'bg-green-600 hover:bg-green-700'  },
}

const STATUS_ICON: Record<string, { icon: React.ComponentType<{ className?: string }>; bg: string; color: string }> = {
  ASSIGNED:            { icon: Clock,         bg: 'bg-blue-50',   color: 'text-blue-600'   },
  TECHNICIAN_EN_ROUTE: { icon: TrendingUp,    bg: 'bg-orange-50', color: 'text-orange-600' },
  IN_PROGRESS:         { icon: TrendingUp,    bg: 'bg-primary-50',color: 'text-primary-600' },
  COMPLETED:           { icon: CheckCircle,   bg: 'bg-green-50',  color: 'text-green-600'  },
  CANCELLED:           { icon: AlertCircle,   bg: 'bg-red-50',    color: 'text-red-500'    },
}

export default function JobsPage() {
  const qc = useQueryClient()
  const { t } = useT()

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['my-jobs'],
    queryFn: () => jobApi.get('/jobs/my').then(r => r.data),
  })

  const updateStatus = useMutation({
    mutationFn: ({ jobId, status }: { jobId: string; status: string }) =>
      jobApi.patch(`/jobs/${jobId}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-jobs'] }); toast.success('Job status updated') },
    onError:   () => toast.error('Failed to update status'),
  })

  const active    = jobs.filter(j => ['ASSIGNED','TECHNICIAN_EN_ROUTE','IN_PROGRESS'].includes(j.status))
  const completed = jobs.filter(j => j.status === 'COMPLETED')
  const earnings  = completed.reduce((s, j) => s + (j.finalAmount ?? 0), 0)

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={t('jobs.title')} subtitle={t('jobs.subtitle')} />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: t('jobs.totalJobs'),  value: jobs.length,         iconBg: 'bg-primary-50', iconColor: 'text-primary-600', Icon: Briefcase  },
              { label: t('jobs.activeNow'),  value: active.length,       iconBg: 'bg-orange-50',  iconColor: 'text-orange-600',  Icon: TrendingUp },
              { label: t('jobs.completed'),  value: completed.length,    iconBg: 'bg-green-50',   iconColor: 'text-green-600',   Icon: CheckCircle},
            ].map(({ label, value, iconBg, iconColor, Icon }) => (
              <div key={label} className="card flex items-center gap-4">
                <div className={`${iconBg} rounded-xl p-3 flex-shrink-0`}>
                  <Icon className={`w-6 h-6 ${iconColor}`} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  <p className="text-xl font-bold text-gray-900">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Active jobs alert */}
          {active.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-orange-600" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-orange-800 text-sm">{active.length} job{active.length > 1 ? 's' : ''} need your attention</p>
                <p className="text-xs text-orange-600">Update the status to keep customers informed</p>
              </div>
            </div>
          )}

          {/* Earnings card */}
          {earnings > 0 && (
            <div className="card bg-gradient-to-r from-primary-600 to-primary-800 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-primary-200 text-sm font-medium">Total Earnings</p>
                  <p className="text-3xl font-bold mt-1">ETB {earnings.toLocaleString()}</p>
                  <p className="text-primary-200 text-xs mt-1">From {completed.length} completed jobs</p>
                </div>
                <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center">
                  <CheckCircle className="w-7 h-7 text-white" />
                </div>
              </div>
            </div>
          )}

          {/* Jobs list */}
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="card flex items-center gap-4 animate-pulse">
                  <div className="w-12 h-12 bg-gray-100 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-1/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                  <div className="h-8 w-24 bg-gray-100 rounded-full" />
                </div>
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="card empty-state">
              <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mb-4">
                <Briefcase className="w-8 h-8 text-primary-300" />
              </div>
              <h3 className="text-base font-bold text-gray-700 mb-1">No jobs yet</h3>
              <p className="text-sm text-gray-400 mb-5 max-w-xs text-center">
                Once you&apos;re verified and customers book you, your jobs will appear here.
              </p>
              <Link to="/dashboard/verification" className="btn-primary">
                Check Verification Status
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {jobs.map(j => {
                const stepCfg   = STATUS_STEPS[j.status]
                const iconCfg   = STATUS_ICON[j.status] ?? STATUS_ICON['ASSIGNED']
                const Icon      = iconCfg.icon
                return (
                  <div key={j.id} className="card hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">

                      {/* Status icon */}
                      <div className={`w-12 h-12 ${iconCfg.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-6 h-6 ${iconCfg.color}`} />
                      </div>

                      {/* Job info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-gray-900 text-sm">
                            {j.serviceCategoryId ?? 'Job'}{' '}
                            <span className="font-mono text-xs text-gray-400">#{j.id.slice(0,8)}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {formatDateTime(j.createdAt)}
                          </span>
                          {j.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {j.location}
                            </span>
                          )}
                          {j.completedAt && (
                            <span className="text-green-600 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Completed {formatDateTime(j.completedAt)}
                            </span>
                          )}
                          {j.finalAmount ? (
                            <span className="font-semibold text-gray-700">ETB {j.finalAmount}</span>
                          ) : null}
                        </div>
                      </div>

                      {/* Right: status + action */}
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <StatusBadge status={j.status} />
                        {stepCfg && (
                          <button
                            onClick={() => updateStatus.mutate({ jobId: j.id, status: stepCfg.next })}
                            disabled={updateStatus.isPending}
                            className={`inline-flex items-center gap-1.5 text-xs text-white font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60 ${stepCfg.color}`}>
                            {updateStatus.isPending
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              : <ChevronRight className="w-3.5 h-3.5" />}
                            {stepCfg.label}
                          </button>
                        )}
                      </div>
                    </div>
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
