import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import TrustScoreBadge from '../components/TrustScoreBadge'
import { Link } from 'react-router-dom'
import {
  Search, MapPin, Star, CheckCircle, Wrench, Clock,
  SlidersHorizontal, ChevronDown, Heart, ArrowRight,
  Zap, Shield, Award, Users, Grid3X3, List, X,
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
      next.has(id) ? next.delete(id) : next.add(id)
      localStorage.setItem('dm_favorites', JSON.stringify([...next]))
      return next
    })
  }

  const currentSortLabel = SORT_OPTIONS.find(o => o.value === sort)?.label ?? 'Best Match'

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-center" />
        {/* Full dark base so text is always readable regardless of image brightness */}
        <div className="absolute inset-0 bg-primary-950/80" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/60 via-primary-900/30 to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 mb-6">
            <Shield className="w-4 h-4 text-orange-400" />
            <span className="text-white/90 text-sm font-medium">All technicians are background-checked & verified</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-3 leading-tight">
            Find a Trusted <span className="text-orange-400">Technician</span>
          </h1>
          <p className="text-white/70 text-lg mb-10 max-w-xl">
            Browse verified home-repair experts in Debre Markos. Read real reviews, compare prices, and book instantly.
          </p>

          {/* Search bar */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
            <div className="flex items-center gap-3 flex-1 bg-white rounded-2xl px-4 py-3 shadow-xl">
              <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search by name, skill or service…"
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
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur border border-white/20 rounded-2xl px-4 py-3 text-white/80 text-sm">
              <MapPin className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <span>Debre Markos, Ethiopia</span>
            </div>
          </div>

          {/* Quick stats */}
          <div className="flex flex-wrap gap-6 mt-10">
            {[
              { icon: Users,  value: `${techs.length}+`, label: 'Active Technicians' },
              { icon: Award,  value: '4.8★',              label: 'Average Rating'     },
              { icon: Zap,    value: '< 2 hrs',           label: 'Avg Response Time'  },
              { icon: Shield, value: '100%',              label: 'Verified Experts'   },
            ].map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
                  <Icon className="w-4 h-4 text-orange-400" />
                </div>
                <div>
                  <p className="text-white font-bold text-sm leading-none">{value}</p>
                  <p className="text-white/50 text-xs mt-0.5">{label}</p>
                </div>
              </div>
            ))}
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

        {/* CTA banner */}
        {!isLoading && (
          <div className="mt-14 relative rounded-3xl overflow-hidden">
            <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-top" />
            <div className="absolute inset-0 bg-primary-950/85" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-900/60 to-primary-700/40" />
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 px-8 py-10">
              <div className="text-white text-center sm:text-left">
                <h2 className="text-2xl font-extrabold mb-1">Can't find the right technician?</h2>
                <p className="text-white/70">Post your job and let verified experts come to you with quotes.</p>
              </div>
              <Link to="/book"
                className="flex-shrink-0 flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-7 py-3.5 rounded-2xl transition-colors shadow-lg whitespace-nowrap">
                Post a Job <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  )
}
