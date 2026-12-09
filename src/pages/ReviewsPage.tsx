import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useT } from '../hooks/useTranslation'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { Star, MessageSquare, Shield, Award, TrendingUp, Quote, ChevronDown } from 'lucide-react'
import { reviewApi } from '../lib/api'
import { formatDate } from '../lib/utils'

interface Review {
  id: string
  customerId?: string
  customerName?: string
  technicianId?: string
  rating: number
  comment?: string
  createdAt: string
  serviceType?: string
}

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent']
const FILTER_OPTIONS = ['All', '5 Stars', '4 Stars', '3 Stars', '2 Stars', '1 Star']

function Stars({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5'
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${cls} ${i <= Math.round(value)
          ? 'fill-amber-400 text-amber-400'
          : 'fill-gray-100 text-gray-200'}`} />
      ))}
    </div>
  )
}

export default function ReviewsPage() {
  const { t } = useT()
  const [filter, setFilter] = useState('All')
  const [showAll, setShowAll]   = useState(false)

  const { data: reviews = [], isLoading } = useQuery<Review[]>({
    queryKey: ['public-reviews'],
    queryFn: () => reviewApi.get('/reviews').then(r => r.data),
  })

  const avg = reviews.length > 0
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0

  const filtered = reviews.filter(r =>
    filter === 'All' ? true : r.rating === parseInt(filter[0])
  )
  const visible = showAll ? filtered : filtered.slice(0, 9)

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <img src="/images/background.png" alt=""
          className="absolute inset-0 w-full h-full object-cover object-center" />
        {/* Strong solid dark base + gradient */}
        <div className="absolute inset-0 bg-primary-950/80" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/60 via-primary-900/30 to-transparent" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-5">
            <Shield className="w-4 h-4 text-orange-400" />
            <span className="text-white/80 text-sm font-medium">Verified customer reviews</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-3 leading-tight">
            {t('reviews.heroTitle') || 'What Our Customers'} <br />
            <span className="text-orange-400">Are Saying</span>
          </h1>
          <p className="text-white/60 text-lg max-w-lg">
            Real reviews from homeowners in Debre Markos who used DM HomeFix services.
          </p>

          {/* Live stats */}
          {reviews.length > 0 && (
            <div className="flex flex-wrap gap-6 mt-10">
              {[
                { icon: Star,       value: avg.toFixed(1),        label: 'Average Rating'   },
                { icon: MessageSquare, value: String(reviews.length), label: 'Total Reviews' },
                { icon: TrendingUp, value: `${Math.round(reviews.filter(r => r.rating >= 4).length / reviews.length * 100)}%`, label: 'Positive Reviews' },
              ].map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                    <Icon className="w-5 h-5 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-white font-extrabold text-lg leading-none">{value}</p>
                    <p className="text-white/50 text-xs mt-0.5">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-10">

        {/* ── Rating breakdown + filter ──────────────────────────────────── */}
        {reviews.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
            <div className="flex flex-col md:flex-row gap-8 items-center">

              {/* Big score */}
              <div className="text-center flex-shrink-0">
                <p className="text-7xl font-extrabold text-gray-900 leading-none">{avg.toFixed(1)}</p>
                <Stars value={avg} size="lg" />
                <p className="text-sm text-gray-400 mt-2">{reviews.length} verified reviews</p>
              </div>

              {/* Bar breakdown */}
              <div className="flex-1 w-full space-y-2.5">
                {[5,4,3,2,1].map(star => {
                  const count = reviews.filter(r => r.rating === star).length
                  const pct   = reviews.length ? (count / reviews.length) * 100 : 0
                  return (
                    <button key={star}
                      onClick={() => setFilter(filter === `${star} Stars` ? 'All' : `${star} Stars`)}
                      className={`w-full flex items-center gap-3 group transition-opacity ${
                        filter !== 'All' && filter !== `${star} Stars` ? 'opacity-40' : ''
                      }`}>
                      <span className="text-sm font-semibold text-gray-600 w-3">{star}</span>
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400 flex-shrink-0" />
                      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-2.5 bg-amber-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-sm text-gray-500 w-8 text-right">{count}</span>
                    </button>
                  )
                })}
              </div>

              {/* Score badges */}
              <div className="flex md:flex-col gap-3 flex-shrink-0">
                {[
                  { icon: Award,       color: 'text-amber-600 bg-amber-50 border-amber-200', label: 'Top Rated',  cond: avg >= 4.5 },
                  { icon: Shield,      color: 'text-green-600 bg-green-50 border-green-200',  label: 'Trusted',   cond: reviews.length >= 10 },
                  { icon: TrendingUp,  color: 'text-blue-600  bg-blue-50  border-blue-200',   label: 'Growing',   cond: true },
                ].filter(b => b.cond).map(({ icon: Icon, color, label }) => (
                  <div key={label} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${color}`}>
                    <Icon className="w-4 h-4" /> {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Filter tabs ───────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-2 mb-6">
          {FILTER_OPTIONS.map(opt => (
            <button key={opt} onClick={() => setFilter(opt)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                filter === opt
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-600'
              }`}>
              {opt}
              {opt !== 'All' && (
                <span className="ml-1 text-xs opacity-70">
                  ({reviews.filter(r => r.rating === parseInt(opt[0])).length})
                </span>
              )}
            </button>
          ))}
          <span className="ml-auto text-sm text-gray-400 self-center">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* ── Loading skeletons ─────────────────────────────────────────── */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 h-44 animate-pulse">
                <div className="flex gap-3 mb-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-100 rounded-full w-2/3" />
                    <div className="h-3 bg-gray-100 rounded-full w-1/3" />
                  </div>
                </div>
                <div className="h-3 bg-gray-100 rounded-full w-full mb-2" />
                <div className="h-3 bg-gray-100 rounded-full w-4/5" />
              </div>
            ))}
          </div>
        )}

        {/* ── Empty state ───────────────────────────────────────────────── */}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <MessageSquare className="w-9 h-9 text-gray-300" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">
              {reviews.length === 0 ? 'No reviews yet' : 'No reviews match this filter'}
            </h3>
            <p className="text-gray-400 text-sm mb-6">
              {reviews.length === 0
                ? 'Be the first to book a service and leave a review.'
                : 'Try a different star filter.'}
            </p>
            {filter !== 'All' && (
              <button onClick={() => setFilter('All')}
                className="bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">
                Show all reviews
              </button>
            )}
          </div>
        )}

        {/* ── Review grid ───────────────────────────────────────────────── */}
        {!isLoading && visible.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visible.map(r => (
                <div key={r.id}
                  className="bg-white rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-md transition-all duration-200 p-5 flex flex-col">

                  {/* Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-700 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {(r.customerName ?? r.customerId ?? 'C')[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-sm truncate">
                        {r.customerName ?? 'Customer'}
                      </p>
                      <p className="text-xs text-gray-400">{formatDate(r.createdAt)}</p>
                    </div>
                    {r.serviceType && (
                      <span className="text-xs bg-primary-50 text-primary-700 border border-primary-100 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                        {r.serviceType}
                      </span>
                    )}
                  </div>

                  {/* Stars + label */}
                  <div className="flex items-center gap-2 mb-3">
                    <Stars value={r.rating} size="sm" />
                    <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      {RATING_LABELS[r.rating]}
                    </span>
                  </div>

                  {/* Comment */}
                  <div className="flex-1 relative">
                    <Quote className="w-6 h-6 text-gray-100 absolute -top-1 -left-1" />
                    <p className="text-sm text-gray-600 leading-relaxed pl-4 italic">
                      {r.comment
                        ? `"${r.comment}"`
                        : <span className="text-gray-300 not-italic">No written comment</span>
                      }
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Show more */}
            {filtered.length > 9 && !showAll && (
              <div className="text-center mt-8">
                <button onClick={() => setShowAll(true)}
                  className="inline-flex items-center gap-2 border border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-600 font-semibold px-6 py-3 rounded-xl transition-colors bg-white">
                  <ChevronDown className="w-4 h-4" />
                  Show {filtered.length - 9} more reviews
                </button>
              </div>
            )}
          </>
        )}

        {/* ── CTA banner ────────────────────────────────────────────────── */}
        {!isLoading && (
          <div className="mt-14 relative rounded-3xl overflow-hidden">
            <img src="/images/background.png" alt=""
              className="absolute inset-0 w-full h-full object-cover object-top" />
            <div className="absolute inset-0 bg-primary-950/85" />
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 px-8 py-10">
              <div className="text-white text-center sm:text-left">
                <h2 className="text-2xl font-extrabold mb-1">Ready to experience the difference?</h2>
                <p className="text-white/60">Book a trusted technician today and join our happy customers.</p>
              </div>
              <a href="/book"
                className="flex-shrink-0 bg-orange-500 hover:bg-orange-600 text-white font-bold px-7 py-3.5 rounded-2xl transition-colors shadow-lg whitespace-nowrap">
                Book a Service →
              </a>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
