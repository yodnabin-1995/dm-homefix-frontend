import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { accountApi, reviewApi } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import TrustScoreBadge from '../components/TrustScoreBadge'
import TrustScorePanel from '../components/TrustScorePanel'
import {
  Star, MapPin, Briefcase, Clock, CheckCircle, Shield,
  Phone, Send, Calendar, Heart, MessageSquare, Mail,
  Image as ImageIcon, ChevronLeft, Award, Users,
  ArrowRight, Quote,
} from 'lucide-react'
import { formatDate } from '../lib/utils'
import { useState } from 'react'

interface TechProfile {
  id: string; firstName: string; lastName: string; avatarUrl?: string
  specialization?: string; tagline?: string; bio?: string; yearsOfExperience?: number
  serviceLocation?: string; serviceRadius?: string; hourlyRate?: number
  availability?: string; secondarySkills?: string[]; languages?: string[]
  whyChooseMe?: string; facebookUrl?: string; linkedinUrl?: string; telegramHandle?: string
  phone?: string; email?: string; previousEmployer?: string; portfolioUrls?: string[]
  trustScore?: number; avgRating?: number; totalJobs?: number
  status?: string; createdAt?: string
}

interface Review {
  id: string; rating: number; comment?: string; createdAt: string; customerId?: string
}

type Tab = 'overview' | 'portfolio' | 'reviews'

function Stars({ n, size = 'md' }: { n: number; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${cls} ${i <= n ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-200'}`} />
      ))}
    </div>
  )
}

const STORAGE_KEY = 'dm_favorites'
function getFavs(): string[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}
function saveFavs(favs: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favs))
}

function AvailBadge({ availability }: { availability?: string }) {
  if (availability === 'AVAILABLE')
    return <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Available Now</span>
  if (availability === 'APPOINTMENT')
    return <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-amber-400" />By Appointment</span>
  return <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-500 text-xs font-semibold px-3 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-gray-400" />Unavailable</span>
}

export default function TechnicianProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const [fav, setFav] = useState(() => getFavs().includes(id!))
  const [tab, setTab] = useState<Tab>('overview')
  const [lightbox, setLightbox] = useState<string | null>(null)

  // A technician should never see Book Now — only customers can book
  const isOwnProfile = user?.id === id
  const isTechnician = user?.role === 'TECHNICIAN'
  // canBook gates all booking CTAs — false for technicians viewing any profile
  const canBook = !isTechnician && !isOwnProfile

  const { data: tech, isLoading, isError } = useQuery<TechProfile>({
    queryKey: ['tech-profile', id],
    queryFn: () => accountApi.get(`/technicians/${id}/profile`).then(r => r.data),
    enabled: !!id,
  })

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ['tech-reviews', id],
    queryFn: () => reviewApi.get(`/reviews/technician/${id}`).then(r => r.data).catch(() => []),
    enabled: !!id,
  })

  // Compute live avgRating from actual reviews instead of stale account-service value
  const liveAvgRating = reviews.length > 0
    ? reviews.reduce((sum: number, r: Review) => sum + r.rating, 0) / reviews.length
    : 0
  const rating = liveAvgRating

  function toggleFav() {
    const favs = getFavs()
    const updated = favs.includes(id!)
      ? favs.filter(f => f !== id)
      : [...favs, id!]
    saveFavs(updated)
    setFav(!fav)
  }

  /* ── Loading ── */
  if (isLoading) return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mx-auto mb-5" />
          <p className="text-gray-400 font-medium">Loading profile…</p>
        </div>
      </main>
      <Footer />
    </div>
  )

  /* ── Error ── */
  if (isError || !tech) return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <Shield className="w-9 h-9 text-gray-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Technician not found</h2>
          <p className="text-gray-400 text-sm mb-6">This profile may have been removed or the link is incorrect.</p>
          <Link to="/technicians" className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm">
            <ChevronLeft className="w-4 h-4" /> Browse Technicians
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )

  const initials = `${tech.firstName[0]}${tech.lastName[0]}`
  const ratingDisplay = rating > 0 ? rating.toFixed(1) : '—'
  const hasPortfolio = (tech.portfolioUrls ?? []).length > 0
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'overview',  label: 'Overview'  },
    { key: 'portfolio', label: 'Portfolio', count: tech.portfolioUrls?.length },
    { key: 'reviews',   label: 'Reviews',   count: reviews.length },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* ── Cover photo ───────────────────────────────────────────────── */}
      <div className="relative h-44 sm:h-56 overflow-hidden">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-center" />
        {/* Strong dual-layer overlay — text always readable */}
        <div className="absolute inset-0 bg-primary-950/75" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-900/40 to-transparent" />

        {/* Back breadcrumb */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5">
          <Link to="/technicians"
            className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4" /> All Technicians
          </Link>
        </div>
      </div>

      {/* ── Profile identity strip ────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">

          {/* Avatar row — overlaps cover above, full white bg below */}
          <div className="flex items-end gap-4 -mt-16 relative z-10 pb-0">
            <div className="relative flex-shrink-0">
              {tech.avatarUrl ? (
                <img src={tech.avatarUrl} alt={tech.firstName}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-4 ring-white shadow-xl" />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-gradient-to-br from-primary-500 to-primary-800 rounded-2xl flex items-center justify-center text-white text-4xl font-extrabold ring-4 ring-white shadow-xl">
                  {initials}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center ring-2 ring-white shadow">
                <CheckCircle className="w-4 h-4 text-white fill-white" />
              </div>
            </div>
            {/* Spacer so CTA buttons align to same row as avatar on desktop */}
            <div className="hidden sm:flex flex-1" />
            {canBook && (
              <div className="hidden sm:flex items-center gap-2 pb-1 flex-shrink-0">
                <button onClick={toggleFav}
                  className={`p-2.5 rounded-xl border transition-colors ${fav ? 'border-red-200 bg-red-50 text-red-500' : 'border-gray-200 hover:bg-gray-50 text-gray-400'}`}>
                  <Heart className={`w-5 h-5 ${fav ? 'fill-red-400' : ''}`} />
                </button>
                <Link to={`/book?technicianId=${tech.id}`}
                  className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-6 py-2.5 rounded-xl transition-colors text-sm shadow-sm">
                  <Calendar className="w-4 h-4" /> Book Now
                </Link>
              </div>
            )}
          </div>

          {/* Name + meta — always on solid white, never over the image */}
          <div className="pt-4 pb-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-extrabold text-gray-900">{tech.firstName} {tech.lastName}</h1>
              <AvailBadge availability={tech.availability} />
            </div>
            {tech.tagline && (
              <p className="text-gray-500 text-sm mb-2">{tech.tagline}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {tech.specialization && (
                <span className="flex items-center gap-1 font-semibold text-primary-600">
                  <Briefcase className="w-3.5 h-3.5" />{tech.specialization}
                </span>
              )}
              {tech.serviceLocation && (
                <span className="flex items-center gap-1 text-gray-500"><MapPin className="w-3.5 h-3.5" />{tech.serviceLocation}</span>
              )}
              {tech.yearsOfExperience != null && (
                <span className="flex items-center gap-1 text-gray-500"><Clock className="w-3.5 h-3.5" />{tech.yearsOfExperience} yrs experience</span>
              )}
            </div>

            {/* Mobile CTA */}
            {canBook && (
              <div className="flex sm:hidden items-center gap-2 mt-4">
                <button onClick={toggleFav}
                  className={`p-2.5 rounded-xl border transition-colors ${fav ? 'border-red-200 bg-red-50 text-red-500' : 'border-gray-200 text-gray-400'}`}>
                  <Heart className={`w-5 h-5 ${fav ? 'fill-red-400' : ''}`} />
                </button>
                <Link to={`/book?technicianId=${tech.id}`}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold py-2.5 rounded-xl transition-colors text-sm">
                  <Calendar className="w-4 h-4" /> Book Now
                </Link>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-0 -mb-px mt-3">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  tab === t.key
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                {t.label}
                {t.count != null && t.count > 0 && (
                  <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    tab === t.key ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-500'
                  }`}>{t.count}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Page body ─────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── LEFT: main content ── */}
          <div className="lg:col-span-2 space-y-5">

            {/* ══ OVERVIEW TAB ══ */}
            {tab === 'overview' && (
              <>
                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { icon: Star,     label: 'Avg Rating',  value: ratingDisplay, sub: `/ 5.0` },
                    { icon: Users,    label: 'Jobs Done',   value: String(tech.totalJobs ?? 0), sub: 'completed' },
                    { icon: Award,    label: 'Experience',  value: `${tech.yearsOfExperience ?? 0}`, sub: 'years' },
                  ].map(({ icon: Icon, label, value, sub }) => (
                    <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4 text-center hover:border-primary-200 hover:shadow-sm transition-all">
                      <div className="w-9 h-9 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-2">
                        <Icon className="w-4 h-4 text-primary-600" />
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900">{value}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{label} <span className="text-gray-300">{sub}</span></p>
                    </div>
                  ))}
                </div>

                {/* About */}
                {tech.bio && (
                  <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <h2 className="font-bold text-gray-900 text-base mb-3 flex items-center gap-2">
                      <span className="w-1 h-5 bg-primary-600 rounded-full" />About {tech.firstName}
                    </h2>
                    <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{tech.bio}</p>
                  </div>
                )}

                {/* Skills & Services */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="font-bold text-gray-900 text-base mb-4 flex items-center gap-2">
                    <span className="w-1 h-5 bg-primary-600 rounded-full" />Skills & Services
                  </h2>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {tech.specialization && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 border border-primary-200 text-primary-700 rounded-xl text-sm font-semibold">
                        <CheckCircle className="w-3.5 h-3.5" />{tech.specialization}
                      </span>
                    )}
                    {tech.secondarySkills?.map(s => (
                      <span key={s} className="px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium">{s}</span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500 pt-3 border-t border-gray-50">
                    {tech.serviceRadius && (
                      <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-primary-400" />Service area: <strong className="text-gray-700">{tech.serviceRadius}</strong></span>
                    )}
                    {tech.languages && tech.languages.length > 0 && (
                      <span className="flex items-center gap-1.5"><MessageSquare className="w-4 h-4 text-primary-400" />Languages: <strong className="text-gray-700">{tech.languages.join(', ')}</strong></span>
                    )}
                  </div>
                </div>

                {/* Why choose me */}
                {tech.whyChooseMe && (
                  <div className="bg-gradient-to-br from-primary-50 to-primary-100/60 rounded-2xl border border-primary-200 p-6">
                    <h2 className="font-bold text-primary-800 text-base mb-3 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-primary-600" />Why Choose {tech.firstName}?
                    </h2>
                    <div className="flex gap-3">
                      <Quote className="w-8 h-8 text-primary-300 flex-shrink-0 mt-0.5" />
                      <p className="text-primary-700 text-sm leading-relaxed whitespace-pre-line">{tech.whyChooseMe}</p>
                    </div>
                  </div>
                )}

                {/* Work history */}
                {tech.previousEmployer && (
                  <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <h2 className="font-bold text-gray-900 text-base mb-4 flex items-center gap-2">
                      <span className="w-1 h-5 bg-primary-600 rounded-full" />Work History
                    </h2>
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Briefcase className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{tech.previousEmployer}</p>
                        <p className="text-xs text-gray-400 mt-0.5">Previous employer</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent reviews preview */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-gray-900 text-base flex items-center gap-2">
                      <span className="w-1 h-5 bg-primary-600 rounded-full" />Customer Reviews
                      {reviews.length > 0 && (
                        <span className="text-sm font-normal text-gray-400 ml-1">({reviews.length})</span>
                      )}
                    </h2>
                    {reviews.length > 3 && (
                      <button onClick={() => setTab('reviews')}
                        className="text-xs text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1">
                        See all <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {reviews.length === 0 ? (
                    <div className="text-center py-10">
                      <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Star className="w-6 h-6 text-gray-200" />
                      </div>
                      <p className="text-gray-400 text-sm font-medium">No reviews yet</p>
                      <p className="text-gray-300 text-xs mt-1">Be the first to leave a review after booking</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reviews.slice(0, 3).map(r => (
                        <div key={r.id} className="flex gap-3 p-4 bg-gray-50 rounded-xl">
                          <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
                            C
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <Stars n={r.rating} size="sm" />
                              <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(r.createdAt)}</span>
                            </div>
                            {r.comment && (
                              <p className="text-sm text-gray-600 leading-relaxed">"{r.comment}"</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ══ PORTFOLIO TAB ══ */}
            {tab === 'portfolio' && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 text-base mb-5 flex items-center gap-2">
                  <span className="w-1 h-5 bg-primary-600 rounded-full" />
                  Portfolio
                  {hasPortfolio && <span className="text-sm font-normal text-gray-400">({tech.portfolioUrls!.length} photos)</span>}
                </h2>
                {!hasPortfolio ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <ImageIcon className="w-7 h-7 text-gray-200" />
                    </div>
                    <p className="text-gray-400 font-medium">No portfolio photos yet</p>
                    <p className="text-gray-300 text-sm mt-1">The technician hasn't added work photos</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {tech.portfolioUrls!.map((url, i) => (
                      <button key={i} onClick={() => setLightbox(url)}
                        className="aspect-square rounded-xl overflow-hidden hover:scale-[1.02] hover:shadow-md transition-all block">
                        <img src={url} alt={`Work ${i + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ══ REVIEWS TAB ══ */}
            {tab === 'reviews' && (
              <div className="space-y-4">
                {/* Rating summary */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <div className="flex items-center gap-6">
                    <div className="text-center flex-shrink-0">
                      <p className="text-5xl font-extrabold text-gray-900">{ratingDisplay}</p>
                      <Stars n={Math.round(rating)} size="md" />
                      <p className="text-xs text-gray-400 mt-1">{reviews.length} reviews</p>
                    </div>
                    {/* Rating bars */}
                    <div className="flex-1 space-y-1.5">
                      {[5,4,3,2,1].map(star => {
                        const count = reviews.filter(r => r.rating === star).length
                        const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0
                        return (
                          <div key={star} className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="w-4 text-right font-medium">{star}</span>
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400 flex-shrink-0" />
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-2 bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-6 text-gray-400">{count}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {reviews.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Star className="w-7 h-7 text-gray-200" />
                    </div>
                    <p className="text-gray-500 font-semibold">No reviews yet</p>
                    <p className="text-gray-300 text-sm mt-1">Book this technician to leave a review</p>
                  </div>
                ) : (
                  reviews.map(r => (
                    <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold flex-shrink-0">
                          C
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <Stars n={r.rating} size="sm" />
                              <span className="text-xs font-semibold text-gray-700">{r.rating}.0</span>
                            </div>
                            <span className="text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                          </div>
                          {r.comment && (
                            <p className="text-sm text-gray-600 leading-relaxed mt-1">"{r.comment}"</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* ── RIGHT: Booking sidebar ── */}
          <div className="space-y-4">

            {/* Booking card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  {tech.hourlyRate ? (
                    <>
                      <span className="text-2xl font-extrabold text-gray-900">ETB {tech.hourlyRate}</span>
                      <span className="text-gray-400 text-sm font-normal"> /hr</span>
                    </>
                  ) : (
                    <span className="text-lg font-bold text-gray-700">Quote-based</span>
                  )}
                </div>
                <TrustScoreBadge score={tech.trustScore ?? 0} size="sm" showLabel />
              </div>

              {/* Rating line */}
              <div className="flex items-center gap-2 pb-4 border-b border-gray-100 mb-4">
                <Stars n={Math.round(rating)} size="sm" />
                <span className="text-sm font-bold text-gray-800">{ratingDisplay}</span>
                <span className="text-xs text-gray-400">({reviews.length} reviews)</span>
              </div>

              {/* Quick info */}
              <div className="space-y-2.5 mb-5 text-sm">
                {[
                  { icon: Briefcase, label: 'Specialization', value: tech.specialization ?? '—' },
                  { icon: MapPin,    label: 'Location',       value: tech.serviceLocation ?? 'Debre Markos' },
                  { icon: Clock,     label: 'Experience',     value: `${tech.yearsOfExperience ?? 0} years` },
                  { icon: Users,     label: 'Jobs Completed', value: `${tech.totalJobs ?? 0} jobs` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3.5 h-3.5 text-primary-500" />
                    </div>
                    <div className="flex-1 flex items-center justify-between gap-2">
                      <span className="text-gray-400">{label}</span>
                      <span className="font-semibold text-gray-800 text-right">{value}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* CTA */}
              {canBook ? (
                <>
                  <Link to={`/book?technicianId=${tech.id}`}
                    className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl transition-colors shadow-sm">
                    <Calendar className="w-4 h-4" /> Book Now
                  </Link>
                  <button onClick={toggleFav}
                    className={`w-full mt-2 flex items-center justify-center gap-2 border font-semibold py-2.5 rounded-xl transition-colors text-sm ${
                      fav ? 'border-red-200 bg-red-50 text-red-500' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}>
                    <Heart className={`w-4 h-4 ${fav ? 'fill-red-400' : ''}`} />
                    {fav ? 'Saved to Favorites' : 'Save to Favorites'}
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-500 font-semibold py-3 rounded-xl text-sm cursor-default">
                  <Shield className="w-4 h-4" /> This is your profile
                </div>
              )}
            </div>

            {/* Contact card */}
            {(tech.phone || tech.email) && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                  <span className="w-1 h-4 bg-primary-600 rounded-full" /> Contact
                </h3>
                <div className="space-y-2">
                  {tech.phone && (
                    <a href={`tel:${tech.phone}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors group">
                      <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
                        <Phone className="w-3.5 h-3.5 text-primary-600" />
                      </div>
                      <span className="text-sm text-gray-700 group-hover:text-primary-600 transition-colors">{tech.phone}</span>
                    </a>
                  )}
                  {tech.email && (
                    <a href={`mailto:${tech.email}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors group">
                      <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
                        <Mail className="w-3.5 h-3.5 text-primary-600" />
                      </div>
                      <span className="text-sm text-gray-700 group-hover:text-primary-600 transition-colors truncate">{tech.email}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Social card */}
            {(tech.facebookUrl || tech.linkedinUrl || tech.telegramHandle) && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                  <span className="w-1 h-4 bg-primary-600 rounded-full" /> Connect
                </h3>
                <div className="flex gap-2">
                  {tech.facebookUrl && (
                    <a href={tech.facebookUrl} target="_blank" rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors text-xs font-semibold">
                      <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
                      Facebook
                    </a>
                  )}
                  {tech.linkedinUrl && (
                    <a href={tech.linkedinUrl} target="_blank" rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors text-xs font-semibold">
                      <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
                      LinkedIn
                    </a>
                  )}
                  {tech.telegramHandle && (
                    <a href={`https://t.me/${tech.telegramHandle.replace('@','')}`} target="_blank" rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl bg-sky-50 text-sky-500 hover:bg-sky-100 transition-colors text-xs font-semibold">
                      <Send className="w-4 h-4" /> Telegram
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Trust Score Panel */}
            <TrustScorePanel accountId={tech.id} scoreType="TECHNICIAN" />

            {/* Member since */}
            {tech.createdAt && (
              <p className="text-xs text-gray-400 text-center px-2">
                Member since {formatDate(tech.createdAt)}
              </p>
            )}
          </div>
        </div>
      </main>

      {/* ── Lightbox ──────────────────────────────────────────────────── */}
      {lightbox && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="Portfolio" className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain" />
          <button className="absolute top-5 right-5 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
            onClick={() => setLightbox(null)}>✕</button>
        </div>
      )}

      <Footer />
    </div>
  )
}
