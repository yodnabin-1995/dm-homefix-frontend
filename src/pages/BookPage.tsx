import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { bookingService, catalogApi, accountApi } from '../lib/api'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import {
  CalendarCheck, MapPin, FileText, Loader2, ChevronRight,
  CheckCircle, User, Wrench, ArrowLeft, Star, Shield,
  Zap, Clock, Award, Plug, Paintbrush, Wind, Tv,
  Layers, Droplets, Hammer, Trash2, Camera, X, Image as ImageIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'

const STEPS = [
  { label: 'Service',  desc: 'Pick a service type'   },
  { label: 'Details',  desc: 'Describe your problem' },
  { label: 'Photos',   desc: 'Upload problem photos' },
  { label: 'Schedule', desc: 'Choose date & time'    },
  { label: 'Confirm',  desc: 'Review & submit'       },
]

const CAT_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  'plumbing':         { icon: Droplets,   color: 'text-blue-600',    bg: 'bg-blue-50'    },
  'electrical':       { icon: Plug,       color: 'text-yellow-600',  bg: 'bg-yellow-50'  },
  'painting':         { icon: Paintbrush, color: 'text-pink-600',    bg: 'bg-pink-50'    },
  'carpentry':        { icon: Hammer,     color: 'text-orange-600',  bg: 'bg-orange-50'  },
  'cleaning':         { icon: Trash2,     color: 'text-green-600',   bg: 'bg-green-50'   },
  'ac repair':        { icon: Wind,       color: 'text-cyan-600',    bg: 'bg-cyan-50'    },
  'appliance repair': { icon: Tv,         color: 'text-purple-600',  bg: 'bg-purple-50'  },
  'masonry':          { icon: Layers,     color: 'text-stone-600',   bg: 'bg-stone-50'   },
  'home repair':      { icon: Wrench,     color: 'text-primary-600', bg: 'bg-primary-50' },
  'welding':          { icon: Zap,        color: 'text-red-600',     bg: 'bg-red-50'     },
}

const FALLBACK_CATS = [
  { id: 'p',  name: 'Plumbing'        },
  { id: 'e',  name: 'Electrical'      },
  { id: 'pa', name: 'Painting'        },
  { id: 'c',  name: 'Carpentry'       },
  { id: 'cl', name: 'Cleaning'        },
  { id: 'ac', name: 'AC Repair'       },
  { id: 'ap', name: 'Appliance Repair'},
  { id: 'm',  name: 'Masonry'         },
]

function getCatMeta(name: string) {
  const key = name.toLowerCase()
  return CAT_META[key] ?? { icon: Wrench, color: 'text-primary-600', bg: 'bg-primary-50' }
}

interface TechSnippet {
  id: string; firstName: string; lastName: string
  avatarUrl?: string; specialization?: string; avgRating?: number; hourlyRate?: number
}

const INPUT = 'w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition bg-white'

export default function BookPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const preferredTechId = params.get('technicianId') ?? undefined
  const { isAuthenticated } = useAuthStore()

  const [step, setStep]           = useState(0)
  const [loading, setLoading]     = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({
    serviceCategoryId: '', serviceName: '',
    problemDescription: '', location: '',
    preferredSchedule: '',
    imageUrls: [] as string[],
  })

  const { data: cats = [] } = useQuery({
    queryKey: ['catalog'],
    queryFn: () => catalogApi.get(`/catalog?lang=${localStorage.getItem('dm_lang') || 'en'}`).then(r => r.data),
  })

  const { data: preferredTech } = useQuery<TechSnippet>({
    queryKey: ['tech-snippet', preferredTechId],
    queryFn: () => accountApi.get(`/technicians/${preferredTechId}/profile`).then(r => r.data),
    enabled: !!preferredTechId,
  })

  const displayCats = (cats.length > 0 ? cats : FALLBACK_CATS) as { id: string; name: string }[]
  const techSpec = preferredTech?.specialization?.toLowerCase()
  const autoMatchCat = displayCats.find(c => techSpec && c.name.toLowerCase().includes(techSpec))

  async function handleUploadPhoto(file: File) {
    if (form.imageUrls.length >= 4) { toast.error('Maximum 4 photos'); return }
    if (file.size > 10 * 1024 * 1024) { toast.error('Max 10 MB per photo'); return }
    setUploading(true)
    try {
      const { url } = await bookingService.uploadImage(file)
      setForm(f => ({ ...f, imageUrls: [...f.imageUrls, url] }))
      toast.success('Photo uploaded')
    } catch { toast.error('Upload failed. Please try again.') }
    finally { setUploading(false) }
  }

  async function handleSubmit() {
    if (!isAuthenticated) { navigate('/auth/login'); return }
    setLoading(true)
    try {
      await bookingService.create({
        serviceCategoryId: form.serviceName,
        problemDescription: form.problemDescription,
        location: form.location,
        preferredSchedule: new Date(form.preferredSchedule).toISOString(),
        imageUrls: form.imageUrls,
        preferredTechnicianId: preferredTechId,
        idempotencyKey: `book-${Date.now()}`,
      })
      toast.success('Booking created successfully!')
      navigate('/dashboard/bookings')
    } catch {
      toast.error('Failed to create booking. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F4F8]">
      <Navbar />

      {/* Hero */}
      <div className="relative overflow-hidden bg-primary-900">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-center opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/90 to-primary-800/60" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-3 py-1 mb-4">
              <Shield className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-white/80 text-xs font-medium">Trusted by 500+ homeowners in Debre Markos</span>
            </div>
            <h1 className="text-4xl font-extrabold text-white mb-2 leading-tight">
              Book a Home Repair <span className="text-orange-400">Service</span>
            </h1>
            <p className="text-white/60 text-base">Connect with verified technicians and get your home fixed fast.</p>
            <div className="flex flex-wrap gap-5 mt-6">
              {[{ icon: Zap, label: 'Fast booking' }, { icon: Award, label: 'Verified experts' }, { icon: Clock, label: '30-day guarantee' }]
                .map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-1.5 text-white/70 text-xs">
                    <Icon className="w-3.5 h-3.5 text-orange-400" /> {label}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Step bar */}
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex">
            {STEPS.map((s, i) => (
              <button key={s.label}
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                className={`flex-1 flex flex-col items-center gap-0.5 py-3.5 border-b-2 transition-all ${
                  i === step ? 'border-primary-600 text-primary-600'
                  : i < step  ? 'border-green-500 text-green-600 cursor-pointer hover:bg-green-50'
                  : 'border-transparent text-gray-400 cursor-default'
                }`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mb-0.5 ${
                  i === step ? 'bg-primary-600 text-white'
                  : i < step  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-gray-400'
                }`}>
                  {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                </div>
                <span className="text-xs font-semibold hidden sm:block">{s.label}</span>
                <span className="text-[10px] opacity-60 hidden md:block">{s.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Form ── */}
          <div className="lg:col-span-2">

            {/* STEP 0 — Service */}
            {step === 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
                      <Wrench className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">What service do you need?</h2>
                      <p className="text-sm text-gray-400">Select the type of work to get started.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  {autoMatchCat && !form.serviceCategoryId && (
                    <div className="mb-5 flex items-start gap-3 p-4 bg-primary-50 border border-primary-200 rounded-xl">
                      <Star className="w-4 h-4 text-primary-500 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-primary-800">Suggested for {preferredTech?.firstName}</p>
                        <p className="text-xs text-primary-600 mt-0.5">Based on their specialization in <strong>{autoMatchCat.name}</strong></p>
                      </div>
                      <button onClick={() => setForm(f => ({ ...f, serviceCategoryId: autoMatchCat.id, serviceName: autoMatchCat.name }))}
                        className="text-xs font-bold text-primary-600 bg-white border border-primary-200 px-3 py-1 rounded-lg hover:bg-primary-100 transition-colors whitespace-nowrap">
                        Select
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {displayCats.map(cat => {
                      const meta = getCatMeta(cat.name)
                      const Icon = meta.icon
                      const isSelected = form.serviceCategoryId === cat.id
                      return (
                        <button key={cat.id}
                          onClick={() => setForm(f => ({ ...f, serviceCategoryId: cat.id, serviceName: cat.name }))}
                          className={`relative flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                            isSelected ? 'border-primary-500 bg-primary-50 shadow-sm' : 'border-gray-100 bg-gray-50 hover:border-primary-300 hover:bg-white'
                          }`}>
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isSelected ? 'bg-primary-100' : meta.bg}`}>
                            <Icon className={`w-4 h-4 ${isSelected ? 'text-primary-600' : meta.color}`} />
                          </div>
                          <span className={`text-sm font-semibold leading-tight ${isSelected ? 'text-primary-700' : 'text-gray-700'}`}>{cat.name}</span>
                          {isSelected && <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-primary-500" />}
                        </button>
                      )
                    })}
                  </div>
                  <button disabled={!form.serviceCategoryId} onClick={() => setStep(1)}
                    className="mt-6 w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm">
                    Continue to Details <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 1 — Details */}
            {step === 1 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">Describe your problem</h2>
                      <p className="text-sm text-gray-400">Help technicians understand what needs fixing.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Problem description <span className="text-red-400 font-normal">*</span></label>
                    <textarea rows={5} className={`${INPUT} resize-none`}
                      placeholder="e.g. My kitchen sink has been leaking for 2 days…"
                      value={form.problemDescription}
                      onChange={e => setForm(f => ({ ...f, problemDescription: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-gray-400" /> Your address <span className="text-red-400 font-normal ml-1">*</span>
                    </label>
                    <input className={INPUT} placeholder="e.g. Kebele 05, Bole, Debre Markos"
                      value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                  </div>
                </div>
                <div className="px-6 pb-6 flex gap-3">
                  <button onClick={() => setStep(0)} className="flex items-center gap-1.5 px-5 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button disabled={!form.problemDescription || !form.location} onClick={() => setStep(2)}
                    className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                    Continue to Photos <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 — Photos */}
            {step === 2 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                      <Camera className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">Photo of the problem</h2>
                      <p className="text-sm text-gray-400">Upload up to 4 photos so technicians understand the issue.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  {/* Upload area */}
                  {form.imageUrls.length < 4 && (
                    <label className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                      uploading ? 'border-gray-200 bg-gray-50' : 'border-primary-300 hover:border-primary-500 hover:bg-primary-50'
                    }`}>
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                        disabled={uploading}
                        onChange={e => { const f = e.target.files?.[0]; if (f) { handleUploadPhoto(f); e.target.value = '' } }} />
                      {uploading
                        ? <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
                        : <>
                            <Camera className="w-8 h-8 text-primary-400 mb-2" />
                            <p className="text-sm font-semibold text-primary-600">Click to upload a photo</p>
                            <p className="text-xs text-gray-400 mt-1">JPEG, PNG or WebP · max 10 MB · up to 4 photos</p>
                          </>
                      }
                    </label>
                  )}

                  {/* Preview grid */}
                  {form.imageUrls.length > 0 && (
                    <div className={`grid grid-cols-4 gap-2 ${form.imageUrls.length < 4 ? 'mt-4' : ''}`}>
                      {form.imageUrls.map((url, i) => (
                        <div key={i} className="relative aspect-square rounded-xl overflow-hidden group border border-gray-100">
                          <img src={url} alt={`Problem ${i + 1}`} className="w-full h-full object-cover" />
                          <button onClick={() => setForm(f => ({ ...f, imageUrls: f.imageUrls.filter((_, j) => j !== i) }))}
                            className="absolute top-1 right-1 w-6 h-6 bg-black/60 hover:bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {form.imageUrls.length === 0 && (
                    <p className="text-xs text-gray-400 mt-4 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                      Photos are optional — you can skip this step.
                    </p>
                  )}
                </div>
                <div className="px-6 pb-6 flex gap-3">
                  <button onClick={() => setStep(1)} className="flex items-center gap-1.5 px-5 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button onClick={() => setStep(3)} disabled={uploading}
                    className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                    {form.imageUrls.length > 0
                      ? `Continue with ${form.imageUrls.length} photo${form.imageUrls.length > 1 ? 's' : ''}`
                      : 'Skip — No Photos'
                    } <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 — Schedule */}
            {step === 3 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                      <CalendarCheck className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">When works for you?</h2>
                      <p className="text-sm text-gray-400">Pick a preferred date and time for the visit.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Preferred date & time <span className="text-red-400 font-normal">*</span></label>
                  <input type="datetime-local" min={new Date().toISOString().slice(0, 16)} className={INPUT}
                    value={form.preferredSchedule} onChange={e => setForm(f => ({ ...f, preferredSchedule: e.target.value }))} />
                  <div className="flex flex-wrap gap-2 mt-3">
                    {[{ label: 'Tomorrow morning', hours: 20 }, { label: 'Tomorrow afternoon', hours: 24 }, { label: 'This weekend', hours: 48 }]
                      .map(({ label, hours }) => {
                        const d = new Date(Date.now() + hours * 3600_000); d.setMinutes(0, 0, 0)
                        const val = d.toISOString().slice(0, 16)
                        return (
                          <button key={label} onClick={() => setForm(f => ({ ...f, preferredSchedule: val }))}
                            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors font-medium ${
                              form.preferredSchedule === val ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500 hover:border-primary-300'
                            }`}>
                            {label}
                          </button>
                        )
                      })}
                  </div>
                  <p className="text-xs text-gray-400 mt-3 flex items-center gap-1"><Clock className="w-3 h-3" /> The technician may suggest a different time if unavailable.</p>
                </div>
                <div className="px-6 pb-6 flex gap-3">
                  <button onClick={() => setStep(2)} className="flex items-center gap-1.5 px-5 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button disabled={!form.preferredSchedule} onClick={() => setStep(4)}
                    className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                    Review Booking <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 — Confirm */}
            {step === 4 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-orange-500" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">Review your booking</h2>
                      <p className="text-sm text-gray-400">Confirm everything looks right before submitting.</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  {/* Summary */}
                  <div className="rounded-xl border border-gray-100 overflow-hidden mb-5">
                    {[
                      { icon: Wrench,       label: 'Service',   value: form.serviceName },
                      { icon: FileText,     label: 'Problem',   value: form.problemDescription },
                      { icon: MapPin,       label: 'Location',  value: form.location },
                      { icon: CalendarCheck,label: 'Scheduled', value: form.preferredSchedule ? new Date(form.preferredSchedule).toLocaleString() : '' },
                    ].map(({ icon: Icon, label, value }, i, arr) => (
                      <div key={label} className={`flex gap-4 px-5 py-3.5 ${i < arr.length - 1 ? 'border-b border-gray-50' : ''} hover:bg-gray-50`}>
                        <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Icon className="w-4 h-4 text-gray-500" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-gray-400 font-medium">{label}</p>
                          <p className="text-sm font-semibold text-gray-800 mt-0.5 break-words">{value}</p>
                        </div>
                      </div>
                    ))}

                    {/* Photos row */}
                    {form.imageUrls.length > 0 && (
                      <div className="flex gap-4 px-5 py-3.5 border-t border-gray-50">
                        <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                          <ImageIcon className="w-4 h-4 text-gray-500" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-gray-400 font-medium">Photos</p>
                          <div className="flex gap-2 mt-1.5">
                            {form.imageUrls.map((url, i) => (
                              <img key={i} src={url} alt="" className="w-12 h-12 rounded-lg object-cover border border-gray-100" />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Preferred technician row */}
                    {preferredTech && (
                      <div className="flex gap-4 px-5 py-3.5 border-t border-gray-50 bg-primary-50">
                        <div className="flex-shrink-0 mt-0.5">
                          {preferredTech.avatarUrl
                            ? <img src={preferredTech.avatarUrl} className="w-8 h-8 rounded-lg object-cover" alt="" />
                            : <div className="w-8 h-8 bg-primary-200 rounded-lg flex items-center justify-center text-primary-700 text-xs font-bold">
                                {preferredTech.firstName[0]}{preferredTech.lastName[0]}
                              </div>
                          }
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-primary-500 font-medium">Preferred Technician</p>
                          <p className="text-sm font-bold text-primary-800 mt-0.5">{preferredTech.firstName} {preferredTech.lastName}</p>
                        </div>
                        <span className="self-center text-xs bg-primary-200 text-primary-700 font-bold px-2 py-0.5 rounded-full">Preferred</span>
                      </div>
                    )}
                  </div>

                  {/* Auth warning */}
                  {!isAuthenticated && (
                    <div className="mb-5 p-4 bg-orange-50 border border-orange-200 rounded-xl flex items-start gap-3">
                      <User className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-orange-700">Sign in to confirm</p>
                        <p className="text-xs text-orange-500 mt-0.5">You need an account to complete this booking.</p>
                      </div>
                      <Link to="/auth/login" className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg transition-colors whitespace-nowrap self-center">Login</Link>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button onClick={() => setStep(3)} className="flex items-center gap-1.5 px-5 py-3.5 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm">
                      <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <button onClick={handleSubmit} disabled={loading || !isAuthenticated}
                      className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-orange-100">
                      {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating booking…</> : <><CheckCircle className="w-4 h-4" /> Confirm Booking</>}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-4">
            {preferredTech && (
              <div className="bg-white rounded-2xl border border-primary-200 shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-3">
                  <p className="text-xs font-bold text-white/80 uppercase tracking-wider">Booking for</p>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    {preferredTech.avatarUrl
                      ? <img src={preferredTech.avatarUrl} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" alt="" />
                      : <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white text-xl font-extrabold flex-shrink-0">
                          {preferredTech.firstName[0]}{preferredTech.lastName[0]}
                        </div>
                    }
                    <div>
                      <p className="font-bold text-gray-900">{preferredTech.firstName} {preferredTech.lastName}</p>
                      {preferredTech.specialization && <p className="text-xs text-gray-500 mt-0.5">{preferredTech.specialization}</p>}
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        <span className="text-xs font-semibold text-gray-700">{preferredTech.avgRating && preferredTech.avgRating > 0 ? preferredTech.avgRating.toFixed(1) : 'New'}</span>
                        {preferredTech.hourlyRate && <span className="text-xs text-gray-400 ml-1">· ETB {preferredTech.hourlyRate}/hr</span>}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">This technician will see your booking in their feed. Final assignment happens after they accept.</p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-50">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Booking Summary</p>
              </div>
              <div className="p-5 space-y-3">
                {[
                  { label: 'Service',  value: form.serviceName || '—', done: !!form.serviceName },
                  { label: 'Location', value: form.location    || '—', done: !!form.location },
                  { label: 'Photos',   value: form.imageUrls.length > 0 ? `${form.imageUrls.length} uploaded` : '—', done: form.imageUrls.length > 0 },
                  { label: 'Date',     value: form.preferredSchedule ? new Date(form.preferredSchedule).toLocaleDateString() : '—', done: !!form.preferredSchedule },
                ].map(({ label, value, done }) => (
                  <div key={label} className="flex items-start justify-between gap-2">
                    <span className="text-xs text-gray-400 flex-shrink-0 mt-0.5">{label}</span>
                    <span className={`text-xs font-semibold text-right ${done ? 'text-gray-800' : 'text-gray-300'}`}>{value}</span>
                  </div>
                ))}
                <div className="flex gap-1 pt-2">
                  {STEPS.map((_, i) => (
                    <div key={i} className={`flex-1 h-1.5 rounded-full transition-all ${i < step ? 'bg-green-400' : i === step ? 'bg-primary-400' : 'bg-gray-100'}`} />
                  ))}
                </div>
                <p className="text-xs text-gray-400">Step {step + 1} of {STEPS.length}</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-5 text-white">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-orange-400" />
                <p className="text-sm font-bold">Why DM HomeFix?</p>
              </div>
              <ul className="space-y-2.5">
                {[
                  { icon: CheckCircle, text: 'Verified professionals only'   },
                  { icon: Award,       text: 'Transparent pricing & quotes'  },
                  { icon: Zap,         text: 'Fast same-day response'        },
                  { icon: Clock,       text: '30-day work guarantee'         },
                  { icon: User,        text: '24/7 customer support'         },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2 text-xs text-white/80">
                    <Icon className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" /> {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
