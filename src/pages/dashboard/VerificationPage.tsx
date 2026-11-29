import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tvApi, accountApi } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import StatusBadge from '../../components/StatusBadge'
import TrustScoreBadge from '../../components/TrustScoreBadge'
import {
  Shield, CheckCircle, Loader2, Upload, FileText,
  Clock, AlertCircle, ChevronRight, Phone, MapPin, Briefcase,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Application {
  id: string; status: string; bio: string; experienceYears: number;
  serviceArea: string; serviceCategories: string[]; phoneNumber?: string;
  nationalIdUrl?: string; certificateUrl?: string; profilePhotoUrl?: string;
  submittedAt?: string; reviewedAt?: string; adminNotes?: string; rejectionReason?: string;
  decisions: { id: string; decision: string; reason?: string; createdAt: string }[];
}

const CATEGORIES = ['Plumbing','Electrical','Painting','Carpentry','Cleaning','AC Repair','Appliance Repair','Masonry','Welding','Other']

const STATUS_INFO: Record<string, { icon: React.ComponentType<{className?: string}>; color: string; bg: string; title: string; desc: string }> = {
  DRAFT:                { icon: Clock,       color: 'text-gray-600',   bg: 'bg-gray-50',   title: 'Draft',                   desc: 'Fill in all sections and submit when ready.'          },
  PENDING_REVIEW:       { icon: Clock,       color: 'text-orange-600', bg: 'bg-orange-50', title: 'Under Review',            desc: 'Admin is reviewing your application. Usually 1-2 days.' },
  RESUBMITTED:          { icon: Clock,       color: 'text-blue-600',   bg: 'bg-blue-50',   title: 'Resubmitted',             desc: 'Your updated application is being reviewed.'            },
  INFORMATION_REQUESTED:{ icon: AlertCircle, color: 'text-yellow-700', bg: 'bg-yellow-50', title: 'More Info Needed',        desc: 'Admin needs more information. Update and resubmit.'     },
  APPROVED:             { icon: CheckCircle, color: 'text-green-700',  bg: 'bg-green-50',  title: 'Approved & Verified',     desc: 'You are verified! Customers can now book you.'          },
  REJECTED:             { icon: AlertCircle, color: 'text-red-600',    bg: 'bg-red-50',    title: 'Application Rejected',    desc: 'See the reason below and start a new application.'      },
  REVOKED:              { icon: AlertCircle, color: 'text-red-700',    bg: 'bg-red-50',    title: 'Verification Revoked',    desc: 'Contact support for details.'                           },
  SUSPENDED:            { icon: AlertCircle, color: 'text-orange-700', bg: 'bg-orange-50', title: 'Temporarily Suspended',   desc: 'Your verification is temporarily suspended.'            },
}

function DocUploadField({
  label, description, fieldKey, value, onChange,
}: {
  label: string; description: string; fieldKey: string;
  value: string; onChange: (url: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { toast.error('Max file size is 10 MB'); return }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('document', file)   // field name must match backend 'document'
      const { data } = await tvApi.post('/verification/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      // Store the objectKey — backend returns { objectKey, url }
      onChange(data.objectKey || data.url || '')
      toast.success(`${label} uploaded!`)
    } catch { toast.error(`Failed to upload ${label}`) }
    finally { setUploading(false); if (ref.current) ref.current.value = '' }
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label} <span className="text-red-500">*</span></label>
      <p className="text-xs text-gray-400 mb-2">{description}</p>
      <div
        onClick={() => ref.current?.click()}
        className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors flex items-center gap-3 ${
          value ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50 hover:border-primary-300 hover:bg-primary-50'
        }`}
      >
        {uploading ? (
          <Loader2 className="w-5 h-5 text-primary-500 animate-spin flex-shrink-0" />
        ) : value ? (
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
        ) : (
          <Upload className="w-5 h-5 text-gray-400 flex-shrink-0" />
        )}
        <div className="min-w-0">
          <p className={`text-sm font-medium ${value ? 'text-green-700' : 'text-gray-600'}`}>
            {uploading ? 'Uploading...' : value ? 'Uploaded — click to replace' : 'Click to upload'}
          </p>
          {value && <p className="text-xs text-gray-400 truncate">{value.split('/').pop()}</p>}
        </div>
      </div>
      <input ref={ref} type="file" className="hidden" accept="image/*,.pdf" onChange={handleFile} />
    </div>
  )
}

export default function VerificationPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    bio: '', phoneNumber: '', serviceArea: '', experienceYears: 0,
    serviceCategories: [] as string[], nationalIdUrl: '', certificateUrl: '',
    profilePhotoUrl: '', documentRefs: [] as string[],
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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-verification'] }); toast.success('Application submitted for review!') },
    onError: () => toast.error('Failed to submit'),
  })

  const app = apps[0] as Application | undefined
  const info = app ? STATUS_INFO[app.status] ?? STATUS_INFO['DRAFT'] : null

  function toggleCategory(cat: string) {
    setForm(f => ({
      ...f,
      serviceCategories: f.serviceCategories.includes(cat)
        ? f.serviceCategories.filter(c => c !== cat)
        : f.serviceCategories.length < 5 ? [...f.serviceCategories, cat] : f.serviceCategories,
    }))
  }

  async function handleCreate() {
    if (!form.bio || !form.serviceArea || !form.phoneNumber || form.serviceCategories.length === 0) {
      toast.error('Fill in all required fields'); return
    }
    if (!form.nationalIdUrl) { toast.error('National ID document is required'); return }
    if (!form.certificateUrl) { toast.error('Trade certificate is required'); return }

    setSubmitting(true)
    try {
      const { data: draft } = await tvApi.post('/verification/applications', {
        bio: form.bio, experienceYears: Number(form.experienceYears),
        serviceCategories: form.serviceCategories, serviceArea: form.serviceArea,
        phoneNumber: form.phoneNumber, nationalIdUrl: form.nationalIdUrl,
        certificateUrl: form.certificateUrl, profilePhotoUrl: form.profilePhotoUrl,
        documentRefs: form.documentRefs,
      })
      await tvApi.post(`/verification/applications/${draft.id}/submit`)
      qc.invalidateQueries({ queryKey: ['my-verification'] })
      toast.success('Application submitted for admin review!')
    } catch (err: unknown) {
      const msg = (err as {response?: {data?: {message?: string}}})?.response?.data?.message
      toast.error(msg || 'Submission failed')
    } finally { setSubmitting(false) }
  }

  const steps = ['Personal Info', 'Documents', 'Services', 'Review & Submit']
  const isUser = (user as { trustScore?: number })

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto p-6">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Shield className="w-6 h-6 text-primary-600" /> Verification
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">Complete verification to receive bookings</p>
            </div>
            {(isUser as {trustScore?: number})?.trustScore != null && (
              <TrustScoreBadge score={(isUser as {trustScore?: number}).trustScore!} size="md" showLabel />
            )}
          </div>

          {/* Eligibility banner */}
          {eligibility && (
            <div className={`card mb-5 flex items-center gap-4 border-l-4 ${
              eligibility.eligible ? 'border-green-500 bg-green-50' : 'border-orange-400 bg-orange-50'
            }`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                eligibility.eligible ? 'bg-green-100' : 'bg-orange-100'
              }`}>
                {eligibility.eligible
                  ? <CheckCircle className="w-6 h-6 text-green-600" />
                  : <Shield className="w-6 h-6 text-orange-500" />}
              </div>
              <div>
                <p className={`font-bold text-sm ${eligibility.eligible ? 'text-green-800' : 'text-orange-800'}`}>
                  {eligibility.eligible ? 'Verified & Eligible for Bookings' : 'Not Yet Eligible'}
                </p>
                <p className={`text-xs mt-0.5 ${eligibility.eligible ? 'text-green-700' : 'text-orange-700'}`}>
                  Status: <strong>{eligibility.status ?? 'No application yet'}</strong>
                </p>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="card h-40 animate-pulse bg-gray-100" />
          ) : app ? (
            /* ── Existing application ── */
            <div className="space-y-5">

              {/* Status card */}
              {info && (
                <div className={`card flex items-start gap-4 border-l-4 ${
                  app.status === 'APPROVED' ? 'border-green-500' :
                  app.status.includes('REJECT') || app.status === 'REVOKED' ? 'border-red-500' : 'border-orange-400'
                } ${info.bg}`}>
                  <info.icon className={`w-6 h-6 mt-0.5 flex-shrink-0 ${info.color}`} />
                  <div>
                    <p className={`font-bold text-sm ${info.color}`}>{info.title}</p>
                    <p className={`text-xs mt-0.5 ${info.color} opacity-80`}>{info.desc}</p>
                  </div>
                </div>
              )}

              {/* Application details */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-900">Your Application</h2>
                  <StatusBadge status={app.status} />
                </div>

                <div className="space-y-3">
                  {[
                    { icon: FileText, label: 'Bio',             value: app.bio },
                    { icon: Briefcase,label: 'Experience',      value: `${app.experienceYears} years` },
                    { icon: MapPin,   label: 'Service Area',    value: app.serviceArea },
                    { icon: Phone,    label: 'Phone',           value: app.phoneNumber ?? '—' },
                    { icon: Briefcase,label: 'Categories',      value: app.serviceCategories?.join(', ') },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
                      <Icon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span className="text-xs text-gray-500 w-24 flex-shrink-0">{label}</span>
                      <span className="text-sm font-medium text-gray-800 flex-1">{value}</span>
                    </div>
                  ))}
                </div>

                {/* Documents */}
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Documents</p>
                  {[
                    ['National ID', app.nationalIdUrl],
                    ['Certificate', app.certificateUrl],
                    ['Profile Photo', app.profilePhotoUrl],
                  ].map(([label, url]) => (
                    <div key={label} className="flex items-center gap-2 text-sm">
                      {url
                        ? <CheckCircle className="w-4 h-4 text-green-500" />
                        : <div className="w-4 h-4 rounded-full border-2 border-gray-300" />}
                      <span className={url ? 'text-green-700 font-medium' : 'text-gray-400'}>{label}</span>
                      {url && <a href={url} target="_blank" rel="noreferrer" className="text-primary-600 text-xs hover:underline ml-auto">View</a>}
                    </div>
                  ))}
                </div>

                {/* Admin notes / rejection reason */}
                {app.adminNotes && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-xl text-xs text-blue-800">
                    <p className="font-semibold mb-1">Admin Note:</p>
                    <p>{app.adminNotes}</p>
                  </div>
                )}
                {app.rejectionReason && (
                  <div className="mt-3 p-3 bg-red-50 rounded-xl text-xs text-red-800">
                    <p className="font-semibold mb-1">Rejection Reason:</p>
                    <p>{app.rejectionReason}</p>
                  </div>
                )}

                {/* Decisions history */}
                {app.decisions?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Review History</p>
                    {app.decisions.map(d => (
                      <div key={d.id} className={`p-3 rounded-xl text-xs ${
                        d.decision === 'APPROVED' ? 'bg-green-50 text-green-800' :
                        d.decision === 'REJECTED' ? 'bg-red-50 text-red-800' : 'bg-orange-50 text-orange-800'
                      }`}>
                        <p className="font-bold">{d.decision}</p>
                        {d.reason && <p className="mt-0.5 opacity-80">{d.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Submit button for DRAFT */}
                {app.status === 'DRAFT' && (
                  <button onClick={() => submitApp.mutate(app.id)} disabled={submitApp.isPending}
                    className="mt-5 w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
                    {submitApp.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit for Review
                  </button>
                )}
              </div>
            </div>

          ) : (
            /* ── New application form ── */
            <div>
              {/* Step indicator */}
              <div className="flex items-center gap-0 mb-6">
                {steps.map((s, i) => (
                  <div key={s} className="flex items-center flex-1 last:flex-none">
                    <button onClick={() => setStep(i)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        i === step ? 'bg-primary-600 text-white' :
                        i < step ? 'text-green-700 bg-green-50' : 'text-gray-400'
                      }`}>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold border ${
                        i === step ? 'bg-white text-primary-600 border-white' :
                        i < step ? 'bg-green-500 text-white border-green-500' : 'border-gray-300 text-gray-400'
                      }`}>{i < step ? '✓' : i + 1}</span>
                      <span className="hidden sm:inline">{s}</span>
                    </button>
                    {i < steps.length - 1 && <div className={`h-0.5 flex-1 mx-1 ${i < step ? 'bg-green-400' : 'bg-gray-200'}`} />}
                  </div>
                ))}
              </div>

              {/* Step 0 — Personal Info */}
              {step === 0 && (
                <div className="card space-y-4">
                  <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-3">Personal Information</h2>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input className="input pl-9" placeholder="+251 9XX XXX XXX"
                        value={form.phoneNumber} onChange={e => setForm(f=>({...f,phoneNumber:e.target.value}))} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Service Area <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input className="input pl-9" placeholder="e.g. Kebele 05, Debre Markos"
                        value={form.serviceArea} onChange={e => setForm(f=>({...f,serviceArea:e.target.value}))} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Years of Experience <span className="text-red-500">*</span></label>
                    <input type="number" min={0} max={50} className="input"
                      value={form.experienceYears} onChange={e => setForm(f=>({...f,experienceYears:Number(e.target.value)}))} />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Professional Bio <span className="text-red-500">*</span></label>
                    <p className="text-xs text-gray-400 mb-2">Describe your skills, training and what makes your work good — 100 to 500 characters</p>
                    <textarea rows={4} className="input resize-none" maxLength={500}
                      placeholder="e.g. I am a licensed plumber with 8 years of experience in Debre Markos. I completed my TVET training at Debre Markos Polytechnic..."
                      value={form.bio} onChange={e => setForm(f=>({...f,bio:e.target.value}))} />
                    <p className="text-xs text-gray-400 mt-1 text-right">{form.bio.length}/500</p>
                  </div>

                  <button onClick={() => setStep(1)} disabled={!form.bio || !form.serviceArea || !form.phoneNumber || form.bio.length < 50}
                    className="w-full btn-primary flex items-center justify-center gap-2 py-3 disabled:opacity-40 disabled:cursor-not-allowed">
                    Continue <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Step 1 — Documents */}
              {step === 1 && (
                <div className="card space-y-5">
                  <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-3">Identity Documents</h2>

                  <div className="bg-blue-50 rounded-xl p-4 text-xs text-blue-800">
                    <p className="font-semibold mb-1">Why we need these documents</p>
                    <ul className="space-y-1">
                      <li>✓ Verifies your identity is real and matches your profile</li>
                      <li>✓ Confirms you have the professional training for the services you offer</li>
                      <li>✓ Protects customers from unqualified technicians</li>
                    </ul>
                  </div>

                  <DocUploadField
                    label="National ID Card (Front & Back)"
                    description="Ethiopian national ID card — both sides in one photo or PDF. Max 10 MB."
                    fieldKey="nationalIdUrl"
                    value={form.nationalIdUrl}
                    onChange={url => setForm(f=>({...f,nationalIdUrl:url}))}
                  />

                  <DocUploadField
                    label="Trade / Vocational Certificate"
                    description="TVET certificate, university degree, or apprenticeship completion letter relevant to your service. Max 10 MB."
                    fieldKey="certificateUrl"
                    value={form.certificateUrl}
                    onChange={url => setForm(f=>({...f,certificateUrl:url}))}
                  />

                  <DocUploadField
                    label="Face / Profile Photo"
                    description="A clear photo of your face — must match your National ID. JPEG or PNG only."
                    fieldKey="profilePhotoUrl"
                    value={form.profilePhotoUrl}
                    onChange={url => setForm(f=>({...f,profilePhotoUrl:url}))}
                  />

                  <div className="flex gap-3">
                    <button onClick={() => setStep(0)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={() => setStep(2)} disabled={!form.nationalIdUrl || !form.certificateUrl}
                      className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 disabled:opacity-40 disabled:cursor-not-allowed">
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2 — Services */}
              {step === 2 && (
                <div className="card space-y-5">
                  <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-3">Services You Offer</h2>
                  <p className="text-sm text-gray-500">Select all services you are trained and certified to perform. Max 5.</p>

                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map(cat => {
                      const selected = form.serviceCategories.includes(cat)
                      return (
                        <button key={cat} type="button" onClick={() => toggleCategory(cat)}
                          className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all text-left ${
                            selected ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-200'
                          }`}>
                          {selected && <CheckCircle className="w-4 h-4 flex-shrink-0" />}
                          {cat}
                        </button>
                      )
                    })}
                  </div>

                  {form.serviceCategories.length > 0 && (
                    <p className="text-xs text-primary-600 font-medium">
                      Selected: {form.serviceCategories.join(', ')}
                    </p>
                  )}

                  <div className="flex gap-3">
                    <button onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={() => setStep(3)} disabled={form.serviceCategories.length === 0}
                      className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 disabled:opacity-40 disabled:cursor-not-allowed">
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3 — Review & Submit */}
              {step === 3 && (
                <div className="card space-y-4">
                  <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-3">Review & Submit</h2>

                  <div className="space-y-2">
                    {[
                      ['Phone', form.phoneNumber],
                      ['Service Area', form.serviceArea],
                      ['Experience', `${form.experienceYears} years`],
                      ['Services', form.serviceCategories.join(', ')],
                    ].map(([l,v]) => (
                      <div key={l} className="flex justify-between py-2 border-b border-gray-50 text-sm">
                        <span className="text-gray-500">{l}</span>
                        <span className="font-medium text-right max-w-[200px]">{v}</span>
                      </div>
                    ))}
                    <div className="py-2 border-b border-gray-50">
                      <span className="text-sm text-gray-500 block mb-1">Bio</span>
                      <span className="text-sm font-medium line-clamp-3">{form.bio}</span>
                    </div>
                    <div className="flex flex-col gap-1 py-2">
                      <span className="text-sm text-gray-500">Documents</span>
                      {[['National ID', form.nationalIdUrl],['Certificate', form.certificateUrl],['Face Photo', form.profilePhotoUrl]].map(([l,v])=>(
                        <div key={l} className="flex items-center gap-1.5 text-xs">
                          {v ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-300" />}
                          <span className={v ? 'text-green-700' : 'text-gray-400'}>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-xs text-orange-800">
                    <p className="font-bold mb-1">Before you submit</p>
                    <ul className="space-y-0.5">
                      <li>✓ All information is accurate and truthful</li>
                      <li>✓ Documents are clear and readable</li>
                      <li>✓ Your face photo matches your National ID</li>
                      <li>✓ You are genuinely trained in the services selected</li>
                    </ul>
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">Back</button>
                    <button onClick={handleCreate} disabled={submitting}
                      className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 disabled:opacity-60">
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {submitting ? 'Submitting...' : 'Submit Application'}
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

