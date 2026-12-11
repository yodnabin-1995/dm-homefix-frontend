import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { reviewApi, bookingService, jobService } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import ReviewModal from '../../components/ReviewModal'
import { formatDate } from '../../lib/utils'
import {
  Star, CheckCircle, Calendar,
  MapPin, Briefcase, Award, TrendingUp,
} from 'lucide-react'

/* ── Shared star display ── */
function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'w-6 h-6' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4'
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

interface Booking {
  id: string; serviceCategoryId: string; status: string
  location: string; preferredSchedule: string; technicianId?: string
}
interface ExistingReview { id: string; jobId: string; rating: number; comment?: string; createdAt: string }
interface JobData { id: string; bookingId: string; technicianId: string; status: string }

/* ─────────────────────────────────────────────────────────────────────────
   CUSTOMER VIEW — shows completed bookings and lets them write reviews
───────────────────────────────────────────────────────────────────────── */
function CustomerReviews() {
  const qc = useQueryClient()
  const [reviewTarget, setReviewTarget] = useState<{
    jobId: string; techName: string; techAvatar?: string; serviceName: string
  } | null>(null)

  const { data: bookings = [] } = useQuery<Booking[]>({
    queryKey: ['my-bookings'],
    queryFn: () => bookingService.list().then((r: { data?: Booking[] }) => r.data ?? (r as unknown as Booking[])),
  })

  const completed = (bookings as Booking[]).filter((b: Booking) => b.status === 'COMPLETED')

  // Fetch submitted reviews so we can show "already reviewed" state
  const { data: myReviews = [] } = useQuery<ExistingReview[]>({
    queryKey: ['my-reviews'],
    queryFn: () => reviewApi.get('/reviews/my').then(r => r.data).catch(() => []),
  })
  const reviewedJobIds = new Set(myReviews.map(r => r.jobId))

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Reviews" subtitle="Rate your completed services" />
        <div className="dashboard-content">

          {/* Summary card */}
          {myReviews.length > 0 && (
            <div className="card bg-gradient-to-r from-primary-50 to-primary-100/60 border-primary-200 mb-2">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-primary-900">{myReviews.length} review{myReviews.length !== 1 ? 's' : ''} submitted</p>
                  <p className="text-sm text-primary-600">Thank you for helping our community!</p>
                </div>
              </div>
            </div>
          )}

          {/* Completed bookings to review */}
          <div>
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              Completed Services
              <span className="text-sm font-normal text-gray-400 ml-1">({completed.length})</span>
            </h2>

            {completed.length === 0 ? (
              <div className="card text-center py-16">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="w-7 h-7 text-gray-300" />
                </div>
                <p className="font-semibold text-gray-700 mb-1">No completed bookings yet</p>
                <p className="text-sm text-gray-400">Your completed jobs will appear here for review.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {completed.map(booking => (
                  <CompletedBookingRow
                    key={booking.id}
                    booking={booking}
                    reviewedJobIds={reviewedJobIds}
                    onReview={setReviewTarget}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Reviews I already wrote */}
          {myReviews.length > 0 && (
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                Reviews You've Written
              </h2>
              <div className="space-y-3">
                {myReviews.map(r => (
                  <div key={r.id} className="card">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Stars value={r.rating} size="sm" />
                        {r.comment && (
                          <p className="text-sm text-gray-600 mt-2 leading-relaxed">"{r.comment}"</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(r.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {reviewTarget && (
        <ReviewModal
          jobId={reviewTarget.jobId}
          technicianName={reviewTarget.techName}
          technicianAvatar={reviewTarget.techAvatar}
          serviceName={reviewTarget.serviceName}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => {
            setReviewTarget(null)
            qc.invalidateQueries({ queryKey: ['my-reviews'] })
          }}
        />
      )}
    </div>
  )
}

/* Row for each completed booking — fetches its job ID lazily */
function CompletedBookingRow({ booking, reviewedJobIds, onReview }: {
  booking: Booking
  reviewedJobIds: Set<string>
  onReview: (target: { jobId: string; techName: string; techAvatar?: string; serviceName: string }) => void
}) {
  const [fetching, setFetching] = useState(false)

  const { data: jobData } = useQuery<JobData>({
    queryKey: ['job-by-booking', booking.id],
    queryFn: () => jobService.getByBooking(booking.id),
    retry: false,
  })

  const alreadyReviewed = jobData ? reviewedJobIds.has(jobData.id) : false

  async function handleReviewClick() {
    if (!jobData) { setFetching(true); return }
    onReview({
      jobId: jobData.id,
      techName: 'Technician',
      serviceName: booking.serviceCategoryId,
    })
    setFetching(false)
  }

  return (
    <div className="card hover:border-primary-200 transition-colors">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5 text-primary-600" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm">{booking.serviceCategoryId}</p>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />{booking.location}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />{formatDate(booking.preferredSchedule)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0">
          {alreadyReviewed ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-xl">
              <CheckCircle className="w-3.5 h-3.5" /> Reviewed
            </span>
          ) : (
            <button
              onClick={handleReviewClick}
              disabled={fetching || !jobData}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 px-4 py-2 rounded-xl transition-colors"
            >
              <Star className="w-3.5 h-3.5" />
              {fetching ? 'Loading…' : 'Write Review'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   TECHNICIAN VIEW — shows reviews received with rating breakdown
───────────────────────────────────────────────────────────────────────── */
function TechnicianReviews() {
  const { user } = useAuthStore()

  const { data: reviews = [], isLoading } = useQuery<ExistingReview[]>({
    queryKey: ['reviews-about-me', user?.id],
    queryFn: () => reviewApi.get(`/reviews/technician/${user?.id}`).then(r => r.data),
    enabled: !!user?.id,
  })

  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="My Reviews" subtitle="What customers say about your work" />
        <div className="dashboard-content">

          {/* Rating summary */}
          {reviews.length > 0 && (
            <div className="card mb-2">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Big average */}
                <div className="text-center flex-shrink-0">
                  <p className="text-6xl font-extrabold text-gray-900">{avg.toFixed(1)}</p>
                  <Stars value={avg} size="md" />
                  <p className="text-xs text-gray-400 mt-1">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</p>
                </div>
                {/* Bar chart */}
                <div className="flex-1 w-full space-y-2">
                  {[5,4,3,2,1].map(star => {
                    const count = reviews.filter(r => r.rating === star).length
                    const pct   = reviews.length ? (count / reviews.length) * 100 : 0
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="w-3 font-medium text-right">{star}</span>
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 flex-shrink-0" />
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-2 bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-5 text-gray-400">{count}</span>
                      </div>
                    )
                  })}
                </div>
                {/* Stats */}
                <div className="flex sm:flex-col gap-4 sm:gap-3">
                  <div className="text-center">
                    <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center mx-auto mb-1">
                      <TrendingUp className="w-5 h-5 text-amber-500" />
                    </div>
                    <p className="text-lg font-bold text-gray-900">{avg.toFixed(1)}</p>
                    <p className="text-xs text-gray-400">Avg rating</p>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center mx-auto mb-1">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    </div>
                    <p className="text-lg font-bold text-gray-900">{reviews.filter(r => r.rating >= 4).length}</p>
                    <p className="text-xs text-gray-400">Positive</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Review list */}
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="card h-24 animate-pulse bg-gray-50" />)}
            </div>
          ) : reviews.length === 0 ? (
            <div className="card text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-7 h-7 text-gray-300" />
              </div>
              <p className="font-semibold text-gray-700 mb-1">No reviews yet</p>
              <p className="text-sm text-gray-400">Complete jobs to start receiving reviews from customers.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r: ExistingReview) => (
                <div key={r.id} className="card hover:border-primary-200 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      C
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Stars value={r.rating} size="sm" />
                        <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(r.createdAt)}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-500 mb-1">
                        {['Poor','Fair','Good','Very Good','Excellent'][r.rating - 1]} · {r.rating}/5
                      </p>
                      {r.comment ? (
                        <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-xl px-3 py-2 mt-2">
                          "{r.comment}"
                        </p>
                      ) : (
                        <p className="text-xs text-gray-300 italic">No written comment</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

/* ── Root export — role-aware ── */
export default function DashboardReviewsPage() {
  const { user } = useAuthStore()
  if (user?.role === 'TECHNICIAN') return <TechnicianReviews />
  return <CustomerReviews />
}
