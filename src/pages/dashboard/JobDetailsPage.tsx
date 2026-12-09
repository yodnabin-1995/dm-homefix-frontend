import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { jobService } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { formatDateTime } from '../../lib/utils'
import {
  ArrowLeft, MapPin, Calendar, FileText, Loader2,
  Navigation, PlayCircle, CheckCircle, Clock,
  Briefcase, TrendingUp, CheckCircle2, Phone,
  Banknote, Camera, AlertTriangle, ChevronRight,
} from 'lucide-react'
import { useT } from '../../hooks/useTranslation'
import toast from 'react-hot-toast'

interface Job {
  id: string
  bookingId: string
  technicianId: string
  status: string
  finalAmount?: number
  createdAt: string
  updatedAt: string
  serviceCategoryId?: string
  location?: string
  statusHistory?: { fromStatus: string; toStatus: string; createdAt: string }[]
  booking?: {
    serviceCategoryId: string
    problemDescription: string
    location: string
    preferredSchedule: string
    imageUrls?: string[]
    images?: string[]
  }
  customer?: {
    firstName: string
    lastName: string
    phone?: string
    avatarUrl?: string
  }
}

const STATUS_FLOW = [
  { key: 'ASSIGNED',            label: 'Assigned',    icon: Briefcase,   color: 'bg-gray-500'   },
  { key: 'TECHNICIAN_EN_ROUTE', label: 'On My Way',   icon: Navigation,  color: 'bg-blue-500'   },
  { key: 'IN_PROGRESS',         label: 'In Progress', icon: TrendingUp,  color: 'bg-orange-500' },
  { key: 'COMPLETED',           label: 'Completed',   icon: CheckCircle2,color: 'bg-green-500'  },
]

const ACTION_CONFIG: Record<string, { label: string; icon: typeof Navigation; gradient: string; nextStatus: string }> = {
  ASSIGNED:            { label: 'Mark On My Way',   icon: Navigation,  gradient: 'from-blue-600 to-blue-700',   nextStatus: 'TECHNICIAN_EN_ROUTE' },
  TECHNICIAN_EN_ROUTE: { label: 'Start Work',       icon: PlayCircle,  gradient: 'from-orange-500 to-orange-600',nextStatus: 'IN_PROGRESS'         },
  IN_PROGRESS:         { label: 'Complete Job',     icon: CheckCircle, gradient: 'from-green-600 to-green-700', nextStatus: 'COMPLETED'            },
}

function StatusPill({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    ASSIGNED:            'bg-gray-100 text-gray-700 border-gray-200',
    TECHNICIAN_EN_ROUTE: 'bg-blue-50 text-blue-700 border-blue-200',
    IN_PROGRESS:         'bg-orange-50 text-orange-700 border-orange-200',
    COMPLETED:           'bg-green-50 text-green-700 border-green-200',
    CANCELLED:           'bg-red-50 text-red-700 border-red-200',
  }
  const label = STATUS_FLOW.find(s => s.key === status)?.label ?? status.replace('_', ' ')
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg[status] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'IN_PROGRESS' ? 'bg-orange-500 animate-pulse' : status === 'COMPLETED' ? 'bg-green-500' : status === 'TECHNICIAN_EN_ROUTE' ? 'bg-blue-500' : 'bg-gray-400'}`} />
      {label}
    </span>
  )
}

export default function JobDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  useT() // kept for future i18n use

  const { data: job, isLoading } = useQuery<Job>({
    queryKey: ['job', id],
    queryFn: () => jobService.get(id!),
    enabled: !!id,
  })

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => jobService.updateStatus(id!, status),
    onSuccess: (_, newStatus) => {
      qc.invalidateQueries({ queryKey: ['job', id] })
      qc.invalidateQueries({ queryKey: ['my-jobs'] })
      const labels: Record<string, string> = {
        TECHNICIAN_EN_ROUTE: 'You\'re on your way! Customer has been notified.',
        IN_PROGRESS: 'Work started. Good luck!',
        COMPLETED: 'Job completed! Great work.',
      }
      toast.success(labels[newStatus] ?? 'Status updated')
    },
    onError: () => toast.error('Failed to update status. Please try again.'),
  })

  /* ── Loading ── */
  if (isLoading) return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Job Details" />
        <div className="dashboard-content space-y-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
      </main>
    </div>
  )

  if (!job) return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Job Details" />
        <div className="dashboard-content">
          <div className="card text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-gray-500 font-medium mb-4">Job not found</p>
            <button onClick={() => navigate('/dashboard/jobs')} className="btn-primary">Back to Jobs</button>
          </div>
        </div>
      </main>
    </div>
  )

  const serviceName     = job.serviceCategoryId || job.booking?.serviceCategoryId || 'Job'
  const location        = job.location          || job.booking?.location          || null
  const photos          = job.booking?.imageUrls ?? job.booking?.images ?? []
  const currentStepIdx  = STATUS_FLOW.findIndex(s => s.key === job.status)
  const action          = ACTION_CONFIG[job.status]
  const isCompleted     = job.status === 'COMPLETED'
  const isCancelled     = job.status === 'CANCELLED'

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={serviceName} subtitle="Job Details" />

        <div className="dashboard-content">

          {/* Back */}
          <button onClick={() => navigate('/dashboard/jobs')}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors group mb-2">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Back to Jobs
          </button>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* ── LEFT: main content ── */}
            <div className="xl:col-span-2 space-y-5">

              {/* Job hero card */}
              <div className="card overflow-hidden p-0">
                {/* Colour top bar based on status */}
                <div className={`h-1.5 w-full ${
                  isCompleted ? 'bg-green-500' :
                  job.status === 'IN_PROGRESS' ? 'bg-orange-500' :
                  job.status === 'TECHNICIAN_EN_ROUTE' ? 'bg-blue-500' : 'bg-primary-500'
                }`} />

                <div className="p-6">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                        isCompleted ? 'bg-green-100' : job.status === 'IN_PROGRESS' ? 'bg-orange-100' : 'bg-primary-100'
                      }`}>
                        <Briefcase className={`w-7 h-7 ${isCompleted ? 'text-green-600' : job.status === 'IN_PROGRESS' ? 'text-orange-600' : 'text-primary-600'}`} />
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold text-gray-900">{serviceName}</h2>
                        <p className="text-sm text-gray-400 mt-0.5">Job ID: <span className="font-mono text-xs">{job.id.slice(0, 8)}…</span></p>
                      </div>
                    </div>
                    <StatusPill status={job.status} />
                  </div>

                  {/* Info grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {location && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-4 h-4 text-primary-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-gray-400">Location</p>
                          <p className="text-sm font-semibold text-gray-800 truncate">{location}</p>
                        </div>
                      </div>
                    )}
                    {job.booking?.preferredSchedule && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-4 h-4 text-primary-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-gray-400">Scheduled</p>
                          <p className="text-sm font-semibold text-gray-800">{formatDateTime(job.booking.preferredSchedule)}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                      <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center flex-shrink-0">
                        <Clock className="w-4 h-4 text-primary-500" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Created</p>
                        <p className="text-sm font-semibold text-gray-800">{formatDateTime(job.createdAt)}</p>
                      </div>
                    </div>
                    {job.finalAmount && (
                      <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
                        <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center flex-shrink-0">
                          <Banknote className="w-4 h-4 text-green-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Earned</p>
                          <p className="text-sm font-bold text-green-700">ETB {job.finalAmount.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Problem description */}
                  {job.booking?.problemDescription && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Problem Description</p>
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed">{job.booking.problemDescription}</p>
                    </div>
                  )}

                  {/* Problem photos */}
                  {photos.length > 0 && (
                    <div className="mt-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Camera className="w-4 h-4 text-gray-400" />
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Problem Photos ({photos.length})</p>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {photos.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noreferrer"
                            className="aspect-square rounded-xl overflow-hidden hover:opacity-90 transition-opacity border border-gray-100">
                            <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status update card */}
              {!isCompleted && !isCancelled && action && (
                <div className="card">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-5">Update Job Status</p>

                  {/* Stepper */}
                  <div className="flex items-start mb-6">
                    {STATUS_FLOW.map((step, idx) => {
                      const done    = idx < currentStepIdx
                      const current = idx === currentStepIdx
                      const Icon    = step.icon
                      return (
                        <div key={step.key} className="flex items-center flex-1 last:flex-none">
                          <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                              done    ? 'bg-green-500 text-white shadow-sm' :
                              current ? 'bg-primary-600 text-white ring-4 ring-primary-100 shadow-md' :
                                        'bg-gray-100 text-gray-400'
                            }`}>
                              {done ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                            </div>
                            <p className={`text-xs font-semibold text-center w-16 leading-tight ${
                              current ? 'text-primary-700' : done ? 'text-green-600' : 'text-gray-400'
                            }`}>{step.label}</p>
                          </div>
                          {idx < STATUS_FLOW.length - 1 && (
                            <div className={`flex-1 h-0.5 mx-2 mb-5 rounded-full transition-all ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* What happens next hint */}
                  <div className="flex items-center gap-2 p-3 bg-primary-50 rounded-xl mb-4 text-sm text-primary-700">
                    <ChevronRight className="w-4 h-4 flex-shrink-0" />
                    <span>
                      {job.status === 'ASSIGNED' && 'Press the button below to let the customer know you\'re on the way.'}
                      {job.status === 'TECHNICIAN_EN_ROUTE' && 'You\'ve arrived — tap to start the job and begin the timer.'}
                      {job.status === 'IN_PROGRESS' && 'Once all work is done, mark the job complete to trigger payment.'}
                    </span>
                  </div>

                  <button
                    onClick={() => updateStatusMutation.mutate(action.nextStatus)}
                    disabled={updateStatusMutation.isPending}
                    className={`w-full flex items-center justify-center gap-2.5 py-4 rounded-xl text-white font-bold text-base transition-all disabled:opacity-60 shadow-lg bg-gradient-to-r ${action.gradient}`}
                  >
                    {updateStatusMutation.isPending
                      ? <><Loader2 className="w-5 h-5 animate-spin" /> Updating…</>
                      : <><action.icon className="w-5 h-5" /> {action.label}</>
                    }
                  </button>
                </div>
              )}

              {/* Completed state */}
              {isCompleted && (
                <div className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 text-center py-10">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                  <h3 className="font-extrabold text-green-800 text-xl mb-1">Job Completed!</h3>
                  <p className="text-sm text-green-600 mb-4">Great work. Payment has been processed.</p>
                  {job.finalAmount && (
                    <div className="inline-flex items-center gap-2 bg-green-100 border border-green-200 rounded-full px-5 py-2">
                      <Banknote className="w-4 h-4 text-green-700" />
                      <span className="font-bold text-green-800 text-lg">ETB {job.finalAmount.toLocaleString()}</span>
                      <span className="text-xs text-green-600">earned</span>
                    </div>
                  )}
                </div>
              )}

              {/* Cancelled state */}
              {isCancelled && (
                <div className="card bg-red-50 border-red-200 text-center py-8">
                  <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                  <p className="font-bold text-red-700">This job was cancelled</p>
                </div>
              )}
            </div>

            {/* ── RIGHT: sidebar ── */}
            <div className="space-y-5">

              {/* Customer card */}
              {job.customer && (
                <div className="card">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Customer</p>
                  <div className="flex items-center gap-3 mb-4">
                    {job.customer.avatarUrl
                      ? <img src={job.customer.avatarUrl} className="w-12 h-12 rounded-full object-cover flex-shrink-0" alt="" />
                      : <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold flex-shrink-0">
                          {job.customer.firstName[0]}{job.customer.lastName[0]}
                        </div>
                    }
                    <div>
                      <p className="font-bold text-gray-900">{job.customer.firstName} {job.customer.lastName}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Customer</p>
                    </div>
                  </div>
                  {job.customer.phone && (
                    <a href={`tel:${job.customer.phone}`}
                      className="flex items-center gap-2.5 p-3 bg-gray-50 rounded-xl hover:bg-primary-50 transition-colors group">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <Phone className="w-4 h-4 text-primary-500" />
                      </div>
                      <span className="text-sm font-semibold text-gray-700 group-hover:text-primary-600 transition-colors">{job.customer.phone}</span>
                    </a>
                  )}
                </div>
              )}

              {/* Quick stats */}
              <div className="card">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Job Info</p>
                <div className="space-y-3">
                  {[
                    { label: 'Job ID',      value: job.id.slice(0, 8) + '…',           mono: true  },
                    { label: 'Booking ID',  value: job.bookingId.slice(0, 8) + '…',    mono: true  },
                    { label: 'Created',     value: formatDateTime(job.createdAt),       mono: false },
                    { label: 'Last Update', value: formatDateTime(job.updatedAt),       mono: false },
                  ].map(({ label, value, mono }) => (
                    <div key={label} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-gray-400">{label}</span>
                      <span className={`text-xs font-semibold text-gray-700 text-right ${mono ? 'font-mono' : ''}`}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline */}
              <div className="card">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Timeline</p>
                <div className="space-y-3">
                  {/* Always show created */}
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Briefcase className="w-3.5 h-3.5 text-primary-600" />
                      </div>
                      <div className="w-0.5 flex-1 bg-gray-100 mt-1" />
                    </div>
                    <div className="pb-3">
                      <p className="text-xs font-semibold text-gray-700">Job Assigned</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(job.createdAt)}</p>
                    </div>
                  </div>

                  {/* Status history entries */}
                  {job.statusHistory?.map((h, i) => {
                    const stepCfg = STATUS_FLOW.find(s => s.key === h.toStatus)
                    const Icon = stepCfg?.icon ?? CheckCircle
                    const isLast = i === (job.statusHistory!.length - 1)
                    return (
                      <div key={i} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                            h.toStatus === 'COMPLETED' ? 'bg-green-100' : 'bg-gray-100'
                          }`}>
                            <Icon className={`w-3.5 h-3.5 ${h.toStatus === 'COMPLETED' ? 'text-green-600' : 'text-gray-500'}`} />
                          </div>
                          {!isLast && <div className="w-0.5 flex-1 bg-gray-100 mt-1" />}
                        </div>
                        <div className="pb-3">
                          <p className="text-xs font-semibold text-gray-700">
                            {stepCfg?.label ?? h.toStatus.replace('_', ' ')}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(h.createdAt)}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
