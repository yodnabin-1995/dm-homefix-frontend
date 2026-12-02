import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { Link } from 'react-router-dom'
import { Search, MapPin, Star, CheckCircle, Filter, Wrench } from 'lucide-react'
import { accountApi, catalogApi } from '../lib/api'

interface Technician {
  id: string; firstName: string; lastName: string; email: string;
  specialization?: string; rating?: number; totalJobs?: number;
  hourlyRate?: number; status: string; avatarUrl?: string;
  serviceLocation?: string; yearsOfExperience?: number; tagline?: string;
}

interface Category { id: string; name: string }

export default function TechniciansPage() {
  const [search, setSearch]       = useState('')
  const [activeCat, setActiveCat] = useState('All')

  const { data: techs = [], isLoading } = useQuery<Technician[]>({
    queryKey: ['technicians-list'],
    queryFn: () => accountApi.get('/admin/users?role=TECHNICIAN').then(r => r.data),
  })

  // Real categories from the catalog service
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['catalog-public'],
    queryFn: () => catalogApi.get('/catalog?lang=en').then(r => r.data),
  })
  const catNames = ['All', ...categories.map(c => c.name)]

  const activeTechs = techs.filter(t => t.status === 'ACTIVE')
  const filtered = activeTechs.filter(t => {
    const matchSearch = `${t.firstName} ${t.lastName} ${t.specialization ?? ''}`.toLowerCase().includes(search.toLowerCase())
    const matchCat    = activeCat === 'All' || (t.specialization ?? '').toLowerCase().includes(activeCat.toLowerCase())
    return matchSearch && matchCat
  })

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">

        {/* Hero */}
        <section className="relative min-h-[300px] flex items-center overflow-hidden">
          <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover object-right" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary-900/95 via-primary-800/80 to-primary-700/20" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 py-16 w-full">
            <div className="max-w-2xl text-white">
              <h1 className="text-4xl font-extrabold mb-2">Find a Technician</h1>
              <p className="text-white/80 mb-6">Connect with verified technicians in Debre Markos.</p>
              <div className="flex gap-2 max-w-xl bg-white rounded-2xl p-2 shadow-xl">
                <div className="flex items-center gap-2 flex-1 px-3">
                  <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <input type="text" placeholder="Search by name or service…"
                    value={search} onChange={e => setSearch(e.target.value)}
                    className="flex-1 text-sm outline-none text-gray-700 py-2 bg-transparent" />
                </div>
                <div className="flex items-center gap-1.5 px-3 border-l border-gray-100 text-sm text-gray-500">
                  <MapPin className="w-4 h-4 text-primary-600" /> Debre Markos
                </div>
                <button className="bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm px-5 py-3 rounded-xl transition-colors">
                  Search
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-10 bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto px-4">

            {/* Category filters — from real catalog API */}
            <div className="flex gap-2 flex-wrap mb-6">
              {catNames.map(cat => (
                <button key={cat} onClick={() => setActiveCat(cat)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                    activeCat === cat
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-white text-gray-600 hover:bg-primary-50 hover:text-primary-600 border border-gray-200'
                  }`}>
                  {cat}
                </button>
              ))}
              <button className="ml-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:border-gray-300">
                <Filter className="w-4 h-4" /> Filters
              </button>
            </div>

            <div className="flex items-center justify-between mb-5">
              <p className="text-gray-600 text-sm font-medium">
                Available Technicians{' '}
                <span className="text-primary-600 font-bold">({filtered.length})</span>
              </p>
              <select className="text-sm border border-gray-200 rounded-xl px-3 py-1.5 outline-none text-gray-600 bg-white">
                <option>Sort by: Best Match</option>
                <option>Highest Rated</option>
              </select>
            </div>

            {/* Loading skeletons */}
            {isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 h-52 animate-pulse">
                    <div className="flex gap-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex-shrink-0" />
                      <div className="flex-1 space-y-2 pt-1">
                        <div className="h-4 bg-gray-100 rounded w-3/4" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                        <div className="h-3 bg-gray-100 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {!isLoading && filtered.length === 0 && (
              <div className="text-center py-24 text-gray-400">
                <Wrench className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No technicians found</h3>
                <p className="text-sm">Try a different search term or category.</p>
              </div>
            )}

            {/* Technician cards */}
            {!isLoading && filtered.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map(tech => {
                  const initials  = `${tech.firstName[0]}${tech.lastName[0]}`
                  const isOnline  = tech.status === 'ACTIVE'
                  return (
                    <div key={tech.id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition-shadow">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="relative flex-shrink-0">
                          {tech.avatarUrl
                            ? <img src={tech.avatarUrl} className="w-16 h-16 rounded-2xl object-cover" alt="" />
                            : <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white text-xl font-bold">{initials}</div>
                          }
                          {isOnline && <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-gray-900 truncate">{tech.firstName} {tech.lastName}</h3>
                            <CheckCircle className="w-4 h-4 text-primary-600 flex-shrink-0" />
                          </div>
                          <p className="text-sm text-gray-500 truncate">{tech.tagline ?? tech.specialization ?? 'General Technician'}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-sm font-bold text-gray-800">{tech.rating ?? '—'}</span>
                            {tech.totalJobs != null && <span className="text-xs text-gray-400">({tech.totalJobs} jobs)</span>}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {tech.hourlyRate ? <p className="text-primary-600 font-bold text-sm">ETB {tech.hourlyRate}/hr</p> : null}
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isOnline ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{tech.serviceLocation ?? 'Debre Markos'}</span>
                        {tech.yearsOfExperience != null && (
                          <span className="flex items-center gap-1"><Wrench className="w-3 h-3" />{tech.yearsOfExperience} yrs exp.</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Link to={`/technicians/${tech.id}`}
                          className="flex-1 text-center text-sm font-semibold text-primary-600 border border-primary-200 py-2 rounded-xl hover:bg-primary-50 transition-colors">
                          View Profile
                        </Link>
                        <Link to={`/book?technicianId=${tech.id}`}
                          className="flex-1 text-center text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-xl transition-colors">
                          Book Now
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
