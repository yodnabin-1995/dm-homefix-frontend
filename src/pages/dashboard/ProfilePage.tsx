import { useT } from '../../hooks/useTranslation'
import { useState, useRef, useEffect } from 'react'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { useAuthStore } from '../../store/authStore'
import { accountApi, bookingApi, reviewApi, jobService } from '../../lib/api'
import TrustScorePanel from '../../components/TrustScorePanel'
import {
  Camera, Loader2, Save, CheckCircle, Star, Briefcase,
  MapPin, Phone, Mail, Globe, Eye, Edit3, Settings,
  TrendingUp, Calendar, Award, HelpCircle, User, CalendarCheck,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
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

const SPECIALIZATIONS = ['Plumbing','Electrical','Painting','Carpentry','Cleaning','AC Repair','Appliance Repair','Masonry','Welding','Other']
const AVAILABILITIES  = [
  { value: 'AVAILABLE',   label: 'Available Now'   },
  { value: 'APPOINTMENT', label: 'By Appointment'  },
  { value: 'UNAVAILABLE', label: 'Not Available'   },
]

function VerifiedBadge({ label }: { type?: 'technician' | 'customer'; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">
      <CheckCircle className="w-3.5 h-3.5" />
      {label}
    </span>
  )
}

export default function ProfilePage() {
  const { t } = useT()
  const { user, updateUser, refreshProfile } = useAuthStore()
  const u = user as UserExt
  const isTech = u?.role === 'TECHNICIAN'
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(u?.avatarUrl || null)

  useEffect(() => { refreshProfile() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [form, setForm] = useState({
    firstName: u?.firstName || '', lastName: u?.lastName || '',
    phone: u?.phone || '', preferredLanguage: u?.preferredLanguage || 'en',
    serviceLocation: u?.serviceLocation || '', tagline: u?.tagline || '',
    bio: u?.bio || '', specialization: u?.specialization || '',
    secondarySkills: (u?.secondarySkills || []).join(', '),
    yearsOfExperience: u?.yearsOfExperience || 0, hourlyRate: u?.hourlyRate || 0,
    availability: u?.availability || 'AVAILABLE', serviceRadius: u?.serviceRadius || '',
    languages: (u?.languages || ['Amharic']).join(', '), whyChooseMe: u?.whyChooseMe || '',
    previousEmployer: u?.previousEmployer || '',
    facebookUrl: u?.facebookUrl || '', linkedinUrl: u?.linkedinUrl || '',
    telegramHandle: u?.telegramHandle || '',
  })

  const { data: bookings = [] } = useQuery<{ id: string; status: string; serviceCategoryId: string; createdAt: string }[]>({
    queryKey: ['profile-bookings', u?.id],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data?.data ?? r.data),
  })

  // Reviews submitted by this technician (kept for future use — received reviews used for stats)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { data: _reviews = [] } = useQuery<{ id: string; rating: number; createdAt: string }[]>({
    queryKey: ['profile-reviews', u?.id],
    queryFn: () => reviewApi.get('/reviews/my').then(r => r.data).catch(() => []),
    enabled: isTech && !!u?.id,
  })

  // Live job count from job-service (accurate, not stale account DB value)
  const { data: liveJobs = [] } = useQuery<{ id: string; status: string; finalAmount?: number }[]>({
    queryKey: ['profile-jobs', u?.id],
    queryFn: () => jobService.list(),
    enabled: isTech && !!u?.id,
  })

  // Live reviews received about this technician (for accurate avgRating)
  const { data: receivedReviews = [] } = useQuery<{ id: string; rating: number; createdAt: string }[]>({
    queryKey: ['profile-received-reviews', u?.id],
    queryFn: () => reviewApi.get(`/reviews/technician/${u?.id}`).then(r => r.data).catch(() => []),
    enabled: isTech && !!u?.id,
  })

  // Computed live stats — override stale store values
  const liveCompletedJobs = liveJobs.filter(j => j.status === 'COMPLETED').length
  const liveAvgRating = receivedReviews.length > 0
    ? receivedReviews.reduce((s, r) => s + r.rating, 0) / receivedReviews.length
    : 0

  const perfData = receivedReviews.slice(-6).map((r, i) => ({
    month: ['Jan','Feb','Mar','Apr','May','Jun'][i] || `M${i+1}`,
    rating: r.rating,
  }))

  const completedBookings = bookings.filter(b => b.status === 'COMPLETED').length
  const totalBookings     = bookings.length
  const pendingBookings   = bookings.filter(b => b.status === 'PENDING').length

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
      toast.success(t('profile.photoUpdated'))
    } catch { toast.error(t('profile.uploadFailed')); setAvatarUrl(u?.avatarUrl || null) }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = '' }
  }

  async function handleRemoveAvatar() {
    if (!confirm('Remove your profile photo?')) return
    setUploading(true)
    try {
      await accountApi.delete('/profile/avatar')
      setAvatarUrl(null)
      updateUser({ ...user, avatarUrl: null } as never)
      toast.success('Profile photo removed')
    } catch { toast.error('Failed to remove photo') }
    finally { setUploading(false) }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const payload = {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience),
        hourlyRate: Number(form.hourlyRate),
        secondarySkills: form.secondarySkills.split(',').map(s=>s.trim()).filter(Boolean),
        languages: form.languages.split(',').map(s=>s.trim()).filter(Boolean),
      }
      const { data } = await accountApi.patch('/profile', payload)
      updateUser(data)
      toast.success(t('profile.profileSaved'))
      setEditing(false)
    } catch { toast.error(t('profile.saveFailed')) }
    finally { setSaving(false) }
  }

  const isVerified = u?.status === 'ACTIVE'
  const initials = `${u?.firstName?.[0] ?? ''}${u?.lastName?.[0] ?? ''}`
  const skills = u?.secondarySkills?.length ? [u.specialization, ...u.secondarySkills].filter(Boolean) : u?.specialization ? [u.specialization] : []

  // ── TECHNICIAN PROFILE ────────────────────────────────────────────────────
  if (isTech) return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={isTech ? t('profile.techTitle') : t('profile.custTitle')} />
        <div className="dashboard-content">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to={`/technicians/${u?.id}`} target="_blank" className="btn-secondary flex items-center gap-2">
                <Eye className="w-4 h-4" /> {t('profile.viewPublic')}
              </Link>
              {editing ? (
                <div className="flex gap-2">
                  <button onClick={() => setEditing(false)} className="btn-secondary">{t('profile.cancel')}</button>
                  <button onClick={handleSave} disabled={saving} className="btn-primary">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {t('profile.saveChanges')}
                  </button>
                </div>
              ) : (
                <button onClick={() => setEditing(true)} className="btn-primary">
                  <Edit3 className="w-4 h-4" /> {t('profile.editProfile')}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-5">
              <div className="card">
                <div className="flex flex-col items-center text-center mb-5">
                  {/* Circular avatar with Change/Remove controls */}
                  <div className="relative mb-4">
                    {avatarUrl
                      ? <img src={avatarUrl} alt="" className="w-24 h-24 rounded-full object-cover ring-4 ring-primary-100 shadow-md" />
                      : <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold text-2xl ring-4 ring-primary-100 shadow-md">{initials}</div>
                    }
                    {uploading && (
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Avatar action buttons */}
                  <div className="flex items-center gap-2 mb-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {avatarUrl ? 'Change' : 'Upload'}
                    </button>
                    {avatarUrl && (
                      <button
                        onClick={handleRemoveAvatar}
                        disabled={uploading}
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mb-3">JPEG, PNG or WebP · max 5 MB</p>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
                  {isVerified && <VerifiedBadge type="technician" label={t('profile.verifiedTech')} />}
                  <h2 className="text-lg font-bold text-gray-900 mt-2">{u?.firstName} {u?.lastName}</h2>
                  {u?.tagline && <p className="text-sm text-primary-600 font-medium mt-0.5">{u.tagline}</p>}
                  {u?.specialization && <p className="text-sm text-gray-500 mt-0.5">{u.specialization}</p>}
                  {liveAvgRating > 0 && (
                    <div className="flex items-center gap-1 mt-2">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="font-bold text-gray-900 text-sm">{liveAvgRating.toFixed(1)}</span>
                      <span className="text-gray-400 text-xs">({receivedReviews.length} reviews)</span>
                    </div>
                  )}
                </div>
                <div className="space-y-2.5 border-t border-gray-100 pt-4">
                  {u?.serviceLocation && <div className="flex items-center gap-2.5 text-sm text-gray-600"><MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />{u.serviceLocation}</div>}
                  {u?.phone && <div className="flex items-center gap-2.5 text-sm text-gray-600"><Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />{u.phone}</div>}
                  {u?.email && <div className="flex items-center gap-2.5 text-sm text-gray-600"><Mail className="w-4 h-4 text-gray-400 flex-shrink-0" /><span className="truncate">{u.email}</span></div>}
                </div>
              </div>

              <div className="card">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="stat-pill"><span className="text-xl font-bold text-primary-700">{liveCompletedJobs}</span><span className="text-xs text-gray-500 mt-0.5">{t('profile.completedJobs')}</span></div>
                  <div className="stat-pill"><span className="text-xl font-bold text-primary-700">{liveCompletedJobs > 0 ? '95%' : '-'}</span><span className="text-xs text-gray-500 mt-0.5">{t('profile.successRate')}</span></div>
                  <div className="stat-pill"><span className="text-xl font-bold text-primary-700">{u?.yearsOfExperience ?? 0}+</span><span className="text-xs text-gray-500 mt-0.5">Yrs</span></div>
                </div>
              </div>

              {/* Trust Score Panel — technician only */}
              {u?.id && <TrustScorePanel accountId={u.id} scoreType="TECHNICIAN" />}

              {u?.languages && u.languages.length > 0 && (
                <div className="card">
                  <div className="flex items-center gap-2 mb-3"><Globe className="w-4 h-4 text-gray-400" /><h3 className="text-sm font-bold text-gray-900">Languages</h3></div>
                  <div className="space-y-1.5">
                    {u.languages.map(lang => (
                      <div key={lang} className="flex items-center gap-2 text-sm text-gray-700"><div className="w-2 h-2 rounded-full bg-primary-400" />{lang}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 space-y-5">
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="section-title mb-0">{t('profile.skills')}</h3>
                  {editing && <button className="btn-ghost text-xs"><Settings className="w-3.5 h-3.5" /></button>}
                </div>
                {editing ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Primary Specialization</label>
                      <select className="input text-sm" value={form.specialization} onChange={e=>setForm(f=>({...f,specialization:e.target.value}))}>
                        <option value="">Select…</option>{SPECIALIZATIONS.map(s=><option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Additional Skills (comma-separated)</label>
                      <input className="input text-sm" placeholder="e.g. Carpentry, Welding" value={form.secondarySkills} onChange={e=>setForm(f=>({...f,secondarySkills:e.target.value}))} />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {skills.length > 0 ? skills.map(s => <span key={s} className="skill-tag">{s}</span>)
                      : <p className="text-sm text-gray-400">{t('profile.noSkills')} <button onClick={() => setEditing(true)} className="text-primary-600 hover:underline">{t('profile.addSkills')}</button></p>}
                  </div>
                )}
              </div>

              <div className="card">
                <h3 className="section-title">{t('profile.aboutMe')}</h3>
                {editing ? (
                  <div className="space-y-3">
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Tagline</label>
                      <input className="input text-sm" maxLength={100} value={form.tagline} onChange={e=>setForm(f=>({...f,tagline:e.target.value}))} /></div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Bio</label>
                      <textarea rows={4} className="input text-sm resize-none" maxLength={500} value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Years of Experience</label>
                        <input type="number" min={0} max={50} className="input text-sm" value={form.yearsOfExperience} onChange={e=>setForm(f=>({...f,yearsOfExperience:Number(e.target.value)}))} /></div>
                      <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Hourly Rate (ETB)</label>
                        <input type="number" min={0} className="input text-sm" value={form.hourlyRate} onChange={e=>setForm(f=>({...f,hourlyRate:Number(e.target.value)}))} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Service Location</label>
                        <input className="input text-sm" value={form.serviceLocation} onChange={e=>setForm(f=>({...f,serviceLocation:e.target.value}))} /></div>
                      <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Availability</label>
                        <select className="input text-sm" value={form.availability} onChange={e=>setForm(f=>({...f,availability:e.target.value}))}>
                          {AVAILABILITIES.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}
                        </select></div>
                    </div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone</label>
                      <input className="input text-sm" placeholder="+251 9XX XXX XXX" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">Languages</label>
                      <input className="input text-sm" placeholder="e.g. Amharic, English" value={form.languages} onChange={e=>setForm(f=>({...f,languages:e.target.value}))} /></div>
                  </div>
                ) : (
                  u?.bio
                    ? <p className="text-sm text-gray-600 leading-relaxed">{u.bio}</p>
                    : <p className="text-sm text-gray-400">{t('profile.noBio')} <button onClick={() => setEditing(true)} className="text-primary-600 hover:underline">{t('profile.addBio')}</button></p>
                )}
              </div>

              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary-600" /><h3 className="section-title mb-0">{t('profile.performance')}</h3></div>
                  <span className="text-xs text-gray-400">Last 6 Months</span>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-5">
                  {[
                    { icon: Star,       bg: 'bg-yellow-50', color: 'text-yellow-500', value: liveAvgRating > 0 ? liveAvgRating.toFixed(1) : 'N/A', label: t('dashboard.avgRating') },
                    { icon: CheckCircle,bg: 'bg-green-50',  color: 'text-green-600',  value: liveCompletedJobs > 0 ? '95%' : 'N/A', label: t('profile.successRate') },
                    { icon: Briefcase,  bg: 'bg-primary-50',color: 'text-primary-600',value: liveCompletedJobs, label: t('profile.completedJobs') },
                  ].map(({ icon: Icon, bg, color, value, label }) => (
                    <div key={label} className="flex items-center gap-2">
                      <div className={`w-9 h-9 ${bg} rounded-xl flex items-center justify-center`}><Icon className={`w-5 h-5 ${color}`} /></div>
                      <div><p className="text-lg font-bold text-gray-900">{value}</p><p className="text-xs text-gray-500">{label}</p></div>
                    </div>
                  ))}
                </div>
                {perfData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={120}>
                    <LineChart data={perfData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0,5]} tick={{ fontSize: 10 }} width={20} />
                      <Tooltip />
                      <Line type="monotone" dataKey="rating" stroke="#1d4ed8" strokeWidth={2} dot={{ fill: '#1d4ed8', r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-24 flex flex-col items-center justify-center text-gray-300">
                    <Award className="w-8 h-8 mb-1" />
                    <p className="text-xs">{t('profile.noPerformance')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )

  // ── CUSTOMER PROFILE ─────────────────────────────────────────────────────
  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={isTech ? t('profile.techTitle') : t('profile.custTitle')} />
        <div className="dashboard-content">
          <div className="flex items-center justify-between">
            {editing ? (
              <div className="flex gap-2">
                <button onClick={() => setEditing(false)} className="btn-secondary">{t('profile.cancel')}</button>
                <button onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {t('profile.saveChanges')}
                </button>
              </div>
            ) : (
              <button onClick={() => setEditing(true)} className="btn-primary">
                <Edit3 className="w-4 h-4" /> {t('profile.editProfile')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-5">
              <div className="card relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-r from-primary-600 to-primary-800 rounded-t-2xl" />
                <div className="relative pt-10 flex flex-col items-center text-center">
                  {/* Circular avatar */}
                  <div className="relative mb-3">
                    {avatarUrl
                      ? <img src={avatarUrl} alt="" className="w-24 h-24 rounded-full object-cover ring-4 ring-white shadow-md" />
                      : <div className="w-24 h-24 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-2xl ring-4 ring-white shadow-md">{initials}</div>
                    }
                    {uploading && (
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Change / Remove buttons */}
                  <div className="flex items-center gap-2 mb-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {avatarUrl ? 'Change' : 'Upload'}
                    </button>
                    {avatarUrl && (
                      <button
                        onClick={handleRemoveAvatar}
                        disabled={uploading}
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mb-2">JPEG, PNG or WebP · max 5 MB</p>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
                  {isVerified && <VerifiedBadge type="customer" label={t('profile.verifiedCust')} />}
                  <h2 className="text-xl font-bold text-gray-900 mt-2">{u?.firstName} {u?.lastName}</h2>
                  {u?.email && <p className="text-sm text-gray-500 mt-0.5">{u.email}</p>}
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                    {u?.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{u.phone}</span>}
                    {u?.serviceLocation && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{u.serviceLocation}</span>}
                  </div>
                </div>
              </div>

              <div className="card bg-primary-50 border-primary-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <HelpCircle className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{t('profile.needHelp')}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{t('profile.supportDesc')}</p>
                    <Link to="/dashboard/support" className="inline-block mt-2.5 btn-primary text-xs px-4 py-2">
                      {t('profile.contactSupport')}
                    </Link>
                  </div>
                </div>
              </div>

              {/* Customer Trust Score — only visible to the customer themselves */}
              {u?.id && <TrustScorePanel accountId={u.id} scoreType="CUSTOMER" />}
            </div>

            <div className="lg:col-span-2 space-y-5">
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-5 h-5 text-primary-600" />
                  <h3 className="section-title mb-0">{t('profile.personalInfo')}</h3>
                </div>
                {editing ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">{t('auth.firstName')}</label><input className="input text-sm" value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} /></div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">{t('auth.lastName')}</label><input className="input text-sm" value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))} /></div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">{t('profile.emailAddr')}</label><input className="input text-sm bg-gray-50 cursor-not-allowed" value={u?.email || ''} disabled /></div>
                    <div><label className="block text-xs font-semibold text-gray-600 mb-1.5">{t('profile.phoneNumber')}</label><input className="input text-sm" placeholder="+251 9XX XXX XXX" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
                    <div className="col-span-2"><label className="block text-xs font-semibold text-gray-600 mb-1.5">Service Location</label><input className="input text-sm" placeholder="e.g. Kebele 05, Debre Markos" value={form.serviceLocation} onChange={e=>setForm(f=>({...f,serviceLocation:e.target.value}))} /></div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      { label: t('profile.fullName'),    value: `${u?.firstName || ''} ${u?.lastName || ''}`.trim() },
                      { label: t('profile.emailAddr'),   value: u?.email  },
                      { label: t('profile.phoneNumber'), value: u?.phone  },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-start gap-4 py-2.5 border-b border-gray-50 last:border-0">
                        <span className="text-xs font-semibold text-gray-400 w-28 flex-shrink-0 mt-0.5">{label}</span>
                        <span className="text-sm font-medium text-gray-900">{value || <span className="text-gray-300 italic">—</span>}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-primary-600" />
                  <h3 className="section-title mb-0">{t('profile.accountStats')}</h3>
                </div>
                <div className="space-y-3">
                  {[
                    { icon: CalendarCheck, label: t('profile.totalBookings'),  value: totalBookings,     color: 'text-blue-600',   bg: 'bg-blue-50'   },
                    { icon: CheckCircle,   label: t('profile.completedJobs'),  value: completedBookings, color: 'text-green-600',  bg: 'bg-green-50'  },
                    { icon: Calendar,      label: t('profile.pendingReq'),     value: pendingBookings,   color: 'text-orange-600', bg: 'bg-orange-50' },
                  ].map(({ icon: Icon, label, value, color, bg }) => (
                    <div key={label} className="flex items-center gap-3">
                      <div className={`w-9 h-9 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}><Icon className={`w-5 h-5 ${color}`} /></div>
                      <div className="flex-1"><span className="text-sm text-gray-600">{label}</span></div>
                      <span className="font-bold text-gray-900">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary-600" />
                    <h3 className="section-title mb-0">{t('profile.recentActivity')}</h3>
                  </div>
                  <Link to="/dashboard/bookings" className="text-xs text-primary-600 font-semibold hover:underline">{t('dashboard.viewAll')} →</Link>
                </div>
                {bookings.length > 0 ? (
                  <div className="space-y-3">
                    {bookings.slice(0, 4).map(b => (
                      <div key={b.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${b.status === 'COMPLETED' ? 'bg-green-50' : b.status === 'PENDING' ? 'bg-orange-50' : 'bg-primary-50'}`}>
                          <CalendarCheck className={`w-4 h-4 ${b.status === 'COMPLETED' ? 'text-green-600' : b.status === 'PENDING' ? 'text-orange-600' : 'text-primary-600'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{b.serviceCategoryId}</p>
                          <p className="text-xs text-gray-400">{formatDate(b.createdAt)} · {b.status}</p>
                        </div>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${b.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : b.status === 'PENDING' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{b.status}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state py-8">
                    <CalendarCheck className="w-10 h-10 text-gray-200 mb-2" />
                    <p className="text-sm font-medium text-gray-500">{t('dashboard.noBookings')}</p>
                    <Link to="/book" className="mt-2 text-primary-600 text-xs hover:underline">{t('dashboard.bookService')} →</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
