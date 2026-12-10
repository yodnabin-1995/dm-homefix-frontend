import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tvApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import TrustScoreBadge from '../../components/TrustScoreBadge'
import { useT } from '../../hooks/useTranslation'
import {
  Shield, CheckCircle, Loader2, Upload, FileText,
  Clock, AlertCircle, ChevronRight, Phone, MapPin,
  Briefcase, Info, Eye,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Application {
  id: string; status: string; bio: string; experienceYears: number;
  serviceArea: string; serviceCategories: string[]; phoneNumber?: string;
  nationalIdUrl?: string; nationalIdFrontUrl?: string; nationalIdBackUrl?: string
  certificateUrl?: string; profilePhotoUrl?: string;
  submittedAt?: string; reviewedAt?: string; adminNotes?: string; rejectionReason?: string;
  decisions: { id: string; decision: string; reason?: string; createdAt: string }[];
}

const CATEGORIES = ['Plumbing','Electrical','Painting','Carpentry','Cleaning','AC Repair','Appliance Repair','Masonry','Welding','Other']

const STATUS_INFO: Record<string, {
  icon: React.ComponentType<{ className?: string }>;
  textColor: string; bgColor: string; borderColor: string;
  title: string; desc: string;
}> = {
  DRAFT:                { icon: Clock,        textColor: 'text-gray-700',   bgColor: 'bg-gray-50',    borderColor: 'border-gray-300',   title: 'Draft — Not Submitted',         desc: 'Complete all steps and submit when ready.'                   },
  PENDING_REVIEW:       { icon: Clock,        textColor: 'text-orange-700', bgColor: 'bg-orange-50',  borderColor: 'border-orange-300', title: 'Under Admin Review',            desc: 'Your application is being reviewed. Typically takes 1–2 days.'  },
  RESUBMITTED:          { icon: Clock,        textColor: 'text-blue-700',   bgColor: 'bg-blue-50',    borderColor: 'border-blue-300',   title: 'Resubmitted — Under Review',    desc: 'Your updated application is being reviewed.'                  },
  INFORMATION_REQUESTED:{ icon: AlertCircle,  textColor: 'text-yellow-700', bgColor: 'bg-yellow-50',  borderColor: 'border-yellow-400', title: 'More Information Needed',       desc: 'The admin has requested additional information from you.'     },
  APPROVED:             { icon: CheckCircle,  textColor: 'text-green-700',  bgColor: 'bg-green-50',   borderColor: 'border-green-400',  title: 'Application Approved',          desc: 'You are verified! Customers can now book your services.'      },
  REJECTED:             { icon: AlertCircle,  textColor: 'text-red-700',    bgColor: 'bg-red-50',     borderColor: 'border-red-400',    title: 'Application Rejected',          desc: 'Review the reason below and start a new application.'         },
  REVOKED:              { icon: AlertCircle,  textColor: 'text-red-700',    bgColor: 'bg-red-50',     borderColor: 'border-red-400',    title: 'Verification Revoked',          desc: 'Contact support for details on this decision.'                },
  SUSPENDED:            { icon: AlertCircle,  textColor: 'text-orange-700', bgColor: 'bg-orange-50',  borderColor: 'border-orange-400', title: 'Verification Suspended',        desc: 'Your verification is temporarily suspended.'                  },
}

function DocUploadField({ label, description, value, onChange }: {
  label: string; description: string; value: string; onChange: (url: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    if (file.size > 10 * 1024 * 1024) { toast.error('Max file size is 10 MB'); return }
    setUploading(true)
    try {
      const fd = new FormData(); fd.append('document', file)
      const { data } = await tvApi.post('/verification/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      onChange(data.objectKey || data.url || '')
      toast.success(`${label} uploaded!`)
    } catch { toast.error(`Failed to upload ${label}`) }
    finally { setUploading(false); if (ref.current) ref.current.value = '' }
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label} <span className="text-red-500">*</span>
      </label>
      <p className="text-xs text-gray-400 mb-2">{description}</p>
      <div
        onClick={() => ref.current?.click()}
        className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all flex items-center gap-3 ${
          value
            ? 'border-green-300 bg-green-50 hover:bg-green-100'
            : 'border-gray-200 bg-gray-50 hover:border-primary-400 hover:bg-primary-50'
        }`}>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${value ? 'bg-green-100' : 'bg-gray-100'}`}>
          {uploading ? <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
            : value   ? <CheckCircle className="w-4 h-4 text-green-600" />
            :            <Upload className="w-4 h-4 text-gray-400" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${value ? 'text-green-700' : 'text-gray-600'}`}>
            {uploading ? 'Uploading…' : value ? 'Uploaded — click to replace' : 'Click to upload file'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {value ? value.split('/').pop()?.slice(0, 40) : 'JPEG, PNG or PDF · Max 10 MB'}
          </p>
        </div>
      </div>
      <input ref={ref} type="file" className="hidden" accept="image/*,.pdf" onChange={handleFile} />
    </div>
  )
}

const STEPS = ['Personal Info', 'Documents', 'Services', 'Review & Submit']

export default function VerificationPage() {
  const { user } = useAuthStore()
  const { t } = useT()
  const qc = useQueryClient()
  const trustScore = (user as { trustScore?: number })?.trustScore

  const [step, setStep] = useState(0)
  const [presignCache, setPresignCache] = useState<Record<string, string>>({})

  async function openDoc(objectKey: string) {
    if (!objectKey) return
    if (presignCache[objectKey]) { window.open(presignCache[objectKey], '_blank'); return }
    try {
      const { data } = await tvApi.post('/verification/documents/presign', { objectKey })
      setPresignCache(prev => ({ ...prev, [objectKey]: data.url }))
      window.open(data.url, '_blank')
    } catch { toast.error('Could not load document. Please try again.') }
  }
  const [form, setForm] = useState({
    bio: '', phoneNumber: '', serviceArea: '', experienceYears: 0,
    serviceCategories: [] as string[],
    nationalIdUrl: '', nationalIdFrontUrl: '', nationalIdBackUrl: '',
    certificateUrl: '', profilePhotoUrl: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const { data: apps = [], isLoading } = useQuery<Application[]>({
    queryKey: ['my-verification'],
    queryFn: () => tvApi.get('/verification/applications/my').then(r => r.data),
  })

  const { data: eligibility } = useQuery<{ eligible: boolean; status: string | null }>({
    queryKey: ['eligibility', user?.id],
    queryFn: () => tvApi.get(`/verification/eligibility/${user?.id}`).then(r => r.data),
    enabled: !!user?.id,
  })

  const submitApp = useMutation({
    mutationFn: (id: string) => tvApi.post(`/verification/applications/${id}/submit`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-verification'] }); toast.success('Submitted for review!') },
    onError: () => toast.error('Submission failed'),
  })

  const app  = apps[0] as Application | undefined
  const info = app ? STATUS_INFO[app.status] ?? STATUS_INFO['DRAFT'] : null

  function toggleCategory(cat: string) {
    setForm(f => ({
      ...f,
      serviceCategories: f.serviceCategories.includes(cat)
        ? f.serviceCategories.filter(c => c !== cat)
        : f.serviceCategories.length < 5 ? [...f.serviceCategories, cat] : f.serviceCategories,
    }))
  }

  async function handleSubmit() {
    if (!form.bio || !form.serviceArea || !form.phoneNumber || form.serviceCategories.length === 0) {
      toast.error('Fill in all required fields'); return
    }
    if (!form.nationalIdFrontUrl) { toast.error('National ID front side is required'); return }
    if (!form.nationalIdBackUrl)  { toast.error('National ID back side is required');  return }
    if (!form.certificateUrl) { toast.error('Trade certificate is required'); return }
    setSubmitting(true)
    try {
      const payload = {
        bio: form.bio, experienceYears: Number(form.experienceYears),
        serviceCategories: form.serviceCategories, serviceArea: form.serviceArea,
        phoneNumber: form.phoneNumber, nationalIdUrl: form.nationalIdFrontUrl,
        nationalIdFrontUrl: form.nationalIdFrontUrl, nationalIdBackUrl: form.nationalIdBackUrl,
        certificateUrl: form.certificateUrl, profilePhotoUrl: form.profilePhotoUrl,
      }

      if (app?.status === 'INFORMATION_REQUESTED') {
        // Resubmit existing application
        await tvApi.patch(`/verification/applications/${app.id}/resubmit`, payload)
        qc.invalidateQueries({ queryKey: ['my-verification'] })
        toast.success('Application resubmitted for admin review!')
      } else {
        // Create new draft and submit
        const { data: draft } = await tvApi.post('/verification/applications', payload)
        await tvApi.post(`/verification/applications/${draft.id}/submit`)
        qc.invalidateQueries({ queryKey: ['my-verification'] })
        toast.success('Application submitted for admin review!')
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || 'Submission failed')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={t('verification.title')} subtitle={t('verification.subtitle')} />
        <div className="max-w-2xl mx-auto p-6 space-y-5">

          {/* Trust score badge */}
          {trustScore != null && (
            <div className="flex justify-end">
              <TrustScoreBadge score={trustScore} size="md" showLabel />
            </div>
          )}

          {/* Eligibility banner */}
          {eligibility && (
            <div className={`rounded-2xl border-l-4 p-4 flex items-center gap-4 ${
              eligibility.eligible
                ? 'bg-green-50 border-green-500'
                : 'bg-orange-50 border-orange-400'
            }`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                eligibility.eligible ? 'bg-green-100' : 'bg-orange-100'
              }`}>
                {eligibility.eligible
                  ? <CheckCircle className="w-5 h-5 text-green-600" />
                  : <Shield className="w-5 h-5 text-orange-500" />}
              </div>
              <div>
                <p className={`font-bold text-sm ${eligibility.eligible ? 'text-green-800' : 'text-orange-800'}`}>
                  {eligibility.eligible ? t('verification.eligible') : t('verification.notEligible')}
                </p>
                <p className={`text-xs mt-0.5 ${eligibility.eligible ? 'text-green-600' : 'text-orange-600'}`}>
                  {t('verification.appStatus')}: <strong>{eligibility.status ?? t('verification.noApp')}</strong>
                </p>
              </div>
            </div>
          )}

          {/* Loading */}
          {isLoading && <div className="card h-40 skeleton" />}

          {/* Existing application */}
          {!isLoading && app && info && (
            <div className="space-y-4">

              {/* Status card */}
              <div className={`rounded-2xl border-l-4 p-4 flex items-start gap-4 ${info.bgColor} ${info.borderColor}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/50`}>
                  <info.icon className={`w-5 h-5 ${info.textColor}`} />
                </div>
                <div>
                  <p className={`font-bold text-sm ${info.textColor}`}>{info.title}</p>
                  <p className={`text-xs mt-0.5 opacity-80 ${info.textColor}`}>{info.desc}</p>
                </div>
              </div>

              {/* Application detail card */}
              <div className="card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-gray-900">Application Details</h2>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${info.bgColor} ${info.textColor}`}>
                    {app.status.replace(/_/g,' ')}
                  </span>
                </div>

                {/* Info rows */}
                <div className="space-y-2">
                  {[
                    { icon: Briefcase, label: 'Experience', value: `${app.experienceYears} years` },
                    { icon: MapPin,    label: 'Service Area', value: app.serviceArea },
                    { icon: Phone,     label: 'Phone', value: app.phoneNumber ?? '—' },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                      <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-xs text-gray-500 w-24 flex-shrink-0">{label}</span>
                      <span className="text-sm font-medium text-gray-800">{value}</span>
                    </div>
                  ))}
                </div>

                {/* Services */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 mb-2">Services</p>
                  <div className="flex flex-wrap gap-2">
                    {app.serviceCategories?.map(c => (
                      <span key={c} className="skill-tag">{c}</span>
                    ))}
                  </div>
                </div>

                {/* Bio */}
                {app.bio && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Professional Bio</p>
                    <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-xl p-3">{app.bio}</p>
                  </div>
                )}

                {/* Documents */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Documents Submitted</p>
                  <div className="space-y-2">
                    {[
                      { label: 'National ID — Front',  url: app.nationalIdFrontUrl ?? app.nationalIdUrl },
                      { label: 'National ID — Back',   url: app.nationalIdBackUrl                       },
                      { label: 'Trade Certificate',    url: app.certificateUrl                          },
                      { label: 'Face / Profile Photo', url: app.profilePhotoUrl                         },
                    ].map(({ label, url }) => (
                      <div key={label} className={`flex items-center gap-3 p-3 rounded-xl ${url ? 'bg-green-50' : 'bg-gray-50'}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${url ? 'bg-green-100' : 'bg-gray-100'}`}>
                          {url ? <CheckCircle className="w-4 h-4 text-green-600" /> : <FileText className="w-4 h-4 text-gray-400" />}
                        </div>
                        <span className={`text-sm font-medium flex-1 ${url ? 'text-green-700' : 'text-gray-400'}`}>{label}</span>
                        {url && (
                          <button onClick={() => openDoc(url)}
                            className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                            <Eye className="w-3 h-3" /> View
                          </button>
                        )}
                        {!url && <span className="text-xs text-gray-400">Not provided</span>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Admin notes / rejection */}
                {app.adminNotes && (
                  <div className="p-4 bg-blue-50 rounded-xl flex items-start gap-3">
                    <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-blue-800 mb-1">Admin Note</p>
                      <p className="text-xs text-blue-700">{app.adminNotes}</p>
                    </div>
                  </div>
                )}
                {app.rejectionReason && (
                  <div className="p-4 bg-red-50 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-red-800 mb-1">Rejection Reason</p>
                      <p className="text-xs text-red-700">{app.rejectionReason}</p>
                    </div>
                  </div>
                )}

                {/* Decision history */}
                {app.decisions?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Review History</p>
                    <div className="space-y-2">
                      {app.decisions.map(d => (
                        <div key={d.id} className={`p-3 rounded-xl text-xs ${
                          d.decision === 'APPROVED' ? 'bg-green-50 text-green-800' :
                          d.decision === 'REJECTED' ? 'bg-red-50 text-red-800' : 'bg-orange-50 text-orange-800'
                        }`}>
                          <p className="font-bold">{d.decision.replace(/_/g,' ')}</p>
                          {d.reason && <p className="mt-0.5 opacity-80">{d.reason}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submit for draft */}
                {app.status === 'DRAFT' && (
                  <button onClick={() => submitApp.mutate(app.id)} disabled={submitApp.isPending}
                    className="btn-primary w-full py-3 justify-center">
                    {submitApp.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Application for Review
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Resubmit form — shown for REJECTED, REVOKED, and INFORMATION_REQUESTED */}
          {!isLoading && (!app || ['REJECTED', 'REVOKED', 'INFORMATION_REQUESTED'].includes(app?.status ?? '')) && (
            <div className="space-y-5">

              {/* INFORMATION_REQUESTED — prominent banner showing what admin needs */}
              {app?.status === 'INFORMATION_REQUESTED' && (
                <div className="card border-yellow-300 bg-yellow-50">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold text-yellow-800 text-sm">Admin Request: Additional Information Needed</p>
                      {app.adminNotes ? (
                        <div className="mt-2 p-3 bg-white border border-yellow-200 rounded-xl">
                          <p className="text-sm text-yellow-900 font-medium">What the admin needs:</p>
                          <p className="text-sm text-yellow-800 mt-1 leading-relaxed">{app.adminNotes}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-yellow-700 mt-1">Please update your application with any missing or corrected information below, then resubmit.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* REJECTED/REVOKED banner */}
              {app && ['REJECTED', 'REVOKED'].includes(app.status) && (
                <div className="card bg-orange-50 border border-orange-200">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-orange-800 text-sm">Start a New Application</p>
                      <p className="text-xs text-orange-700 mt-0.5">Your previous application was {app.status.toLowerCase()}. Fill in the form below to apply again with updated information.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* How it works info */}
              <div className="card bg-primary-50 border border-primary-100">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-primary-800 space-y-1">
                    <p className="font-bold text-sm">How verification works</p>
                    <p>1. Fill in your personal info, upload documents, select services</p>
                    <p>2. Submit — admin reviews your application (1–2 business days)</p>
                    <p>3. Once approved, your profile goes live and customers can book you</p>
                  </div>
                </div>
              </div>

              {/* Step indicator */}
              <div className="card p-4">
                <div className="flex items-center gap-0">
                  {STEPS.map((s, i) => (
                    <div key={s} className="flex items-center flex-1 last:flex-none">
                      <button onClick={() => i < step ? setStep(i) : undefined}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          i === step ? 'bg-primary-600 text-white' :
                          i < step   ? 'text-green-700 bg-green-50 cursor-pointer' : 'text-gray-400 cursor-default'
                        }`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold border flex-shrink-0 ${
                          i === step ? 'bg-white text-primary-600 border-white' :
                          i < step   ? 'bg-green-500 text-white border-green-500' : 'border-gray-300 text-gray-400'
                        }`}>{i < step ? '✓' : i + 1}</span>
                        <span className="hidden sm:inline whitespace-nowrap">{s}</span>
                      </button>
                      {i < STEPS.length - 1 && (
                        <div className={`h-0.5 flex-1 mx-1 ${i < step ? 'bg-green-400' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 0 — Personal Info */}
              {step === 0 && (
                <div className="card space-y-4">
                  <h2 className="font-bold text-gray-900 pb-3 border-b border-gray-100">Personal Information</h2>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input className="input pl-9" placeholder="+251 9XX XXX XXX" value={form.phoneNumber}
                        onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Service Area <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input className="input pl-9" placeholder="e.g. Kebele 05, Debre Markos" value={form.serviceArea}
                        onChange={e => setForm(f => ({ ...f, serviceArea: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Years of Experience <span className="text-red-500">*</span></label>
                    <input type="number" min={0} max={50} className="input" value={form.experienceYears}
                      onChange={e => setForm(f => ({ ...f, experienceYears: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Professional Bio <span className="text-red-500">*</span>
                      <span className="text-gray-400 font-normal ml-1">(min. 50 chars)</span>
                    </label>
                    <textarea rows={4} className="input resize-none" maxLength={500}
                      placeholder="e.g. I am a licensed electrician with 6 years of experience in Debre Markos. Trained at Debre Markos Polytechnic..."
                      value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} />
                    <p className="text-xs text-gray-400 mt-1 text-right">{form.bio.length}/500</p>
                  </div>
                  <button onClick={() => setStep(1)}
                    disabled={!form.bio || !form.serviceArea || !form.phoneNumber || form.bio.length < 50}
                    className="btn-primary w-full py-3 justify-center disabled:opacity-40 disabled:cursor-not-allowed">
                    Continue <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Step 1 — Documents */}
              {step === 1 && (
                <div className="card space-y-5">
                  <h2 className="font-bold text-gray-900 pb-3 border-b border-gray-100">Identity Documents</h2>
                  <div className="p-4 bg-blue-50 rounded-xl text-xs text-blue-800 space-y-1">
                    <p className="font-semibold">Why we need these documents</p>
                    <p>✓ Verifies your identity matches your profile</p>
                    <p>✓ Confirms professional training for the services you offer</p>
                    <p>✓ Protects customers from unqualified service providers</p>
                  </div>
                  <DocUploadField label="National ID Card — Front Side"
                    description="Clear photo of the FRONT of your Ethiopian national ID. Max 10 MB."
                    value={form.nationalIdFrontUrl} onChange={url => setForm(f => ({ ...f, nationalIdFrontUrl: url, nationalIdUrl: url }))} />
                  <DocUploadField label="National ID Card — Back Side"
                    description="Clear photo of the BACK of your Ethiopian national ID. Max 10 MB."
                    value={form.nationalIdBackUrl} onChange={url => setForm(f => ({ ...f, nationalIdBackUrl: url }))} />
                  <DocUploadField label="Trade / Vocational Certificate"
                    description="TVET certificate, university degree, or apprenticeship letter. Max 10 MB."
                    value={form.certificateUrl} onChange={url => setForm(f => ({ ...f, certificateUrl: url }))} />
                  <DocUploadField label="Face / Profile Photo"
                    description="A clear photo of your face — must match your National ID. JPEG or PNG only."
                    value={form.profilePhotoUrl} onChange={url => setForm(f => ({ ...f, profilePhotoUrl: url }))} />
                  <div className="flex gap-3">
                    <button onClick={() => setStep(0)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={() => setStep(2)} disabled={!form.nationalIdUrl || !form.certificateUrl}
                      className="btn-primary flex-1 py-3 justify-center disabled:opacity-40 disabled:cursor-not-allowed">
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2 — Services */}
              {step === 2 && (
                <div className="card space-y-5">
                  <h2 className="font-bold text-gray-900 pb-3 border-b border-gray-100">Services You Offer</h2>
                  <p className="text-sm text-gray-500">Select all services you are trained and certified to perform. Maximum 5.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map(cat => {
                      const sel = form.serviceCategories.includes(cat)
                      return (
                        <button key={cat} type="button" onClick={() => toggleCategory(cat)}
                          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all text-left ${
                            sel ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-200 hover:bg-primary-50/50'
                          }`}>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${sel ? 'bg-primary-600 border-primary-600' : 'border-gray-300'}`}>
                            {sel && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                          </div>
                          {cat}
                        </button>
                      )
                    })}
                  </div>
                  {form.serviceCategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.serviceCategories.map(c => (
                        <span key={c} className="skill-tag">{c}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-3">
                    <button onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={() => setStep(3)} disabled={form.serviceCategories.length === 0}
                      className="btn-primary flex-1 py-3 justify-center disabled:opacity-40 disabled:cursor-not-allowed">
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3 — Review & Submit */}
              {step === 3 && (
                <div className="card space-y-5">
                  <h2 className="font-bold text-gray-900 pb-3 border-b border-gray-100">Review & Submit</h2>

                  <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                    {[
                      { label: 'Phone',      value: form.phoneNumber },
                      { label: 'Area',       value: form.serviceArea },
                      { label: 'Experience', value: `${form.experienceYears} years` },
                      { label: 'Services',   value: form.serviceCategories.join(', ') },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between text-sm">
                        <span className="text-gray-500 w-24">{label}</span>
                        <span className="font-medium text-gray-900 text-right flex-1">{value}</span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">Bio</p>
                      <p className="text-sm text-gray-700 line-clamp-3">{form.bio}</p>
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500 mb-2">Documents</p>
                      {[['National ID', form.nationalIdUrl],['Certificate', form.certificateUrl],['Face Photo', form.profilePhotoUrl]].map(([l,v]) => (
                        <div key={l} className="flex items-center gap-2 text-xs mb-1">
                          {v ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-300" />}
                          <span className={v ? 'text-green-700' : 'text-gray-400'}>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl text-xs text-orange-800">
                    <p className="font-bold mb-2">Declaration</p>
                    <p>By submitting, I confirm that all information is accurate, documents are genuine, and I am genuinely trained to perform the selected services.</p>
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={handleSubmit} disabled={submitting}
                      className="btn-primary flex-1 py-3 justify-center disabled:opacity-60">
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {submitting ? 'Submitting…' : app?.status === 'INFORMATION_REQUESTED' ? 'Resubmit with Updated Info' : 'Submit Application'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
