import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { bookingService, quoteService } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/utils'
import {
  Briefcase, Search, CheckCircle, MapPin, Calendar, FileText,
  Filter, Grid3x3, List, Clock, Image as ImageIcon,
  SlidersHorizontal, Package, X, Edit, Star,
} from 'lucide-react'
import { useT } from '../../hooks/useTranslation'
import SubmitQuoteModal from '../../components/SubmitQuoteModal'

interface Booking {
  id: string
  serviceCategoryId: string
  problemDescription: string
  location: string
  preferredSchedule: string
  status: string
  createdAt: string
  imageUrls?: string[]
  technicianId?: string
}

interface Quote {
  id: string
  bookingId: string
  amountMinorUnits: number
  currency: string
  description: string
  validUntil: string
  terms: string
  status: string
}

type ViewMode = 'grid' | 'list'
type SortOption = 'recent' | 'oldest' | 'location'

export default function OpenJobsPage() {
  const qc = useQueryClient()
  const { t } = useT()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')
  const [showQuoteModal, setShowQuoteModal] = useState<{ booking: Booking; existingQuote?: Quote } | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [selectedService, setSelectedService] = useState<string>('')
  const [showFilters, setShowFilters] = useState(false)

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['open-bookings'],
    queryFn: bookingService.getOpen,
  })

  // Fetch technician's quotes for all bookings
  const { data: myQuotes = [] } = useQuery<Quote[]>({
    queryKey: ['my-quotes'],
    queryFn: async () => {
      const quotes = await Promise.all(
        bookings.map(async (b) => {
          try {
            const quote = await quoteService.getMyQuote(b.id)
            return quote
          } catch {
            return null
          }
        })
      )
      return quotes.filter((q): q is Quote => q !== null)
    },
    enabled: bookings.length > 0,
  })

  // Helper to find existing quote for a booking
  const getQuoteForBooking = (bookingId: string) => {
    return myQuotes.find(q => q.bookingId === bookingId)
  }


  // Extract unique service categories
  const serviceCategories = Array.from(new Set(bookings.map(b => b.serviceCategoryId)))

  // Filter and sort
  let filtered = bookings.filter(b => {
    const matchesSearch = `${b.serviceCategoryId} ${b.location} ${b.problemDescription}`
      .toLowerCase()
      .includes(search.toLowerCase())
    const matchesService = !selectedService || b.serviceCategoryId === selectedService
    return matchesSearch && matchesService
  })

  if (sortBy === 'recent') {
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  } else if (sortBy === 'oldest') {
    filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  } else if (sortBy === 'location') {
    filtered.sort((a, b) => a.location.localeCompare(b.location))
  }

  const activeFilters = [selectedService].filter(Boolean).length

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar 
          title={t('openJobs.title')} 
          subtitle="Browse and accept available job requests"
        />
        <div className="dashboard-content">

          {/* Stats overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700">Available Jobs</p>
                  <p className="text-3xl font-bold text-blue-900 mt-1">{bookings.length}</p>
                </div>
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
            
            <div className="card bg-gradient-to-br from-green-50 to-green-100/50 border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700">With Photos</p>
                  <p className="text-3xl font-bold text-green-900 mt-1">
                    {bookings.filter(b => b.imageUrls && b.imageUrls.length > 0).length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                  <ImageIcon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="card bg-gradient-to-br from-purple-50 to-purple-100/50 border-purple-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700">Service Types</p>
                  <p className="text-3xl font-bold text-purple-900 mt-1">{serviceCategories.length}</p>
                </div>
                <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Search & Controls */}
          <div className="card">
            <div className="flex flex-col lg:flex-row gap-3">
              {/* Search */}
              <div className="flex-1 flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-2.5">
                <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={t('openJobs.searchPlaceholder')}
                  className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400"
                />
              </div>

              {/* Sort */}
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-2.5 min-w-[180px]">
                <SlidersHorizontal className="w-4 h-4 text-gray-400" />
                <select 
                  value={sortBy} 
                  onChange={e => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-sm outline-none flex-1 text-gray-700"
                >
                  <option value="recent">Most Recent</option>
                  <option value="oldest">Oldest First</option>
                  <option value="location">By Location</option>
                </select>
              </div>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-ghost relative ${showFilters ? 'bg-primary-50 text-primary-700' : ''}`}
              >
                <Filter className="w-4 h-4" />
                Filters
                {activeFilters > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {activeFilters}
                  </span>
                )}
              </button>

              {/* View toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded transition-colors ${
                    viewMode === 'list' ? 'bg-white shadow-sm text-primary-600' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded transition-colors ${
                    viewMode === 'grid' ? 'bg-white shadow-sm text-primary-600' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Grid3x3 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter panel */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-gray-700">Service Type:</span>
                  <button
                    onClick={() => setSelectedService('')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      !selectedService 
                        ? 'bg-primary-600 text-white' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    All Services
                  </button>
                  {serviceCategories.map(service => (
                    <button
                      key={service}
                      onClick={() => setSelectedService(service)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        selectedService === service 
                          ? 'bg-primary-600 text-white' 
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {service}
                    </button>
                  ))}
                </div>

                {activeFilters > 0 && (
                  <button
                    onClick={() => {
                      setSelectedService('')
                      setSearch('')
                    }}
                    className="mt-3 text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Results count */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-gray-900">{filtered.length}</span> {filtered.length === 1 ? 'job' : 'jobs'} found
            </p>
          </div>

          {/* Available bookings */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4">
              {[1, 2, 3].map(i => <div key={i} className="skeleton h-48 rounded-xl" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card py-16 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <Briefcase className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-base font-semibold text-gray-700 mb-1">
                {bookings.length === 0 ? t('openJobs.noBookings') : t('openJobs.noMatch')}
              </p>
              <p className="text-sm text-gray-500 mb-6">
                {bookings.length === 0 ? t('openJobs.noBookingsDesc') : t('openJobs.noMatchDesc')}
              </p>
              {bookings.length > 0 && (
                <button
                  onClick={() => {
                    setSearch('')
                    setSelectedService('')
                  }}
                  className="btn-primary px-6 py-2.5"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-1 md:grid-cols-2 gap-5' 
              : 'flex flex-col gap-4'
            }>
              {filtered.map(booking => (
                viewMode === 'grid' ? (
                  /* Grid Card View */
                  <div key={booking.id} className="card hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                          <Briefcase className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-base">{booking.serviceCategoryId}</h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StatusBadge status={booking.status} />
                            {booking.technicianId === user?.id && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> Preferred for you
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 mb-4">
                      {booking.problemDescription}
                    </p>

                    {/* Images preview */}
                    {booking.imageUrls && booking.imageUrls.length > 0 && (
                      <div className="flex gap-2 mb-4">
                        {booking.imageUrls.slice(0, 3).map((img, i) => (
                          <img key={i} src={img} alt="" className="w-20 h-20 rounded-lg object-cover border border-gray-200" />
                        ))}
                        {booking.imageUrls.length > 3 && (
                          <div className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-500">
                            +{booking.imageUrls.length - 3}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Meta info */}
                    <div className="space-y-2 mb-4 pb-4 border-b border-gray-100">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <MapPin className="w-3.5 h-3.5" />
                        {booking.location}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateTime(booking.preferredSchedule)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Clock className="w-3.5 h-3.5" />
                        Posted {formatDateTime(booking.createdAt)}
                      </div>
                    </div>

                    {/* Actions — quote only; customer accepts after reviewing quotes */}
                    <div className="flex gap-2">
                      {(() => {
                        const existingQuote = getQuoteForBooking(booking.id)
                        return existingQuote ? (
                          <button
                            onClick={() => setShowQuoteModal({ booking, existingQuote })}
                            className="btn-primary flex-1 text-sm"
                          >
                            <Edit className="w-4 h-4" /> Update Quote
                          </button>
                        ) : (
                          <button
                            onClick={() => setShowQuoteModal({ booking })}
                            className="btn-ghost flex-1 text-sm border border-primary-200 text-primary-600 hover:bg-primary-50"
                          >
                            <FileText className="w-4 h-4" /> Submit Quote
                          </button>
                        )
                      })()}
                    </div>
                  </div>
                ) : (
                  /* List View */
                  <div key={booking.id} className="card hover:shadow-md transition-shadow">
                    <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                      
                      {/* Left: Booking info */}
                      <div className="flex-1">
                        <div className="flex items-start gap-3">
                          <div className="w-11 h-11 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Briefcase className="w-5 h-5 text-primary-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-2">
                              <h3 className="font-bold text-gray-900 text-base">{booking.serviceCategoryId}</h3>
                              <StatusBadge status={booking.status} />
                              {booking.technicianId === user?.id && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> Preferred for you
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed mb-3">
                              {booking.problemDescription}
                            </p>
                            
                            {/* Meta info */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5" />
                                {booking.location}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDateTime(booking.preferredSchedule)}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                Posted {formatDateTime(booking.createdAt)}
                              </div>
                            </div>

                            {/* Photos preview */}
                            {booking.imageUrls && booking.imageUrls.length > 0 && (
                              <div className="flex gap-2 mt-3">
                                {booking.imageUrls.slice(0, 4).map((img, i) => (
                                  <img key={i} src={img} alt="" className="w-16 h-16 rounded-lg object-cover border border-gray-200" />
                                ))}
                                {booking.imageUrls.length > 4 && (
                                  <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-500">
                                    +{booking.imageUrls.length - 4}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Quote button — 4 states */}
                      <div className="flex lg:flex-col gap-2 flex-shrink-0">
                        {(() => {
                          const existingQuote = getQuoteForBooking(booking.id)
                          const status = existingQuote?.status

                          if (status === 'ACCEPTED') return (
                            <div className="flex flex-col items-end gap-1">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 text-green-700 text-xs font-bold rounded-xl">
                                <CheckCircle className="w-3.5 h-3.5" /> Quote Accepted!
                              </span>
                              <span className="text-xs text-green-600">Job created — check My Jobs</span>
                            </div>
                          )

                          if (status === 'DECLINED') return (
                            <div className="flex flex-col items-end gap-1">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-xl">
                                ✕ Not Selected
                              </span>
                              <span className="text-xs text-gray-400">Customer chose another technician</span>
                            </div>
                          )

                          if (status === 'PENDING') return (
                            <button
                              onClick={() => setShowQuoteModal({ booking, existingQuote })}
                              className="btn-primary whitespace-nowrap"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Quote Submitted
                            </button>
                          )

                          return (
                            <button
                              onClick={() => setShowQuoteModal({ booking })}
                              className="btn-ghost whitespace-nowrap border border-primary-200 text-primary-600 hover:bg-primary-50"
                            >
                              <FileText className="w-4 h-4" />
                              Submit Quote
                            </button>
                          )
                        })()}
                      </div>
                    </div>
                  </div>
                )
              ))}
            </div>
          )}

        </div>
      </main>

      {/* Quote submission modal */}
      {showQuoteModal && (
        <SubmitQuoteModal
          booking={showQuoteModal.booking}
          existingQuote={showQuoteModal.existingQuote}
          onClose={() => setShowQuoteModal(null)}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ['open-bookings'] })
            qc.invalidateQueries({ queryKey: ['my-quotes'] })
          }}
        />
      )}
    </div>
  )
}
