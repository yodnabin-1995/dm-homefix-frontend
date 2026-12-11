import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { matchingService, catalogApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import TrustScoreBadge from '../../components/TrustScoreBadge'
import {
  Search, Star, Briefcase, CheckCircle, Zap,
  Award, Clock, ChevronRight, MapPin, RefreshCw,
} from 'lucide-react'

interface Technician {
  id: string; firstName: string; lastName: string; avatarUrl?: string
  specialization?: string; tagline?: string; serviceLocation?: string
  avgRating?: number; totalJobs?: number; trustScore?: number
  hourlyRate?: number; yearsOfExperience?: number; availability?: string
}

interface MatchResult {
  technician: Technician
  matchScore: number
  matchReasons: string[]
  categoryMatch: boolean
  availabilityMatch: boolean
}

interface Category { id: string; name: string }

const AVAIL_COLOR: Record<string, string> = {
  AVAILABLE:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  APPOINTMENT:  'bg-amber-50 text-amber-700 border-amber-200',
  UNAVAILABLE:  'bg-gray-100 text-gray-500 border-gray-200',
}
const AVAIL_DOT: Record<string, string> = {
  AVAILABLE:    'bg-emerald-500 animate-pulse',
  APPOINTMENT:  'bg-amber-400',
  UNAVAILABLE:  'bg-gray-400',
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-blue-500' : score >= 40 ? 'bg-orange-400' : 'bg-gray-300'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-bold ${score >= 80 ? 'text-green-600' : score >= 60 ? 'text-blue-600' : 'text-gray-500'}`}>
        {score}%
      </span>
    </div>
  )
}

export default function MatchedTechniciansPage() {
  const [searchParams] = useSearchParams()
  const [serviceCategory, setServiceCategory] = useState(searchParams.get('service') ?? '')
  const [location,        setLocation]        = useState(searchParams.get('location') ?? '')
  const [searched,        setSearched]        = useState(!!(searchParams.get('service') && searchParams.get('location')))

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['catalog-public'],
    queryFn: () => catalogApi.get('/catalog?lang=en').then(r => r.data),
  })

  const { data: results, isLoading, refetch } = useQuery<{ data: MatchResult[]; total: number }>({
    queryKey: ['matched-technicians', serviceCategory, location],
    queryFn:  () => matchingService.findTechnicians({ serviceCategory, location }),
    enabled:  searched && !!serviceCategory && !!location,
    staleTime: 60_000,
  })

  const matches = results?.data ?? []

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Find a Technician" subtitle="Matched to your service needs" />
        <div className="dashboard-content">

          {/* Search form */}
          <div className="card">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Service Needed</label>
                <select className="input text-sm" value={serviceCategory} onChange={e => setServiceCategory(e.target.value)}>
                  <option value="">Select service…</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Your Location
                </label>
                <input className="input text-sm" placeholder="e.g. Kebele 05, Debre Markos"
                  value={location} onChange={e => setLocation(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && setSearched(true)} />
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => { setSearched(true); refetch() }}
                  disabled={!serviceCategory || !location}
                  className="btn-primary w-full disabled:opacity-40 flex items-center justify-center gap-2">
                  <Search className="w-4 h-4" /> Find Technicians
                </button>
              </div>
            </div>
          </div>

          {/* How scoring works */}
          <div className="card bg-primary-50 border-primary-100 p-4">
            <p className="text-xs font-bold text-primary-800 mb-2">How we match technicians</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs text-primary-700">
              {[
                { icon: Briefcase, label: 'Service match', pts: '40 pts' },
                { icon: Zap,       label: 'Availability',  pts: '20 pts' },
                { icon: Star,      label: 'Rating',        pts: '20 pts' },
                { icon: Award,     label: 'Trust score',   pts: '10 pts' },
                { icon: Clock,     label: 'Experience',    pts: '10 pts' },
              ].map(({ icon: Icon, label, pts }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-primary-500 flex-shrink-0" />
                  <span>{label} <strong>{pts}</strong></span>
                </div>
              ))}
            </div>
          </div>

          {/* Results */}
          {!searched && (
            <div className="card text-center py-16">
              <Search className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">Select a service and enter your location to find matched technicians</p>
            </div>
          )}

          {searched && isLoading && (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="card h-28 animate-pulse bg-gray-50" />)}
            </div>
          )}

          {searched && !isLoading && matches.length === 0 && (
            <div className="card text-center py-16">
              <Briefcase className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="font-semibold text-gray-700">No technicians found for {serviceCategory}</p>
              <p className="text-sm text-gray-400 mt-1">Try a different service category or check back later.</p>
            </div>
          )}

          {searched && !isLoading && matches.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-700">
                  {matches.length} technician{matches.length > 1 ? 's' : ''} matched for <span className="text-primary-600">{serviceCategory}</span>
                </p>
                <button onClick={() => refetch()} className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>

              <div className="space-y-4">
                {matches.map((result, idx) => {
                  const tech = result.technician
                  const initials = `${tech.firstName[0]}${tech.lastName[0]}`
                  const avail = tech.availability ?? 'UNAVAILABLE'

                  return (
                    <div key={tech.id} className={`card hover:border-primary-200 hover:shadow-md transition-all ${idx === 0 ? 'border-primary-300 bg-primary-50/30' : ''}`}>
                      {idx === 0 && (
                        <div className="flex items-center gap-1.5 mb-3 -mt-1">
                          <Award className="w-4 h-4 text-primary-600" />
                          <span className="text-xs font-bold text-primary-700">Best Match</span>
                        </div>
                      )}

                      <div className="flex items-start gap-4">
                        {/* Avatar */}
                        <div className="relative flex-shrink-0">
                          {tech.avatarUrl
                            ? <img src={tech.avatarUrl} className="w-14 h-14 rounded-full object-cover" alt="" />
                            : <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold">{initials}</div>
                          }
                          <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${AVAIL_DOT[avail] ?? 'bg-gray-400'}`} />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <h3 className="font-bold text-gray-900">{tech.firstName} {tech.lastName}</h3>
                            <CheckCircle className="w-4 h-4 text-primary-500 flex-shrink-0" />
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${AVAIL_COLOR[avail]}`}>
                              <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${AVAIL_DOT[avail]}`} />
                              {avail === 'AVAILABLE' ? 'Available Now' : avail === 'APPOINTMENT' ? 'By Appointment' : 'Unavailable'}
                            </span>
                          </div>

                          <p className="text-sm text-gray-500 mb-2">{tech.tagline ?? tech.specialization}</p>

                          {/* Match score */}
                          <div className="mb-2">
                            <p className="text-xs text-gray-400 mb-1">Match score</p>
                            <ScoreBar score={result.matchScore} />
                          </div>

                          {/* Match reasons */}
                          <div className="flex flex-wrap gap-1.5">
                            {result.matchReasons.map(r => (
                              <span key={r} className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full">
                                ✓ {r}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Right: stats + CTAs */}
                        <div className="flex-shrink-0 flex flex-col items-end gap-2">
                          {tech.trustScore != null && tech.trustScore > 0 && (
                            <TrustScoreBadge score={tech.trustScore} size="sm" showLabel />
                          )}
                          <div className="text-right">
                            {tech.hourlyRate && <p className="text-primary-600 font-bold text-sm">ETB {tech.hourlyRate}/hr</p>}
                            {(tech.avgRating ?? 0) > 0 && (
                              <p className="text-xs text-gray-500 flex items-center gap-0.5 justify-end">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                {tech.avgRating!.toFixed(1)} ({tech.totalJobs ?? 0} jobs)
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2 mt-1">
                            <Link to={`/technicians/${tech.id}`}
                              className="text-xs font-semibold text-primary-600 border border-primary-200 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-colors">
                              Profile
                            </Link>
                            <Link to={`/book?technicianId=${tech.id}`}
                              className="text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                              Book <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
