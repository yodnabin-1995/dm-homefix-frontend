import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { accountApi, reviewApi } from '../lib/api'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import TrustScoreBadge from '../components/TrustScoreBadge'
import {
  Star, MapPin, Briefcase, Clock, CheckCircle, Shield,
  Phone, Send, Calendar, Heart,
  MessageSquare, ChevronRight, Mail, Image,
} from 'lucide-react'
import { formatDate } from '../lib/utils'
import { useState } from 'react'

interface TechProfile {
  id: string; firstName: string; lastName: string; avatarUrl?: string;
  specialization?: string; tagline?: string; bio?: string; yearsOfExperience?: number;
  serviceLocation?: string; serviceRadius?: string; hourlyRate?: number;
  availability?: string; secondarySkills?: string[]; languages?: string[];
  whyChooseMe?: string; facebookUrl?: string; linkedinUrl?: string; telegramHandle?: string;
  phone?: string; email?: string; previousEmployer?: string; portfolioUrls?: string[];
  trustScore?: number; avgRating?: number; totalJobs?: number;
  status?: string; createdAt?: string;
}

interface Review {
  id: string; rating: number; comment?: string; createdAt: string; customerId?: string;
}

function Stars({ n, size = 'md' }: { n: number; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5'
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${cls} ${i <= n ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
      ))}
    </div>
  )
}

const STORAGE_KEY = 'dm_favorites'
function isFav(id: string) {
  try { return (JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]') as string[]).includes(id) } catch { return false }
}
function toggleFav(id: string) {
  try {
    const favs: string[] = JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')
    const updated = favs.includes(id) ? favs.filter(f=>f!==id) : [...favs, id]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    return !favs.includes(id)
  } catch { return false }
}

export default function TechnicianProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [fav, setFav] = useState(() => isFav(id!))

  const { data: tech, isLoading, isError } = useQuery<TechProfile>({
    queryKey: ['tech-profile', id],
    queryFn: () => accountApi.get(`/technicians/${id}/profile`).then(r => r.data),
    enabled: !!id,
  })

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ['tech-reviews', id],
    queryFn: () => reviewApi.get(`/reviews?technicianId=${id}`).then(r => r.data).catch(() => []),
    enabled: !!id,
  })

  if (isLoading) return (
    <div className="min-h-screen flex flex-col"><Navbar />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4" />
          <p>Loading profile...</p>
        </div>
      </main>
      <Footer />
    </div>
  )

  if (isError || !tech) return (
    <div className="min-h-screen flex flex-col"><Navbar />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-700">Technician not found</h2>
          <Link to="/technicians" className="text-primary-600 hover:underline text-sm mt-2 inline-block">Browse all technicians</Link>
        </div>
      </main>
      <Footer />
    </div>
  )

  const initials = `${tech.firstName[0]}${tech.lastName[0]}`
  const availColor = tech.availability === 'AVAILABLE' ? 'bg-green-500' : tech.availability === 'APPOINTMENT' ? 'bg-yellow-400' : 'bg-gray-400'
  const availLabel = tech.availability === 'AVAILABLE' ? 'Available Now' : tech.availability === 'APPOINTMENT' ? 'By Appointment' : 'Unavailable'

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1">

        {/* Hero banner */}
        <section className="relative h-48 overflow-hidden">
          <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-primary-900/80" />
        </section>

        <div className="max-w-5xl mx-auto px-4 -mt-20 pb-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* ── Left sidebar ── */}
            <div className="space-y-5">

              {/* Profile card */}
              <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
                <div className="relative inline-block mb-3">
                  {tech.avatarUrl ? (
                    <img src={tech.avatarUrl} alt={tech.firstName} className="w-28 h-28 rounded-full object-cover ring-4 ring-white shadow-md mx-auto" />
                  ) : (
                    <div className="w-28 h-28 bg-gradient-to-br from-primary-400 to-primary-700 rounded-full flex items-center justify-center text-white text-4xl font-bold ring-4 ring-white shadow-md mx-auto">
                      {initials}
                    </div>
                  )}
                  <span className={`absolute bottom-1 right-1 w-5 h-5 ${availColor} border-2 border-white rounded-full`} />
                </div>

                <h1 className="text-xl font-bold text-gray-900">{tech.firstName} {tech.lastName}</h1>
                {tech.tagline && <p className="text-primary-600 text-sm font-medium mt-0.5">{tech.tagline}</p>}

                <div className="flex items-center justify-center gap-1 mt-2">
                  <Stars n={Math.round(tech.avgRating ?? 0)} />
                  <span className="text-sm font-bold text-gray-700 ml-1">{Number(tech.avgRating ?? 0).toFixed(1)}</span>
                  <span className="text-xs text-gray-400">({reviews.length})</span>
                </div>

                <div className="flex items-center justify-center mt-3">
                  <TrustScoreBadge score={tech.trustScore ?? 0} size="md" showLabel />
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm text-gray-600">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Status</span>
                    <span className={`font-semibold text-xs px-2 py-0.5 rounded-full ${availColor} text-white`}>{availLabel}</span>
                  </div>
                  {tech.hourlyRate && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Rate</span>
                      <span className="font-bold text-primary-700">ETB {tech.hourlyRate}/hr</span>
                    </div>
                  )}
                  {tech.yearsOfExperience != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Experience</span>
                      <span className="font-semibold">{tech.yearsOfExperience} yrs</span>
                    </div>
                  )}
                  {tech.totalJobs != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Jobs Done</span>
                      <span className="font-semibold">{tech.totalJobs}</span>
                    </div>
                  )}
                  {tech.serviceLocation && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Location</span>
                      <span className="font-semibold text-xs text-right max-w-[120px] truncate">{tech.serviceLocation}</span>
                    </div>
                  )}
                  {tech.createdAt && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Member since</span>
                      <span className="font-semibold text-xs">{formatDate(tech.createdAt)}</span>
                    </div>
                  )}
                </div>

                {/* Contact info */}
                {(tech.phone || tech.email) && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</p>
                    {tech.phone && (
                      <a href={`tel:${tech.phone}`} className="flex items-center gap-2 text-sm text-gray-700 hover:text-primary-600 transition-colors">
                        <Phone className="w-4 h-4 text-gray-400" /> {tech.phone}
                      </a>
                    )}
                    {tech.email && (
                      <a href={`mailto:${tech.email}`} className="flex items-center gap-2 text-sm text-gray-700 hover:text-primary-600 transition-colors">
                        <Mail className="w-4 h-4 text-gray-400" /> {tech.email}
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* CTA buttons */}
              <div className="space-y-2">
                <Link to={`/book?technicianId=${tech.id}`}
                  className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl transition-colors">
                  <Calendar className="w-4 h-4" /> Book Now
                </Link>
                <button onClick={() => setFav(toggleFav(tech.id))}
                  className={`w-full flex items-center justify-center gap-2 border font-semibold py-2.5 rounded-xl transition-colors text-sm ${
                    fav ? 'border-red-300 text-red-500 hover:bg-red-50' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}>
                  <Heart className={`w-4 h-4 ${fav ? 'fill-red-400 text-red-400' : ''}`} />
                  {fav ? 'Saved to Favorites' : 'Save to Favorites'}
                </button>
              </div>

              {/* Social links */}
              {(tech.facebookUrl || tech.linkedinUrl || tech.telegramHandle) && (
                <div className="bg-white rounded-2xl shadow-sm p-5">
                  <h3 className="font-bold text-gray-900 text-sm mb-3">Connect</h3>
                  <div className="space-y-2">
                    {tech.facebookUrl && (
                      <a href={tech.facebookUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
                        Facebook
                      </a>
                    )}
                    {tech.linkedinUrl && (
                      <a href={tech.linkedinUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-700 hover:underline">
                        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
                        LinkedIn
                      </a>
                    )}
                    {tech.telegramHandle && (
                      <a href={`https://t.me/${tech.telegramHandle.replace('@','')}`} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-sky-500 hover:underline">
                        <Send className="w-4 h-4" /> Telegram
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── Main content ── */}
            <div className="lg:col-span-2 space-y-5">

              {/* Specialization tags */}
              <div className="bg-white rounded-2xl shadow-sm p-5">
                <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-primary-600" /> Skills & Services
                </h2>
                <div className="flex flex-wrap gap-2">
                  {tech.specialization && (
                    <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-semibold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> {tech.specialization}
                    </span>
                  )}
                  {tech.secondarySkills?.map(s => (
                    <span key={s} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">{s}</span>
                  ))}
                </div>
                {tech.serviceRadius && (
                  <p className="text-xs text-gray-500 mt-3 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Serves: {tech.serviceRadius}
                  </p>
                )}
                {tech.languages && tech.languages.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    Languages: {tech.languages.join(', ')}
                  </p>
                )}
              </div>

              {/* About */}
              {tech.bio && (
                <div className="bg-white rounded-2xl shadow-sm p-5">
                  <h2 className="font-bold text-gray-900 mb-3">About</h2>
                  <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{tech.bio}</p>
                </div>
              )}

              {/* Why choose me */}
              {tech.whyChooseMe && (
                <div className="bg-primary-50 rounded-2xl p-5 border border-primary-100">
                  <h2 className="font-bold text-primary-800 mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Why Choose Me
                  </h2>
                  <p className="text-primary-700 text-sm leading-relaxed whitespace-pre-line">{tech.whyChooseMe}</p>
                </div>
              )}

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: Star,   label: 'Avg Rating', value: `${Number(tech.avgRating??0).toFixed(1)} / 5` },
                  { icon: Briefcase, label: 'Jobs Done', value: tech.totalJobs ?? 0 },
                  { icon: Clock, label: 'Experience', value: `${tech.yearsOfExperience ?? 0} yrs` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-white rounded-2xl shadow-sm p-4 text-center">
                    <Icon className="w-5 h-5 text-primary-600 mx-auto mb-1.5" />
                    <p className="text-xl font-bold text-gray-900">{value}</p>
                    <p className="text-xs text-gray-400">{label}</p>
                  </div>
                ))}
              </div>

              {/* Portfolio */}
              {tech.portfolioUrls && tech.portfolioUrls.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm p-5">
                  <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Image className="w-5 h-5 text-primary-600" /> Portfolio ({tech.portfolioUrls.length} photos)
                  </h2>
                  <div className="grid grid-cols-3 gap-2">
                    {tech.portfolioUrls.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noreferrer"
                        className="aspect-square rounded-xl overflow-hidden hover:opacity-90 transition-opacity block">
                        <img src={url} alt={`Work ${i+1}`} className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Previous Employer */}
              {tech.previousEmployer && (
                <div className="bg-white rounded-2xl shadow-sm p-5">
                  <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-primary-600" /> Work History
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-5 h-5 text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-700">{tech.previousEmployer}</p>
                  </div>
                </div>
              )}

              {/* Reviews */}
              <div className="bg-white rounded-2xl shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary-600" /> Reviews ({reviews.length})
                  </h2>
                </div>
                {reviews.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <Star className="w-10 h-10 mx-auto mb-2 opacity-20" />
                    <p className="text-sm">No reviews yet — be the first!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.slice(0, 5).map(r => (
                      <div key={r.id} className="border-b border-gray-50 pb-4 last:border-0">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-xs">
                            C
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <Stars n={r.rating} size="sm" />
                              <span className="text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        {r.comment && <p className="text-sm text-gray-600 leading-relaxed">"{r.comment}"</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Book CTA */}
              <div className="relative rounded-2xl overflow-hidden shadow-md">
                <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-primary-800/85" />
                <div className="relative z-10 p-6 flex items-center justify-between gap-4 flex-wrap">
                  <div className="text-white">
                    <h3 className="text-xl font-bold">Ready to book {tech.firstName}?</h3>
                    <p className="text-white/70 text-sm mt-0.5">Fast, reliable service in Debre Markos</p>
                  </div>
                  <Link to={`/book?technicianId=${tech.id}`}
                    className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-full transition-colors whitespace-nowrap">
                    Book Now <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
