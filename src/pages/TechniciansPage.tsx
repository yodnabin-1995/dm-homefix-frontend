import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import TrustScoreBadge from '../components/TrustScoreBadge'
import { Link } from 'react-router-dom'
import {
  Search, MapPin, Star, CheckCircle, Wrench, Clock,
  SlidersHorizontal, ChevronDown, Heart, ArrowRight,
  Zap, Shield, Grid3X3, List, X,
} from 'lucide-react'
import { accountApi, catalogApi } from '../lib/api'

interface Technician {
  id: string
  firstName: string
  lastName: string
  specialization?: string
  avgRating?: number
  totalJobs?: number
  hourlyRate?: number
  status: string
  avatarUrl?: string
  serviceLocation?: string
  yearsOfExperience?: number
  tagline?: string
  availability?: string
  trustScore?: number
  secondarySkills?: string[]
}

interface Category { id: string; name: string }

type SortKey = 'best' | 'rating' | 'jobs' | 'rate_low' | 'rate_high'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'best',      label: 'Best Match'      },
  { value: 'rating',    label: 'Highest Rated'   },
  { value: 'jobs',      label: 'Most Experienced'},
  { value: 'rate_low',  label: 'Price: Low → High'},
  { value: 'rate_high', label: 'Price: High → Low'},
]

function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${cls} ${i <= Math.round(value)
          ? 'fill-amber-400 text-amber-400'
          : 'text-gray-200 fill-gray-200'}`} />
      ))}
    </div>
  )
}

function AvailabilityDot({ availability }: { availability?: string }) {
  if (availability === 'AVAILABLE')
    return <span className="flex items-center gap-1 text-xs font-medium text-emerald-600"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />Available</span>
  if (availability === 'APPOINTMENT')
    return <span className="flex items-center gap-1 text-xs font-medium text-amber-600"><span className="w-2 h-2 rounded-full bg-amber-400" />By Appointment</span>
  return <span className="flex items-center gap-1 text-xs font-medium text-gray-400"><span className="w-2 h-2 rounded-full bg-gray-300" />Unavailable</span>
}

export default function TechniciansPage() {
  const [search, setSearch]     = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [sort, setSort]         = useState<SortKey>('best')
  const [view, setView]         = useState<'grid' | 'list'>('grid')
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('dm_favorites') || '[]')) }
    catch { return new Set() }
  })
  const [showSort, setShowSort] = useState(false)

  const { data: techs = [], isLoading } = useQuery<Technician[]>({
    queryKey: ['technicians-list'],
    queryFn: () => accountApi.get('/technicians').then(r => r.data),
  })

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['catalog-public'],
    queryFn: () => catalogApi.get('/catalog?lang=en').then(r => r.data),
  })

  const catNames = ['All', ...categories.map(c => c.name)]

  const filtered = useMemo(() => {
    let list = techs.filter(t => {
      const q = search.toLowerCase()
      const matchSearch = !q || `${t.firstName} ${t.lastName} ${t.specialization ?? ''} ${t.tagline ?? ''}`.toLowerCase().includes(q)
      const matchCat = activeCat === 'All' || (t.specialization ?? '').toLowerCase().includes(activeCat.toLowerCase())
      return matchSearch && matchCat
    })
    switch (sort) {
      case 'rating':    list = [...list].sort((a,b) => (b.avgRating ?? 0) - (a.avgRating ?? 0)); break
      case 'jobs':      list = [...list].sort((a,b) => (b.totalJobs ?? 0) - (a.totalJobs ?? 0)); break
      case 'rate_low':  list = [...list].sort((a,b) => (a.hourlyRate ?? 0) - (b.hourlyRate ?? 0)); break
      case 'rate_high': list = [...list].sort((a,b) => (b.hourlyRate ?? 0) - (a.hourlyRate ?? 0)); break
      default:          list = [...list].sort((a,b) => (b.trustScore ?? 0) - (a.trustScore ?? 0))
    }
    return list
  }, [techs, search, activeCat, sort])

  function toggleFav(id: string) {
    setFavorites(prev => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      localStorage.setItem('dm_favorites', JSON.stringify([...next]))
      return next
    })
  }

  const currentSortLabel = SORT_OPTIONS.find(o => o.value === sort)?.label ?? 'Best Match'

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ minHeight: 500 }}>

        {/* Full-width bright background image — NO dark overlay */}
        <img
          src="/images/background.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Very light left-side tint so text is readable — stays bright, not dark */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to right, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.35) 45%, rgba(255,255,255,0.05) 70%, transparent 100%)',
          }}
        />

        {/* Bottom dark-navy wave (matches reference exactly) */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: 80,
            background: '#0d1f3c',
            clipPath: 'ellipse(58% 100% at 22% 100%)',
          }}
        />

        {/* Content */}
        <div
          className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full flex items-center"
          style={{ minHeight: 500, paddingTop: 48, paddingBottom: 80 }}
        >
          <div style={{ maxWidth: 580 }}>

            {/* Verified badge */}
            <div
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 mb-5"
              style={{ background: 'rgba(255,255,255,0.75)', border: '1px solid rgba(0,0,0,0.08)', backdropFilter: 'blur(6px)' }}
            >
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-3 h-3 text-white" />
              </div>
              <span className="text-gray-800 text-sm font-medium">All technicians are background-checked & verified</span>
            </div>

            {/* Headline — dark navy text on bright image, just like reference */}
            <h1 className="font-extrabold leading-tight mb-3" style={{ fontSize: 'clamp(2.4rem, 5vw, 3.6rem)' }}>
              <span style={{ color: '#0d1f3c' }}>Find a Trusted </span>
              <span style={{ color: '#f97316' }}>Technician</span>
            </h1>

            {/* Sub-headline */}
            <p className="text-base sm:text-lg mb-7 leading-relaxed font-medium" style={{ color: '#1e3a5f' }}>
              Browse verified home-repair experts in Debre Markos. Read real reviews, compare prices, and book instantly.
            </p>

            {/* Search + Location — joined pill row */}
            <div className="flex items-stretch shadow-xl rounded-full overflow-hidden" style={{ maxWidth: 580 }}>
              <div className="flex items-center gap-3 flex-1 bg-white px-5 py-3.5">
                <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Search by name, skill or service..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="flex-1 text-sm outline-none text-gray-800 placeholder-gray-400 bg-transparent"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="text-gray-300 hover:text-gray-500">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div
                className="flex items-center gap-2 px-5 py-3.5 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                style={{ background: '#f97316' }}
              >
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span>Debre Markos, Ethiopia</span>
                <ChevronDown className="w-4 h-4 opacity-80" />
              </div>
            </div>

            {/* Stats row — dark semi-transparent pills matching reference */}
            <div className="flex flex-wrap gap-3 mt-6">
              {[
                { icon: Zap,    value: `${techs.length > 0 ? techs.length : 500}+`, label: 'Active Technicians' },
                { icon: Star,   value: '4.8/5',   label: 'Average Rating'    },
                { icon: Clock,  value: '≤ 2 hrs', label: 'Avg Response Time' },
                { icon: Shield, value: '100%',     label: 'Verified Experts'  },
              ].map(({ icon: Icon, value, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-full px-4 py-2"
                  style={{
                    background: 'rgba(13,31,60,0.72)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.15)',
                  }}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: '#f97316' }} />
                  <div className="leading-none">
                    <p className="text-white text-xs font-medium">{label}</p>
                    <p className="text-sm font-extrabold mt-0.5" style={{ color: '#f97316' }}>{value}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ── Sticky filter bar ─────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
            {catNames.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCat(cat)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  activeCat === cat
                    ? 'bg-primary-600 text-white shadow-sm shadow-primary-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-primary-50 hover:text-primary-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-gray-900 font-bold text-lg">
              {activeCat === 'All' ? 'All Technicians' : activeCat}
              {!isLoading && (
                <span className="ml-2 text-sm font-normal text-gray-400">
                  ({filtered.length} {filtered.length === 1 ? 'result' : 'results'})
                </span>
              )}
            </p>
            {search && (
              <p className="text-xs text-gray-400 mt-0.5">
                Showing results for "<span className="text-primary-600 font-medium">{search}</span>"
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Sort dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowSort(v => !v)}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl px-3 py-2 hover:border-gray-300 transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4 text-gray-400" />
                {currentSortLabel}
                <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${showSort ? 'rotate-180' : ''}`} />
              </button>
              {showSort && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-50">
                  {SORT_OPTIONS.map(opt => (
                    <button key={opt.value} onClick={() => { setSort(opt.value); setShowSort(false) }}
                      className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                        sort === opt.value
                          ? 'text-primary-600 font-semibold bg-primary-50'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* View toggle */}
            <div className="flex border border-gray-200 rounded-xl overflow-hidden bg-white">
              <button onClick={() => setView('grid')}
                className={`p-2 transition-colors ${view === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-50'}`}>
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button onClick={() => setView('list')}
                className={`p-2 transition-colors ${view === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-50'}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Loading skeletons */}
        {isLoading && (
          <div className={view === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
            : 'flex flex-col gap-4'
          }>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-2xl flex-shrink-0" />
                  <div className="flex-1 space-y-3 pt-1">
                    <div className="h-4 bg-gray-100 rounded-full w-3/5" />
                    <div className="h-3 bg-gray-100 rounded-full w-2/5" />
                    <div className="h-3 bg-gray-100 rounded-full w-1/4" />
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <div className="flex-1 h-9 bg-gray-100 rounded-xl" />
                  <div className="flex-1 h-9 bg-gray-100 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-28">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <Wrench className="w-9 h-9 text-gray-300" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">No technicians found</h3>
            <p className="text-gray-400 text-sm mb-6">Try a different search or browse all categories.</p>
            <button onClick={() => { setSearch(''); setActiveCat('All') }}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">
              <X className="w-4 h-4" /> Clear filters
            </button>
          </div>
        )}

        {/* ── GRID VIEW ──────────────────────────────────────────────────── */}
        {!isLoading && filtered.length > 0 && view === 'grid' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(tech => {
              const initials = `${tech.firstName[0]}${tech.lastName[0]}`
              const isFav = favorites.has(tech.id)
              const rating = tech.avgRating ?? 0

              return (
                <div key={tech.id}
                  className="group bg-white rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-xl transition-all duration-200 flex flex-col overflow-hidden">

                  {/* Top color band */}
                  <div className="h-1.5 bg-gradient-to-r from-primary-500 to-primary-700 w-full" />

                  <div className="p-5 flex flex-col flex-1">
                    {/* Header row */}
                    <div className="flex items-start gap-3 mb-4">
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        {tech.avatarUrl
                          ? <img src={tech.avatarUrl} className="w-14 h-14 rounded-full object-cover" alt={tech.firstName} />
                          : <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-700 rounded-full flex items-center justify-center text-white text-lg font-bold">{initials}</div>
                        }
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />
                      </div>

                      {/* Name + meta */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <h3 className="font-bold text-gray-900 text-sm truncate">{tech.firstName} {tech.lastName}</h3>
                          <CheckCircle className="w-3.5 h-3.5 text-primary-500 flex-shrink-0" />
                        </div>
                        <p className="text-xs text-gray-500 truncate leading-snug">{tech.tagline ?? tech.specialization ?? 'General Technician'}</p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Stars value={rating} />
                          <span className="text-xs font-bold text-gray-700">{rating > 0 ? rating.toFixed(1) : '—'}</span>
                          <span className="text-xs text-gray-400">({tech.totalJobs ?? 0} jobs)</span>
                        </div>
                      </div>

                      {/* Fav + rate */}
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <button onClick={() => toggleFav(tech.id)}
                          className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-red-400 text-red-400' : 'text-gray-300'}`} />
                        </button>
                        {tech.hourlyRate
                          ? <p className="text-primary-600 font-bold text-sm">ETB {tech.hourlyRate}<span className="text-gray-400 font-normal text-xs">/hr</span></p>
                          : <p className="text-xs text-gray-400 font-medium">Quote-based</p>
                        }
                      </div>
                    </div>

                    {/* Info pills */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <AvailabilityDot availability={tech.availability} />
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <MapPin className="w-3 h-3" />{tech.serviceLocation ?? 'Debre Markos'}
                      </span>
                      {tech.yearsOfExperience != null && (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <Clock className="w-3 h-3" />{tech.yearsOfExperience} yrs
                        </span>
                      )}
                    </div>

                    {/* Trust score */}
                    {(tech.trustScore ?? 0) > 0 && (
                      <div className="mb-4">
                        <TrustScoreBadge score={tech.trustScore!} size="sm" showLabel />
                      </div>
                    )}

                    {/* Skills */}
                    {tech.specialization && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        <span className="px-2.5 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs font-semibold">
                          {tech.specialization}
                        </span>
                        {tech.secondarySkills?.slice(0, 2).map(s => (
                          <span key={s} className="px-2.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{s}</span>
                        ))}
                      </div>
                    )}

                    {/* CTA buttons — pushed to bottom */}
                    <div className="flex gap-2 mt-auto pt-3 border-t border-gray-50">
                      <Link to={`/technicians/${tech.id}`}
                        className="flex-1 text-center text-sm font-semibold text-primary-600 border border-primary-200 py-2 rounded-xl hover:bg-primary-50 transition-colors">
                        View Profile
                      </Link>
                      <Link to={`/book?technicianId=${tech.id}`}
                        className="flex-1 flex items-center justify-center gap-1 text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-xl transition-colors">
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ── LIST VIEW ──────────────────────────────────────────────────── */}
        {!isLoading && filtered.length > 0 && view === 'list' && (
          <div className="flex flex-col gap-3">
            {filtered.map(tech => {
              const initials = `${tech.firstName[0]}${tech.lastName[0]}`
              const isFav = favorites.has(tech.id)
              const rating = tech.avgRating ?? 0

              return (
                <div key={tech.id}
                  className="bg-white rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-lg transition-all duration-200 p-5">
                  <div className="flex items-center gap-5">

                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      {tech.avatarUrl
                        ? <img src={tech.avatarUrl} className="w-16 h-16 rounded-full object-cover" alt={tech.firstName} />
                        : <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-700 rounded-full flex items-center justify-center text-white text-xl font-bold">{initials}</div>
                      }
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />
                    </div>

                    {/* Info block */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <h3 className="font-bold text-gray-900">{tech.firstName} {tech.lastName}</h3>
                        <CheckCircle className="w-4 h-4 text-primary-500 flex-shrink-0" />
                        <AvailabilityDot availability={tech.availability} />
                      </div>
                      <p className="text-sm text-gray-500 mb-2">{tech.tagline ?? tech.specialization ?? 'General Technician'}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Stars value={rating} /><span className="font-bold text-gray-700 ml-0.5">{rating > 0 ? rating.toFixed(1) : '—'}</span> ({tech.totalJobs ?? 0} jobs)</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{tech.serviceLocation ?? 'Debre Markos'}</span>
                        {tech.yearsOfExperience != null && (
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{tech.yearsOfExperience} yrs exp.</span>
                        )}
                      </div>
                      {tech.specialization && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <span className="px-2.5 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs font-semibold">{tech.specialization}</span>
                          {tech.secondarySkills?.slice(0, 3).map(s => (
                            <span key={s} className="px-2.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{s}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right: price + trust + actions */}
                    <div className="flex-shrink-0 flex flex-col items-end gap-3">
                      <div className="text-right">
                        {tech.hourlyRate
                          ? <p className="text-primary-600 font-bold text-lg">ETB {tech.hourlyRate}<span className="text-gray-400 font-normal text-sm">/hr</span></p>
                          : <p className="text-sm text-gray-400">Quote-based</p>
                        }
                        {(tech.trustScore ?? 0) > 0 && <TrustScoreBadge score={tech.trustScore!} size="sm" showLabel />}
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleFav(tech.id)}
                          className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-red-400 text-red-400' : 'text-gray-400'}`} />
                        </button>
                        <Link to={`/technicians/${tech.id}`}
                          className="text-sm font-semibold text-primary-600 border border-primary-200 py-2 px-4 rounded-xl hover:bg-primary-50 transition-colors">
                          Profile
                        </Link>
                        <Link to={`/book?technicianId=${tech.id}`}
                          className="flex items-center gap-1.5 text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white py-2 px-4 rounded-xl transition-colors">
                          Book Now <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* CTA Section */}
        {!isLoading && (
          <div className="mt-16 mb-8">

            {/* Top divider label */}
            <div className="flex items-center gap-4 mb-8">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Need something else?</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Two-card row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              {/* Card 1 — Post a Job */}
              <div
                className="relative rounded-2xl overflow-hidden flex flex-col justify-between p-7 min-h-[180px]"
                style={{ background: 'linear-gradient(135deg, #0d1f3c 0%, #1a3a6b 100%)' }}
              >
                {/* Decorative circle */}
                <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full opacity-10" style={{ background: '#f97316' }} />
                <div className="absolute bottom-4 right-4 w-16 h-16 rounded-full opacity-10" style={{ background: '#f97316' }} />

                <div>
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-4" style={{ background: 'rgba(249,115,22,0.2)' }}>
                    <Wrench className="w-5 h-5" style={{ color: '#f97316' }} />
                  </div>
                  <h3 className="text-white text-xl font-extrabold mb-1">Can't find the right technician?</h3>
                  <p className="text-blue-200 text-sm leading-relaxed">Post your job and let verified experts come to you with competitive quotes.</p>
                </div>

                <Link
                  to="/book"
                  className="mt-5 inline-flex items-center gap-2 self-start text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
                  style={{ background: '#f97316' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#ea6c0a')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#f97316')}
                >
                  Post a Job <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Card 2 — Smart Match */}
              <div
                className="relative rounded-2xl overflow-hidden flex flex-col justify-between p-7 min-h-[180px]"
                style={{ background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)' }}
              >
                {/* Decorative circle */}
                <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full opacity-10" style={{ background: '#fff' }} />
                <div className="absolute bottom-4 right-4 w-16 h-16 rounded-full opacity-10" style={{ background: '#fff' }} />

                <div>
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-4" style={{ background: 'rgba(255,255,255,0.25)' }}>
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-white text-xl font-extrabold mb-1">Want the best match for you?</h3>
                  <p className="text-orange-100 text-sm leading-relaxed">Our smart engine ranks technicians by skill, rating, and availability — just for your job.</p>
                </div>

                <Link
                  to="/dashboard/find-technician"
                  className="mt-5 inline-flex items-center gap-2 self-start font-bold text-sm px-6 py-3 rounded-xl transition-colors"
                  style={{ background: '#fff', color: '#f97316' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#fff7ed')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                >
                  Smart Match Me <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

            </div>

            {/* Trust strip */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 py-4 px-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
              {[
                { icon: Shield,       text: '100% Verified Technicians' },
                { icon: Star,         text: 'Average 4.8/5 Rating'       },
                { icon: Clock,        text: 'Response within 2 hours'    },
                { icon: CheckCircle,  text: 'Satisfaction Guaranteed'    },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                  <Icon className="w-4 h-4 text-orange-500 flex-shrink-0" />
                  {text}
                </div>
              ))}
            </div>

          </div>
        )}

      </main>

      <Footer />
    </div>
  )
}
