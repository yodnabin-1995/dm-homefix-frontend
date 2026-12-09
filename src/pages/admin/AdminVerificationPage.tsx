import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tvApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { formatDate } from '../../lib/utils'
import {
  Shield, CheckCircle, XCircle, AlertCircle, Clock,
  ChevronDown, ChevronUp, User, Loader2,
  Eye, RefreshCw, Briefcase, MapPin,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Application {
  id: string
  technicianId: string
  status: string
  bio: string
  experienceYears: number
  serviceArea: string
  serviceCategories: string[]
  phoneNumber?: string
  nationalIdUrl?: string
  certificateUrl?: string
  profilePhotoUrl?: string
  documentRefs?: string[]
  adminNotes?: string
  rejectionReason?: string
  submittedAt?: string
  reviewedAt?: string
  decisions: { id: string; decision: string; reason?: string; createdAt: string; adminId: string }[]
}

const STATUS_CFG: Record<string, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  DRAFT:                 { label: 'Draft',              color: 'bg-gray-100 text-gray-700',    icon: Clock        },
  PENDING_REVIEW:        { label: 'Pending Review',     color: 'bg-orange-100 text-orange-700',icon: Clock        },
  RESUBMITTED:           { label: 'Resubmitted',        color: 'bg-blue-100 text-blue-700',    icon: RefreshCw    },
  INFORMATION_REQUESTED: { label: 'Info Requested',     color: 'bg-yellow-100 text-yellow-700',icon: AlertCircle  },
  APPROVED:              { label: 'Approved',           color: 'bg-green-100 text-green-700',  icon: CheckCircle  },
  REJECTED:              { label: 'Rejected',           color: 'bg-red-100 text-red-700',      icon: XCircle      },
  REVOKED:               { label: 'Revoked',            color: 'bg-red-100 text-red-700',      icon: XCircle      },
  SUSPENDED:             { label: 'Suspended',          color: 'bg-orange-100 text-orange-700',icon: AlertCircle  },
}

type Decision = 'APPROVED' | 'REJECTED' | 'INFORMATION_REQUESTED' | 'SUSPENDED' | 'REVOKED'

export default function AdminVerificationPage() {
  const qc = useQueryClient()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [decisionState, setDecisionState] = useState<Record<string, { decision: Decision; reason: string }>>({})
  const [presignUrls, setPresignUrls] = useState<Record<string, string>>({})

  const { data: applications = [], isLoading, refetch } = useQuery<Application[]>({
    queryKey: ['admin-verifications'],
    queryFn: () => tvApi.get('/verification/applications/all').then(r => r.data),
  })

  const reviewMutation = useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: string; reason?: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision, reason }),
    onSuccess: (_, { decision }) => {
      qc.invalidateQueries({ queryKey: ['admin-verifications'] })
      toast.success(`Application ${decision.toLowerCase()} successfully`)
    },
    onError: () => toast.error('Failed to submit decision'),
  })

  async function getDocUrl(objectKey: string): Promise<string> {
    if (presignUrls[objectKey]) return presignUrls[objectKey]
    try {
      const { data } = await tvApi.post('/verification/documents/presign', { objectKey })
      setPresignUrls(prev => ({ ...prev, [objectKey]: data.url }))
      return data.url
    } catch {
      toast.error('Could not load document')
      return ''
    }
  }

  async function openDoc(objectKey: string) {
    const url = await getDocUrl(objectKey)
    if (url) window.open(url, '_blank')
  }

  const pending = applications.filter(a => ['PENDING_REVIEW', 'RESUBMITTED'].includes(a.status))
  const others  = applications.filter(a => !['PENDING_REVIEW', 'RESUBMITTED'].includes(a.status))

  function getDecision(id: string) {
    return decisionState[id] ?? { decision: 'APPROVED' as Decision, reason: '' }
  }
  function setDecision(id: string, patch: Partial<{ decision: Decision; reason: string }>) {
    setDecisionState(prev => ({ ...prev, [id]: { ...getDecision(id), ...patch } }))
  }

  function renderApp(app: Application) {
    const cfg = STATUS_CFG[app.status] ?? STATUS_CFG.DRAFT
    const Icon = cfg.icon
    const isOpen = expanded === app.id
    const dec = getDecision(app.id)
    const canReview = ['PENDING_REVIEW', 'RESUBMITTED'].includes(app.status)
    const canSuspend = app.status === 'APPROVED'

    return (
      <div key={app.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:border-primary-200 transition-colors">
        {/* Header row */}
        <div
          className="flex items-center gap-4 p-5 cursor-pointer"
          onClick={() => setExpanded(isOpen ? null : app.id)}
        >
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-primary-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-bold text-gray-900 text-sm">Tech ID: <span className="font-mono text-xs text-gray-500">{app.technicianId.slice(0, 12)}…</span></p>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.color}`}>
                <Icon className="w-3 h-3" /> {cfg.label}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-400">
              <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{app.serviceCategories.join(', ')}</span>
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{app.serviceArea}</span>
              {app.submittedAt && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Submitted {formatDate(app.submittedAt)}</span>}
            </div>
          </div>
          {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
        </div>

        {/* Expanded content */}
        {isOpen && (
          <div className="border-t border-gray-50 p-5 space-y-5">

            {/* Bio + details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Bio</p>
                <p className="text-gray-700 leading-relaxed">{app.bio}</p>
              </div>
              <div className="space-y-2">
                <div><span className="text-xs text-gray-400">Experience</span><p className="font-semibold text-gray-800">{app.experienceYears} years</p></div>
                <div><span className="text-xs text-gray-400">Phone</span><p className="font-semibold text-gray-800">{app.phoneNumber ?? '—'}</p></div>
                <div><span className="text-xs text-gray-400">Service Area</span><p className="font-semibold text-gray-800">{app.serviceArea}</p></div>
              </div>
            </div>

            {/* Documents */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Documents</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: app.nationalIdUrl,   label: 'National ID'   },
                  { key: app.certificateUrl,  label: 'Certificate'   },
                  { key: app.profilePhotoUrl, label: 'Profile Photo' },
                  ...(app.documentRefs ?? []).map((k, i) => ({ key: k, label: `Document ${i + 1}` })),
                ].filter(d => d.key).map(doc => (
                  <button key={doc.key} onClick={() => openDoc(doc.key!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 hover:bg-primary-100 border border-primary-200 text-primary-700 text-xs font-semibold rounded-xl transition-colors">
                    <Eye className="w-3.5 h-3.5" /> {doc.label}
                  </button>
                ))}
                {!app.nationalIdUrl && !app.certificateUrl && !app.profilePhotoUrl && (app.documentRefs ?? []).length === 0 && (
                  <p className="text-xs text-gray-400 italic">No documents uploaded</p>
                )}
              </div>
            </div>

            {/* Previous decisions */}
            {app.decisions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Decision History</p>
                <div className="space-y-2">
                  {app.decisions.map(d => (
                    <div key={d.id} className="flex items-start gap-2 text-xs p-2 bg-gray-50 rounded-lg">
                      <span className={`font-bold flex-shrink-0 ${d.decision === 'APPROVED' ? 'text-green-600' : d.decision === 'REJECTED' ? 'text-red-600' : 'text-orange-600'}`}>
                        {d.decision.replace('_', ' ')}
                      </span>
                      {d.reason && <span className="text-gray-600">— {d.reason}</span>}
                      <span className="ml-auto text-gray-400 flex-shrink-0">{formatDate(d.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin notes */}
            {app.adminNotes && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
                <p className="text-xs font-semibold text-yellow-700 mb-1">Admin Notes</p>
                <p className="text-sm text-yellow-800">{app.adminNotes}</p>
              </div>
            )}

            {/* Decision form */}
            {(canReview || canSuspend) && (
              <div className="border-t border-gray-100 pt-4 space-y-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Make a Decision</p>
                <div className="flex flex-wrap gap-2">
                  {canReview && (
                    <>
                      {(['APPROVED', 'REJECTED', 'INFORMATION_REQUESTED'] as Decision[]).map(d => (
                        <button key={d} onClick={() => setDecision(app.id, { decision: d })}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            dec.decision === d
                              ? d === 'APPROVED'   ? 'bg-green-600 text-white border-green-600'
                              : d === 'REJECTED'   ? 'bg-red-600 text-white border-red-600'
                              : 'bg-orange-500 text-white border-orange-500'
                              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                          }`}>
                          {d === 'APPROVED' ? '✓ Approve' : d === 'REJECTED' ? '✕ Reject' : '? Request Info'}
                        </button>
                      ))}
                    </>
                  )}
                  {canSuspend && (
                    <button onClick={() => setDecision(app.id, { decision: 'SUSPENDED' })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        dec.decision === 'SUSPENDED' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200'
                      }`}>
                      Suspend
                    </button>
                  )}
                </div>

                {dec.decision !== 'APPROVED' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Reason / Notes {dec.decision === 'REJECTED' || dec.decision === 'INFORMATION_REQUESTED' ? <span className="text-red-400">*</span> : ''}
                    </label>
                    <textarea rows={2}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                      placeholder={dec.decision === 'INFORMATION_REQUESTED' ? 'Explain what additional information is needed…' : 'Provide a reason…'}
                      value={dec.reason}
                      onChange={e => setDecision(app.id, { reason: e.target.value })}
                    />
                  </div>
                )}

                <button
                  onClick={() => reviewMutation.mutate({ id: app.id, decision: dec.decision, reason: dec.reason || undefined })}
                  disabled={reviewMutation.isPending || (dec.decision !== 'APPROVED' && !dec.reason.trim())}
                  className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold px-5 py-2.5 rounded-xl transition-colors text-sm"
                >
                  {reviewMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : <>Submit Decision</>}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Verification Review" subtitle="Manage technician applications" />
        <div className="dashboard-content">

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Pending Review', value: applications.filter(a => a.status === 'PENDING_REVIEW').length,  color: 'text-orange-600 bg-orange-50' },
              { label: 'Resubmitted',    value: applications.filter(a => a.status === 'RESUBMITTED').length,     color: 'text-blue-600 bg-blue-50'    },
              { label: 'Approved',       value: applications.filter(a => a.status === 'APPROVED').length,        color: 'text-green-600 bg-green-50'  },
              { label: 'Total',          value: applications.length,                                              color: 'text-gray-700 bg-gray-50'    },
            ].map(s => (
              <div key={s.label} className={`card ${s.color} py-4`}>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-sm font-medium mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Refresh */}
          <div className="flex justify-end">
            <button onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 font-medium border border-gray-200 px-3 py-1.5 rounded-xl hover:bg-gray-50 transition-colors">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-20 animate-pulse bg-gray-50" />)}</div>
          ) : (
            <>
              {/* Pending section */}
              {pending.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    Needs Review ({pending.length})
                  </h2>
                  <div className="space-y-3">{pending.map(renderApp)}</div>
                </div>
              )}

              {/* Others */}
              {others.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold text-gray-500 mb-3 mt-2">All Applications ({others.length})</h2>
                  <div className="space-y-3">{others.map(renderApp)}</div>
                </div>
              )}

              {applications.length === 0 && (
                <div className="card text-center py-16">
                  <Shield className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="font-semibold text-gray-600">No verification applications yet</p>
                  <p className="text-sm text-gray-400 mt-1">Applications will appear here when technicians submit them.</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
