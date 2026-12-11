import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { bookingService, quoteService, paymentService, jobService } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import StatusBadge from '../../components/StatusBadge'
import ReviewModal from '../../components/ReviewModal'
import { formatDateTime } from '../../lib/utils'
import {
  ArrowLeft, MapPin, Calendar, FileText, CheckCircle, XCircle,
  Loader2, CreditCard, Clock, Star, User, Hash, ShieldCheck,
  AlertTriangle, ChevronRight, Banknote, Receipt,
} from 'lucide-react'
import { useT } from '../../hooks/useTranslation'
import toast from 'react-hot-toast'

interface Booking {
  id: string
  serviceCategoryId: string
  problemDescription: string
  location: string
  preferredSchedule: string
  status: string
  createdAt: string
  images?: string[]
  technicianId?: string
}

interface Quote {
  id: string
  bookingId: string
  technicianId: string
  amountMinorUnits: number
  currency: string
  description: string
  status: string
  createdAt: string
  validUntil?: string
  terms?: string
  technician?: {
    firstName: string
    lastName: string
    avatarUrl?: string
    avgRating?: number
    totalJobs?: number
  }
}

interface Payment {
  id: string
  bookingId: string
  amount: number
  amountMinorUnits?: number
  status: string
  method?: string
  transactionId?: string
  createdAt: string
  paidAt?: string
}

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED']

function ProgressStepper({ status }: { status: string }) {
  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <span className="text-sm font-semibold text-red-700">This booking was cancelled</span>
      </div>
    )
  }

  const currentIndex = STATUS_STEPS.indexOf(status)

  return (
    <div className="flex items-center gap-0">
      {STATUS_STEPS.map((step, i) => {
        const done = i < currentIndex
        const active = i === currentIndex
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                done    ? 'bg-green-500 border-green-500 text-white' :
                active  ? 'bg-primary-600 border-primary-600 text-white shadow-md shadow-primary-200' :
                          'bg-white border-gray-200 text-gray-400'
              }`}>
                {done ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium whitespace-nowrap hidden sm:block ${
                done ? 'text-green-600' : active ? 'text-primary-700' : 'text-gray-400'
              }`}>
                {step.replace('_', ' ')}
              </span>
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 mt-[-14px] ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { t } = useT()
  const [showReview, setShowReview] = useState(false)

  const { data: booking, isLoading: loadingBooking } = useQuery<Booking>({
    queryKey: ['booking', id],
    queryFn: () => bookingService.get(id!),
    enabled: !!id,
  })

  const { data: quotes = [], isLoading: loadingQuotes } = useQuery<Quote[]>({
    queryKey: ['quotes', id],
    queryFn: () => quoteService.getForBooking(id!),
    enabled: !!id && booking?.status !== 'PENDING',
  })

  const { data: payments = [], isLoading: loadingPayment } = useQuery<Payment[]>({
    queryKey: ['payment', id],
    queryFn: () => paymentService.getByBooking(id!),
    enabled: !!id && ['COMPLETED', 'PAID'].includes(booking?.status || ''),
    retry: false,
  })
  const payment = Array.isArray(payments) ? payments[0] : (payments as Payment)

  // Fetch job ID for review submission (only needed when booking is COMPLETED)
  const { data: jobData } = useQuery<{ id: string }>({
    queryKey: ['job-by-booking', id],
    queryFn: () => jobService.getByBooking(id!),
    enabled: !!id && booking?.status === 'COMPLETED',
    retry: false,
  })

  const acceptQuoteMutation = useMutation({
    mutationFn: (quoteId: string) => quoteService.accept(quoteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking', id] })
      qc.invalidateQueries({ queryKey: ['quotes', id] })
      qc.invalidateQueries({ queryKey: ['my-bookings'] })
      toast.success(t('bookingDetails.quoteAccepted'))
    },
    onError: () => toast.error(t('bookingDetails.quoteAcceptError')),
  })

  const declineQuoteMutation = useMutation({
    mutationFn: (quoteId: string) => quoteService.decline(quoteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotes', id] })
      toast.success(t('bookingDetails.quoteDeclined'))
    },
    onError: () => toast.error(t('bookingDetails.quoteDeclineError')),
  })

  // Edit booking state (only for PENDING bookings)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ problemDescription: '', location: '', preferredSchedule: '' })

  const editMutation = useMutation({
    mutationFn: (data: { problemDescription?: string; location?: string; preferredSchedule?: string }) =>
      bookingService.update(id!, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking', id] })
      qc.invalidateQueries({ queryKey: ['my-bookings'] })
      toast.success('Booking updated successfully')
      setEditOpen(false)
    },
    onError: () => toast.error('Failed to update booking'),
  })

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loadingBooking) {
    return (
      <div className="dashboard-layout">
        <DashboardSidebar />
        <main className="dashboard-main">
          <DashboardTopbar title={t('bookingDetails.title')} />
          <div className="dashboard-content">
            <div className="skeleton h-8 w-36 rounded-lg mb-6" />
            <div className="skeleton h-64 rounded-2xl mb-5" />
            <div className="skeleton h-48 rounded-2xl" />
          </div>
        </main>
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="dashboard-layout">
        <DashboardSidebar />
        <main className="dashboard-main">
          <DashboardTopbar title={t('bookingDetails.title')} />
          <div className="dashboard-content">
            <div className="card py-16 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-base font-semibold text-gray-700 mb-1">{t('bookingDetails.notFound')}</p>
              <button onClick={() => navigate('/dashboard/bookings')} className="btn-primary mt-4 px-6">
                {t('bookingDetails.backToBookings')}
              </button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  const pendingQuotes = quotes.filter(q => q.status === 'PENDING')
  const acceptedQuote = quotes.find(q => q.status === 'ACCEPTED')

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar
          title={t('bookingDetails.title')}
          subtitle={booking.serviceCategoryId}
        />
        <div className="dashboard-content">

          {/* Back button + Edit button for PENDING bookings */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/dashboard/bookings')}
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              {t('bookingDetails.backToBookings')}
            </button>
            {booking.status === 'PENDING' && (
              <button
                onClick={() => {
                  setEditForm({
                    problemDescription: booking.problemDescription,
                    location: booking.location,
                    preferredSchedule: new Date(booking.preferredSchedule).toISOString().slice(0, 16),
                  })
                  setEditOpen(true)
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-200 px-4 py-2 rounded-xl transition-colors"
              >
                <FileText className="w-4 h-4" /> Edit Booking
              </button>
            )}
          </div>

          {/* ── Main two-column layout ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* LEFT — Main content (2/3 width) */}
            <div className="xl:col-span-2 space-y-5">

              {/* Header card */}
              <div className="card">
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-7 h-7 text-primary-600" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">{booking.serviceCategoryId}</h1>
                      <div className="flex items-center gap-2 mt-1">
                        <Hash className="w-3.5 h-3.5 text-gray-400" />
                        <span className="font-mono text-xs text-gray-400">{booking.id.slice(0, 18)}…</span>
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>

                {/* Progress stepper */}
                <div className="mb-6 pb-6 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                    Booking Progress
                  </p>
                  <ProgressStepper status={booking.status} />
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                    <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                      <FileText className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        {t('bookingDetails.description')}
                      </p>
                      <p className="text-sm text-gray-800 leading-relaxed">{booking.problemDescription}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                    <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                      <MapPin className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        {t('bookingDetails.location')}
                      </p>
                      <p className="text-sm text-gray-800 font-medium">{booking.location}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                    <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                      <Calendar className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        {t('bookingDetails.scheduled')}
                      </p>
                      <p className="text-sm text-gray-800 font-medium">{formatDateTime(booking.preferredSchedule)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                    <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                      <Clock className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        {t('bookingDetails.created')}
                      </p>
                      <p className="text-sm text-gray-800 font-medium">{formatDateTime(booking.createdAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Images */}
                {booking.images && booking.images.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      {t('bookingDetails.images')}
                    </p>
                    <div className="flex gap-3 flex-wrap">
                      {booking.images.map((img, i) => (
                        <img
                          key={i}
                          src={img}
                          alt={`Booking image ${i + 1}`}
                          className="w-28 h-28 rounded-xl object-cover border border-gray-200 cursor-pointer hover:scale-105 transition-transform shadow-sm"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Quotes section */}
              {booking.status !== 'CANCELLED' && (
                <div className="card overflow-hidden p-0">
                  <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                    <div>
                      <h2 className="text-base font-bold text-gray-900">{t('bookingDetails.quotes')}</h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {quotes.length > 0
                          ? `${quotes.length} quote${quotes.length > 1 ? 's' : ''} received`
                          : 'Waiting for technician quotes'}
                      </p>
                    </div>
                    {loadingQuotes && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
                    {pendingQuotes.length > 0 && (
                      <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2.5 py-1 rounded-full">
                        {pendingQuotes.length} Pending
                      </span>
                    )}
                  </div>

                  {loadingQuotes ? (
                    <div className="p-6 space-y-4">
                      {[1, 2].map(i => <div key={i} className="skeleton h-32 rounded-xl" />)}
                    </div>
                  ) : quotes.length === 0 ? (
                    <div className="py-16 text-center">
                      <div className="inline-flex items-center justify-center w-14 h-14 bg-gray-100 rounded-full mb-4">
                        <Banknote className="w-7 h-7 text-gray-400" />
                      </div>
                      <p className="text-sm font-semibold text-gray-600 mb-1">{t('bookingDetails.noQuotes')}</p>
                      <p className="text-xs text-gray-400 max-w-xs mx-auto">
                        Technicians will submit price quotes once they review your booking.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {quotes.map(quote => (
                        <div key={quote.id} className={`p-6 ${
                          quote.status === 'DECLINED' ? 'opacity-50 bg-gray-50' : ''
                        }`}>
                          {/* Quote header */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              {quote.technician ? (
                                <img
                                  src={quote.technician.avatarUrl || '/avatar-placeholder.png'}
                                  alt=""
                                  className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                                  <User className="w-5 h-5 text-primary-600" />
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-gray-900 text-sm">
                                  {quote.technician
                                    ? `${quote.technician.firstName} ${quote.technician.lastName}`
                                    : 'Technician'}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {quote.technician?.avgRating && (
                                    <div className="flex items-center gap-1">
                                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                      <span className="text-xs font-semibold text-gray-600">
                                        {quote.technician.avgRating.toFixed(1)}
                                      </span>
                                    </div>
                                  )}
                                  {quote.technician?.totalJobs !== undefined && (
                                    <span className="text-xs text-gray-400">
                                      • {quote.technician.totalJobs} jobs
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-gray-900">
                                ETB {(quote.amountMinorUnits / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </p>
                              {quote.status !== 'PENDING' && <StatusBadge status={quote.status} />}
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-sm text-gray-700 leading-relaxed mb-4 pl-13">
                            {quote.description}
                          </p>

                          {/* Meta row */}
                          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-4">
                            {quote.validUntil && (
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                Valid until {formatDateTime(quote.validUntil)}
                              </div>
                            )}
                            {quote.terms && (
                              <div className="flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5" />
                                {quote.terms}
                              </div>
                            )}
                          </div>

                          {/* Accept / Decline */}
                          {quote.status === 'PENDING' && (
                            <div className="flex gap-3">
                              <button
                                onClick={() => acceptQuoteMutation.mutate(quote.id)}
                                disabled={acceptQuoteMutation.isPending}
                                className="btn-primary flex-1 py-2.5"
                              >
                                {acceptQuoteMutation.isPending
                                  ? <Loader2 className="w-4 h-4 animate-spin" />
                                  : <CheckCircle className="w-4 h-4" />
                                }
                                {t('bookingDetails.acceptQuote')}
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(t('bookingDetails.confirmDecline'))) {
                                    declineQuoteMutation.mutate(quote.id)
                                  }
                                }}
                                disabled={declineQuoteMutation.isPending}
                                className="btn-ghost border border-red-200 text-red-600 hover:bg-red-50 px-5"
                              >
                                {declineQuoteMutation.isPending
                                  ? <Loader2 className="w-4 h-4 animate-spin" />
                                  : <XCircle className="w-4 h-4" />
                                }
                                Decline
                              </button>
                            </div>
                          )}

                          {quote.status === 'ACCEPTED' && (
                            <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
                              <CheckCircle className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-semibold text-green-700">
                                {t('bookingDetails.quoteAcceptedBanner')}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* RIGHT — Sidebar (1/3 width) */}
            <div className="space-y-5">

              {/* Accepted quote summary */}
              {acceptedQuote && (
                <div className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="font-bold text-green-900 text-sm">Quote Accepted</h3>
                  </div>
                  <p className="text-3xl font-bold text-green-900 mb-1">
                    ETB {(acceptedQuote.amountMinorUnits / 100).toLocaleString()}
                  </p>
                  <p className="text-xs text-green-700">Agreed price for this booking</p>
                  <div className="mt-3 pt-3 border-t border-green-200 text-xs text-green-700 space-y-1">
                    <p>{acceptedQuote.description}</p>
                  </div>
                </div>
              )}

              {/* Quick info */}
              <div className="card">
                <h3 className="text-sm font-bold text-gray-900 mb-4">Booking Summary</h3>
                <div className="space-y-3">
                  {[
                    { icon: ShieldCheck,  label: 'Service',   value: booking.serviceCategoryId },
                    { icon: MapPin,       label: 'Location',  value: booking.location },
                    { icon: Calendar,     label: 'Scheduled', value: formatDateTime(booking.preferredSchedule) },
                    { icon: Clock,        label: 'Created',   value: formatDateTime(booking.createdAt) },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-3">
                      <Icon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-gray-400">{label}</p>
                        <p className="text-sm font-medium text-gray-800 truncate">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment card */}
              {['COMPLETED', 'PAID'].includes(booking.status) && (
                <div className="card overflow-hidden p-0">
                  <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-4">
                    <div className="flex items-center gap-2 text-white">
                      <Receipt className="w-5 h-5" />
                      <h3 className="font-bold text-sm">{t('bookingDetails.payment')}</h3>
                    </div>
                  </div>

                  <div className="p-5">
                    {loadingPayment ? (
                      <div className="skeleton h-20 rounded-lg" />
                    ) : payment ? (
                      <div className="space-y-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-gray-500">Amount Paid</span>
                          <span className="text-2xl font-bold text-gray-900">
                            ETB {payment.amountMinorUnits
                              ? (payment.amountMinorUnits / 100).toLocaleString()
                              : (payment.amount ?? 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                          <span className="text-xs text-gray-500">Status</span>
                          <StatusBadge status={payment.status} />
                        </div>
                        {payment.method && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">Method</span>
                            <span className="text-sm font-medium text-gray-800">{payment.method}</span>
                          </div>
                        )}
                        {payment.transactionId && (
                          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                            <span className="text-xs text-gray-400">Tx ID</span>
                            <span className="font-mono text-xs text-gray-500 truncate max-w-[140px]">
                              {payment.transactionId}
                            </span>
                          </div>
                        )}
                        {payment.paidAt && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">Paid At</span>
                            <span className="text-xs text-gray-600">{formatDateTime(payment.paidAt)}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <CreditCard className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                        <p className="text-xs text-gray-400">{t('bookingDetails.noPayment')}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Leave review CTA */}
              {booking.status === 'COMPLETED' && payment && (
                <div className="card border-yellow-200 bg-gradient-to-br from-yellow-50 to-orange-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                    <h3 className="font-bold text-gray-900 text-sm">{t('bookingDetails.leaveReview')}</h3>
                  </div>
                  <p className="text-xs text-gray-600 mb-3">
                    How was your experience? Help other customers find great technicians.
                  </p>
                  <button
                    onClick={() => setShowReview(true)}
                    className="btn-primary w-full text-sm py-2.5">
                    <Star className="w-4 h-4" />
                    Write a Review
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </button>
                </div>
              )}

              {/* Quotes count badge */}
              {quotes.length > 0 && booking.status !== 'CANCELLED' && (
                <div className="card border-blue-200 bg-blue-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Banknote className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-bold text-blue-900">{quotes.length} Quote{quotes.length > 1 ? 's' : ''}</p>
                        <p className="text-xs text-blue-600">
                          {pendingQuotes.length} pending · {quotes.filter(q => q.status === 'ACCEPTED').length} accepted
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-blue-400" />
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>
      </main>

      {/* Edit booking modal */}
      {editOpen && booking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={e => e.target === e.currentTarget && setEditOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-600" /> Edit Booking
              </h2>
              <button onClick={() => setEditOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Problem Description</label>
                <textarea rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  value={editForm.problemDescription}
                  onChange={e => setEditForm(f => ({ ...f, problemDescription: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Location</label>
                <input className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  value={editForm.location}
                  onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Preferred Schedule</label>
                <input type="datetime-local" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  min={new Date().toISOString().slice(0, 16)}
                  value={editForm.preferredSchedule}
                  onChange={e => setEditForm(f => ({ ...f, preferredSchedule: e.target.value }))} />
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setEditOpen(false)}
                className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 text-sm">
                Cancel
              </button>
              <button
                onClick={() => editMutation.mutate({
                  problemDescription: editForm.problemDescription || undefined,
                  location: editForm.location || undefined,
                  preferredSchedule: editForm.preferredSchedule ? new Date(editForm.preferredSchedule).toISOString() : undefined,
                })}
                disabled={editMutation.isPending}
                className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm">
                {editMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review modal */}
      {showReview && booking && (() => {
        const acceptedQuote = quotes.find(q => q.status === 'ACCEPTED')
        const techName = acceptedQuote?.technician
          ? `${acceptedQuote.technician.firstName} ${acceptedQuote.technician.lastName}`
          : 'Technician'
        return (
          <ReviewModal
            jobId={jobData?.id ?? ''}
            technicianName={techName}
            technicianAvatar={acceptedQuote?.technician?.avatarUrl}
            serviceName={booking.serviceCategoryId}
            onClose={() => setShowReview(false)}
            onSuccess={() => {
              setShowReview(false)
              qc.invalidateQueries({ queryKey: ['booking', id] })
            }}
          />
        )
      })()}
    </div>
  )
}
