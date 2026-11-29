import { useState, useRef, useEffect } from 'react'
import DashboardSidebar from '../../components/DashboardSidebar'
import TrustScoreBadge from '../../components/TrustScoreBadge'
import { useAuthStore } from '../../store/authStore'
import { accountApi } from '../../lib/api'
import {
  Save, Loader2, User, Mail, MapPin, Globe, Camera,
  Phone, Briefcase, Clock, Star, CheckCircle,
  Send, Eye, Upload, X, Image,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/utils'
import toast from 'react-hot-toast'

type UserExt = {
  id?: string; firstName?: string; lastName?: string; email?: string; phone?: string;
  role?: string; status?: string; avatarUrl?: string; preferredLanguage?: string;
  serviceLocation?: string; bio?: string; specialization?: string; tagline?: string;
  yearsOfExperience?: number; hourlyRate?: number; availability?: string;
  serviceRadius?: string; secondarySkills?: string[]; languages?: string[];
  whyChooseMe?: string; facebookUrl?: string; linkedinUrl?: string; telegramHandle?: string;
  portfolioUrls?: string[]; previousEmployer?: string;
  trustScore?: number; avgRating?: number; totalJobs?: number; createdAt?: string;
}

const SPECIALIZATIONS = [
  'Plumbing','Electrical','Painting','Carpentry','Cleaning',
  'AC Repair','Appliance Repair','Masonry','Welding','Other',
]
const AVAILABILITIES = [
  { value: 'AVAILABLE',   label: 'Available Now'   },
  { value: 'APPOINTMENT', label: 'By Appointment'  },
  { value: 'UNAVAILABLE', label: 'Not Available'   },
]

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-gray-100 pb-3 mb-5">
      <h3 className="font-bold text-gray-900">{title}</h3>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
  )
}
function FL({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-gray-700 mb-1.5">{children}</label>
}

export default function ProfilePage() {
  const { user, updateUser, refreshProfile } = useAuthStore()
  const u = user as UserExt
  const isTech = u?.role === 'TECHNICIAN'
  const fileInputRef   = useRef<HTMLInputElement>(null)
  const portfolioRef   = useRef<HTMLInputElement>(null)

  // Refresh profile from API on mount so trustScore/stats are always current
  useEffect(() => { refreshProfile() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [form, setForm] = useState({
    firstName:         u?.firstName         || '',
    lastName:          u?.lastName          || '',
    phone:             u?.phone             || '',
    preferredLanguage: u?.preferredLanguage || 'en',
    serviceLocation:   u?.serviceLocation   || '',
    tagline:           u?.tagline           || '',
    bio:               u?.bio               || '',
    specialization:    u?.specialization    || '',
    secondarySkills:   (u?.secondarySkills  || []).join(', '),
    yearsOfExperience: u?.yearsOfExperience || 0,
    hourlyRate:        u?.hourlyRate        || 0,
    availability:      u?.availability      || 'AVAILABLE',
    serviceRadius:     u?.serviceRadius     || '',
    languages:         (u?.languages        || ['Amharic']).join(', '),
    whyChooseMe:       u?.whyChooseMe       || '',
    previousEmployer:  u?.previousEmployer  || '',
    facebookUrl:       u?.facebookUrl       || '',
    linkedinUrl:       u?.linkedinUrl       || '',
    telegramHandle:    u?.telegramHandle    || '',
  })

  const [portfolioUrls, setPortfolioUrls] = useState<string[]>(u?.portfolioUrls || [])
  const [saving,        setSaving]        = useState(false)
  const [uploading,     setUploading]     = useState(false)
  const [portUploading, setPortUploading] = useState(false)
  const [avatarUrl,     setAvatarUrl]     = useState<string | null>(u?.avatarUrl || null)
  const [activeTab, setActiveTab] = useState<'profile'|'professional'|'about'|'portfolio'|'social'>('profile')

  // Dirty check includes portfolioUrls
  const baseForm = {
    firstName: u?.firstName||'', lastName: u?.lastName||'',
    phone: u?.phone||'', preferredLanguage: u?.preferredLanguage||'en',
    serviceLocation: u?.serviceLocation||'', tagline: u?.tagline||'',
    bio: u?.bio||'', specialization: u?.specialization||'',
    secondarySkills: (u?.secondarySkills||[]).join(', '),
    yearsOfExperience: u?.yearsOfExperience||0, hourlyRate: u?.hourlyRate||0,
    availability: u?.availability||'AVAILABLE', serviceRadius: u?.serviceRadius||'',
    languages: (u?.languages||['Amharic']).join(', '), whyChooseMe: u?.whyChooseMe||'',
    previousEmployer: u?.previousEmployer||'',
    facebookUrl: u?.facebookUrl||'', linkedinUrl: u?.linkedinUrl||'',
    telegramHandle: u?.telegramHandle||'',
  }
  const isDirty = JSON.stringify(form) !== JSON.stringify(baseForm)
    || JSON.stringify(portfolioUrls) !== JSON.stringify(u?.portfolioUrls || [])

  // ── Avatar upload ─────────────────────────────────────────────
  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) { toast.error('JPEG, PNG or WebP only'); return }
    if (file.size > 5*1024*1024) { toast.error('Max 5 MB'); return }
    setAvatarUrl(URL.createObjectURL(file))
    setUploading(true)
    try {
      const fd = new FormData(); fd.append('avatar', file)
      const { data } = await accountApi.post('/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setAvatarUrl(data.avatarUrl)
      updateUser({ ...user, avatarUrl: data.avatarUrl } as never)
      toast.success('Photo updated!')
    } catch { toast.error('Upload failed'); setAvatarUrl(u?.avatarUrl||null) }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = '' }
  }

  // ── Portfolio photo upload ─────────────────────────────────────
  async function handlePortfolioAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    if (portfolioUrls.length + files.length > 6) { toast.error('Maximum 6 portfolio photos'); return }
    setPortUploading(true)
    try {
      const urls: string[] = []
      for (const file of files) {
        const fd = new FormData(); fd.append('avatar', file)
        const { data } = await accountApi.post('/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        urls.push(data.avatarUrl)
      }
      setPortfolioUrls(prev => [...prev, ...urls])
      toast.success(`${urls.length} photo(s) added`)
    } catch { toast.error('Upload failed') }
    finally { setPortUploading(false); if (portfolioRef.current) portfolioRef.current.value = '' }
  }

  function removePortfolio(url: string) {
    setPortfolioUrls(prev => prev.filter(u => u !== url))
  }

  // ── Save profile ──────────────────────────────────────────────
  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!isDirty) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience),
        hourlyRate: Number(form.hourlyRate),
        secondarySkills: form.secondarySkills.split(',').map(s=>s.trim()).filter(Boolean),
        languages: form.languages.split(',').map(s=>s.trim()).filter(Boolean),
        portfolioUrls,
      }
      const { data } = await accountApi.patch('/profile', payload)
      updateUser(data)
      toast.success('Profile saved!')
    } catch { toast.error('Save failed') }
    finally { setSaving(false) }
  }

  const initials = `${u?.firstName?.[0]??''}${u?.lastName?.[0]??''}`
  const completionItems = [
    ['Profile photo', !!avatarUrl],
    ['Tagline', !!form.tagline],
    ['Bio (100+ chars)', form.bio.length >= 100],
    ['Specialization', !!form.specialization],
    ['Hourly rate', form.hourlyRate > 0],
    ['Service location', !!form.serviceLocation],
    ['Phone number', !!form.phone],
    ['Portfolio photo', portfolioUrls.length > 0],
  ] as [string, boolean][]
  const completionPct = Math.round(completionItems.filter(([,v])=>v).length / completionItems.length * 100)

  const tabs = isTech
    ? [
        ['profile','Identity'] as const,
        ['professional','Professional'] as const,
        ['about','About'] as const,
        ['portfolio','Portfolio'] as const,
        ['social','Social'] as const,
      ]
    : [['profile','Profile'] as const]

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-6">

          {/* Page header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {isTech ? 'Technician Profile' : 'My Profile'}
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">
                {isTech ? 'This is what customers see — make it count' : 'Manage your account information'}
              </p>
            </div>
            {isTech && (
              <Link to={`/technicians/${u?.id}`} target="_blank"
                className="flex items-center gap-2 text-sm text-primary-600 border border-primary-200 px-4 py-2 rounded-xl hover:bg-primary-50 transition-colors">
                <Eye className="w-4 h-4" /> Preview Public Profile
              </Link>
            )}
          </div>

          {/* Avatar hero */}
          <div className="card mb-5">
            <div className="flex items-start gap-6">
              <div className="relative flex-shrink-0 cursor-pointer group" onClick={() => fileInputRef.current?.click()}>
                {avatarUrl
                  ? <img src={avatarUrl} alt="Profile" className="w-28 h-28 rounded-2xl object-cover shadow-md ring-4 ring-primary-50" />
                  : <div className="w-28 h-28 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white text-4xl font-bold shadow-md ring-4 ring-primary-50">{initials || <User className="w-12 h-12" />}</div>
                }
                <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploading ? <Loader2 className="w-7 h-7 text-white animate-spin" /> : <Camera className="w-7 h-7 text-white" />}
                </div>
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{u?.firstName} {u?.lastName}</h2>
                    {isTech && form.tagline && <p className="text-primary-600 text-sm font-medium mt-0.5">{form.tagline}</p>}
                    <p className="text-gray-400 text-sm">{u?.email}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${u?.role==='TECHNICIAN'?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-700'}`}>{u?.role}</span>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${u?.status==='ACTIVE'?'bg-green-100 text-green-700':'bg-orange-100 text-orange-700'}`}>{u?.status?.replace(/_/g,' ')}</span>
                    </div>
                    {u?.createdAt && <p className="text-xs text-gray-400 mt-1">Member since {formatDate(u.createdAt)}</p>}
                  </div>
                  {isTech && <TrustScoreBadge score={u?.trustScore ?? 0} size="lg" showLabel />}
                </div>

                {isTech && (
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 flex-wrap">
                    {u?.avgRating != null && <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />{Number(u.avgRating).toFixed(1)} avg rating</span>}
                    {u?.totalJobs != null && <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{u.totalJobs} jobs done</span>}
                    {u?.specialization && <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-primary-500" />{u.specialization}</span>}
                  </div>
                )}

                {/* Profile completion bar */}
                {isTech && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500 font-medium">Profile completion</span>
                      <span className="text-xs font-bold text-primary-600">{completionPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full">
                      <div className={`h-2 rounded-full transition-all ${completionPct === 100 ? 'bg-green-500' : 'bg-primary-600'}`} style={{ width: `${completionPct}%` }} />
                    </div>
                  </div>
                )}

                <p className="text-xs text-gray-400 mt-2 flex items-center gap-1"><Camera className="w-3 h-3" /> Click photo to change (JPEG/PNG/WebP, max 5 MB)</p>
              </div>
            </div>
          </div>

          {/* Tab bar */}
          {isTech && (
            <div className="flex gap-1 mb-5 bg-white rounded-2xl p-1 shadow-sm border border-gray-100 overflow-x-auto">
              {tabs.map(([val, label]) => (
                <button key={val} onClick={() => setActiveTab(val)}
                  className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap px-2 ${activeTab === val ? 'bg-primary-600 text-white shadow' : 'text-gray-500 hover:text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">

            {/* ── Identity ── */}
            {(activeTab === 'profile' || !isTech) && (
              <div className="card space-y-4">
                <SectionHeader title="Identity & Contact" subtitle="Basic information visible on your profile" />
                <div className="grid grid-cols-2 gap-4">
                  <div><FL><span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-gray-400" /> First Name *</span></FL>
                    <input className="input" value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} required /></div>
                  <div><FL>Last Name *</FL>
                    <input className="input" value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))} required /></div>
                </div>
                <div><FL><span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-gray-400" /> Email (read-only)</span></FL>
                  <input className="input bg-gray-50 cursor-not-allowed" value={u?.email||''} disabled /></div>
                <div><FL><span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-gray-400" /> Phone Number{isTech?' *':''}</span></FL>
                  <input className="input" placeholder="+251 9XX XXX XXX" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
                {isTech && (
                  <div><FL>Tagline * <span className="text-gray-400 font-normal">(one-line pitch, max 100 chars)</span></FL>
                    <input className="input" maxLength={100} placeholder="e.g. Expert Plumber with 8 years in Debre Markos"
                      value={form.tagline} onChange={e=>setForm(f=>({...f,tagline:e.target.value}))} />
                    <p className="text-xs text-gray-400 mt-1">{form.tagline.length}/100</p></div>
                )}
                <div><FL><span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-gray-400" /> Service Location *</span></FL>
                  <input className="input" placeholder="e.g. Kebele 05, Debre Markos" value={form.serviceLocation} onChange={e=>setForm(f=>({...f,serviceLocation:e.target.value}))} /></div>
                <div><FL><span className="flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-gray-400" /> Preferred Language</span></FL>
                  <select className="input" value={form.preferredLanguage} onChange={e=>setForm(f=>({...f,preferredLanguage:e.target.value}))}>
                    <option value="en">English</option><option value="am">አማርኛ (Amharic)</option>
                  </select></div>
              </div>
            )}

            {/* ── Professional ── */}
            {isTech && activeTab === 'professional' && (
              <div className="card space-y-4">
                <SectionHeader title="Professional Details" subtitle="Your skills, rate, and availability" />
                <div className="grid grid-cols-2 gap-4">
                  <div><FL>Primary Specialization *</FL>
                    <select className="input" value={form.specialization} onChange={e=>setForm(f=>({...f,specialization:e.target.value}))}>
                      <option value="">Select...</option>
                      {SPECIALIZATIONS.map(s=><option key={s} value={s}>{s}</option>)}
                    </select></div>
                  <div><FL><span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-gray-400" /> Years of Experience *</span></FL>
                    <input type="number" min={0} max={50} className="input" value={form.yearsOfExperience} onChange={e=>setForm(f=>({...f,yearsOfExperience:Number(e.target.value)}))} /></div>
                </div>
                <div><FL>Secondary Skills <span className="text-gray-400 font-normal">(comma-separated, up to 3)</span></FL>
                  <input className="input" placeholder="e.g. Carpentry, Welding" value={form.secondarySkills} onChange={e=>setForm(f=>({...f,secondarySkills:e.target.value}))} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><FL>Hourly Rate (ETB) *</FL>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">ETB</span>
                      <input type="number" min={0} className="input pl-12" placeholder="300" value={form.hourlyRate} onChange={e=>setForm(f=>({...f,hourlyRate:Number(e.target.value)}))} /></div></div>
                  <div><FL>Availability *</FL>
                    <select className="input" value={form.availability} onChange={e=>setForm(f=>({...f,availability:e.target.value}))}>
                      {AVAILABILITIES.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}
                    </select></div>
                </div>
                <div><FL>Service Radius <span className="text-gray-400 font-normal">(optional)</span></FL>
                  <input className="input" placeholder="e.g. Within 5 km of Debre Markos town centre" value={form.serviceRadius} onChange={e=>setForm(f=>({...f,serviceRadius:e.target.value}))} /></div>
                <div><FL>Languages Spoken <span className="text-gray-400 font-normal">(comma-separated)</span></FL>
                  <input className="input" placeholder="e.g. Amharic, English, Oromo" value={form.languages} onChange={e=>setForm(f=>({...f,languages:e.target.value}))} /></div>
                <div><FL><span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-gray-400" /> Previous Employer <span className="text-gray-400 font-normal">(optional)</span></span></FL>
                  <input className="input" placeholder="e.g. Worked at XYZ Construction 2018–2022" value={form.previousEmployer} onChange={e=>setForm(f=>({...f,previousEmployer:e.target.value}))} /></div>
              </div>
            )}

            {/* ── About ── */}
            {isTech && activeTab === 'about' && (
              <div className="card space-y-4">
                <SectionHeader title="About You" subtitle="Tell customers why they should hire you" />
                <div><FL>Bio / About Me * <span className="text-gray-400 font-normal">(100–500 chars)</span></FL>
                  <textarea rows={5} className="input resize-none" maxLength={500}
                    placeholder="Describe your background, training, skills and what makes your work great..."
                    value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} />
                  <p className="text-xs text-gray-400 mt-1">{form.bio.length}/500</p></div>
                <div><FL>Why Choose Me? <span className="text-gray-400 font-normal">(optional — 1-3 unique selling points)</span></FL>
                  <textarea rows={3} className="input resize-none" maxLength={300}
                    placeholder="e.g. ✓ Licensed plumber  ✓ Same-day response  ✓ 5-year warranty on work"
                    value={form.whyChooseMe} onChange={e=>setForm(f=>({...f,whyChooseMe:e.target.value}))} /></div>
                {/* Completion checklist */}
                <div className="bg-primary-50 rounded-xl p-4">
                  <p className="text-primary-800 text-xs font-semibold mb-2">Profile Completion — {completionPct}%</p>
                  <div className="grid grid-cols-2 gap-1">
                    {completionItems.map(([label, done]) => (
                      <p key={label} className={`text-xs flex items-center gap-1.5 ${done?'text-green-700':'text-primary-600'}`}>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0 ${done?'bg-green-500':'bg-gray-300'}`}>{done?'✓':'○'}</span>
                        {label}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── Portfolio ── */}
            {isTech && activeTab === 'portfolio' && (
              <div className="card space-y-5">
                <SectionHeader title="Portfolio & Work History" subtitle="Show customers examples of your past work (up to 6 photos)" />

                {/* Upload area */}
                <div
                  onClick={() => portfolioUrls.length < 6 && portfolioRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                    portfolioUrls.length >= 6 ? 'border-gray-200 opacity-50 cursor-not-allowed' : 'border-primary-200 hover:border-primary-400 cursor-pointer hover:bg-primary-50'
                  }`}
                >
                  {portUploading
                    ? <Loader2 className="w-8 h-8 text-primary-500 animate-spin mx-auto mb-2" />
                    : <Upload className="w-8 h-8 text-primary-400 mx-auto mb-2" />
                  }
                  <p className="text-sm font-semibold text-gray-700">
                    {portUploading ? 'Uploading...' : portfolioUrls.length >= 6 ? 'Maximum 6 photos reached' : 'Click to add portfolio photos'}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Before/after work photos, completed projects. JPEG/PNG, max 5 MB each.</p>
                  <p className="text-xs text-primary-500 font-medium mt-1">{portfolioUrls.length}/6 photos added</p>
                </div>
                <input ref={portfolioRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePortfolioAdd} />

                {/* Photo grid */}
                {portfolioUrls.length > 0 && (
                  <div className="grid grid-cols-3 gap-3">
                    {portfolioUrls.map((url, i) => (
                      <div key={i} className="relative group aspect-square">
                        <img src={url} alt={`Portfolio ${i+1}`} className="w-full h-full object-cover rounded-xl" />
                        <button type="button" onClick={() => removePortfolio(url)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-1.5 left-1.5 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded-full">
                          {i+1}
                        </div>
                      </div>
                    ))}
                    {/* Empty slots */}
                    {Array.from({ length: 6 - portfolioUrls.length }).map((_,i) => (
                      <div key={`empty-${i}`} onClick={() => portfolioRef.current?.click()}
                        className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center cursor-pointer hover:border-primary-300 hover:bg-primary-50 transition-colors">
                        <Image className="w-6 h-6 text-gray-300" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Previous Employer (also in portfolio context) */}
                <div>
                  <FL><span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-gray-400" /> Previous Employer <span className="text-gray-400 font-normal">(optional)</span></span></FL>
                  <input className="input" placeholder="e.g. Worked at XYZ Construction 2018–2022"
                    value={form.previousEmployer} onChange={e=>setForm(f=>({...f,previousEmployer:e.target.value}))} />
                  <p className="text-xs text-gray-400 mt-1">Shows customers you have professional work history.</p>
                </div>

                {/* Stats — read only */}
                <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Auto-Computed Stats</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Trust Score',      `${u?.trustScore ?? 0} / 100`],
                      ['Average Rating',   u?.avgRating != null ? `${Number(u.avgRating).toFixed(1)} / 5` : '—'],
                      ['Jobs Completed',   u?.totalJobs ?? 0],
                      ['Member Since',     u?.createdAt ? formatDate(u.createdAt) : '—'],
                    ].map(([label, value]) => (
                      <div key={label as string} className="bg-white rounded-xl p-3 border border-gray-100">
                        <p className="text-xs text-gray-400">{label as string}</p>
                        <p className="font-bold text-gray-900 text-sm mt-0.5">{value as string}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">These values are updated automatically based on your activity.</p>
                </div>
              </div>
            )}

            {/* ── Social ── */}
            {isTech && activeTab === 'social' && (
              <div className="card space-y-4">
                <SectionHeader title="Social & Contact Links" subtitle="Optional — helps build trust with customers" />
                <div><FL><span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
                  Facebook Profile URL</span></FL>
                  <input className="input" placeholder="https://facebook.com/yourname" value={form.facebookUrl} onChange={e=>setForm(f=>({...f,facebookUrl:e.target.value}))} /></div>
                <div><FL><span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-blue-700" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
                  LinkedIn Profile URL</span></FL>
                  <input className="input" placeholder="https://linkedin.com/in/yourname" value={form.linkedinUrl} onChange={e=>setForm(f=>({...f,linkedinUrl:e.target.value}))} /></div>
                <div><FL><span className="flex items-center gap-1.5"><Send className="w-4 h-4 text-sky-500" /> Telegram Username or Number</span></FL>
                  <input className="input" placeholder="@username or +251..." value={form.telegramHandle} onChange={e=>setForm(f=>({...f,telegramHandle:e.target.value}))} /></div>
                <div className="bg-gray-50 rounded-xl p-4 text-xs text-gray-500">
                  Social links are optional but increase customer trust. Only add links you are comfortable sharing publicly.
                </div>
              </div>
            )}

            {/* Save button */}
            <div className="flex items-center gap-3 pb-6">
              <button type="submit" disabled={saving || !isDirty}
                className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-2.5 rounded-xl flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              {!isDirty && <p className="text-xs text-gray-400">All changes saved</p>}
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}

