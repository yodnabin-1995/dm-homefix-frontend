import axios from 'axios'

const ACCOUNT_API = import.meta.env.VITE_ACCOUNT_API || 'http://localhost:3001/api/v1'
const TV_API      = import.meta.env.VITE_TV_API      || 'http://localhost:3002/api/v1'
const CATALOG_API = import.meta.env.VITE_CATALOG_API || 'http://localhost:3003/api/v1'
const BOOKING_API = import.meta.env.VITE_BOOKING_API || 'http://localhost:3004/api/v1'
const QUOTE_API   = import.meta.env.VITE_QUOTE_API   || 'http://localhost:3005/api/v1'
const JOB_API     = import.meta.env.VITE_JOB_API     || 'http://localhost:3006/api/v1'
const PAYMENT_API = import.meta.env.VITE_PAYMENT_API || 'http://localhost:3007/api/v1'
const REVIEW_API  = import.meta.env.VITE_REVIEW_API  || 'http://localhost:3008/api/v1'
const NOTIF_API   = import.meta.env.VITE_NOTIF_API   || 'http://localhost:3009/api/v1'

function createClient(baseURL: string) {
  const client = axios.create({ baseURL, timeout: 10000 })
  client.interceptors.request.use(config => {
    const token = localStorage.getItem('accessToken')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  client.interceptors.response.use(r => r, err => {
    if (err.response?.status === 401) {
      localStorage.clear()
      window.location.href = '/auth/login'
    }
    return Promise.reject(err)
  })
  return client
}

export const accountApi = createClient(ACCOUNT_API)
export const tvApi      = createClient(TV_API)
export const catalogApi = createClient(CATALOG_API)
export const bookingApi = createClient(BOOKING_API)
export const quoteApi   = createClient(QUOTE_API)
export const jobApi     = createClient(JOB_API)
export const paymentApi = createClient(PAYMENT_API)
export const reviewApi  = createClient(REVIEW_API)
export const notifApi   = createClient(NOTIF_API)

// ═══════════════════════════════════════════════════════════════
// API Helper Methods
// ═══════════════════════════════════════════════════════════════

// ────────────────── Matching API ──────────────────
export const matchingService = {
  /**
   * Find ranked technicians for a booking.
   * Returns scored matches based on: service category, availability, rating, trust score, experience.
   */
  findTechnicians: (params: {
    serviceCategory: string;
    location: string;
    bookingId?: string;
    page?: number;
    limit?: number;
  }) => bookingApi.get('/matching/technicians', { params }).then(r => r.data),
}

// ────────────────── Booking API ──────────────────
export const bookingService = {
  /** Get a single booking by ID */
  get: (id: string) => bookingApi.get(`/bookings/${id}`).then(r => r.data),

  /** Browse open (PENDING) bookings available for technicians */
  getOpen: () => bookingApi.get('/bookings/open').then(r => r.data),

  /** List customer bookings with optional filters (returns { data, total, page }) */
  list: (params?: { status?: string; service?: string; page?: number; limit?: number }) =>
    bookingApi.get('/bookings', { params }).then(r => r.data),

  /** Get booking stats (counts per status) */
  stats: () => bookingApi.get('/bookings/stats').then(r => r.data),

  /** Create a new booking */
  create: (data: Record<string, unknown>) => bookingApi.post('/bookings', data).then(r => r.data),

  /** Upload a problem photo; returns { url } */
  uploadImage: (file: File) => {
    const fd = new FormData()
    fd.append('image', file)
    return bookingApi.post('/bookings/upload-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data as { url: string })
  },

  /** Technician accepts a booking (first-come-first-serve) */
  accept: (id: string) => bookingApi.patch(`/bookings/${id}/accept`).then(r => r.data),

  /** Cancel a booking */
  cancel: (id: string) => bookingApi.patch(`/bookings/${id}/cancel`).then(r => r.data),

  /** Customer updates a PENDING booking (description, location, schedule) */
  update: (id: string, data: { problemDescription?: string; location?: string; preferredSchedule?: string }) =>
    bookingApi.patch(`/bookings/${id}`, data).then(r => r.data),
}

// ────────────────── Quote API ──────────────────
export const quoteService = {
  /** Technician submits a quote for a booking */
  submit: (data: { 
    bookingId: string; 
    amountMinorUnits: number; // Cost in minor units (cents)
    currency: string;
    description: string; 
    validUntil: string; // ISO date string
    terms: string;
  }) =>
    quoteApi.post('/quotes', data).then(r => r.data),
  
  /** Get all quotes for a specific booking (customer view) */
  getForBooking: (bookingId: string) => quoteApi.get(`/quotes/booking/${bookingId}`).then(r => r.data),
  
  /** Technician: get my quote for a booking */
  getMyQuote: (bookingId: string) => quoteApi.get(`/quotes/booking/${bookingId}/my-quote`).then(r => r.data),
  
  /** Technician: update existing pending quote */
  update: (quoteId: string, data: {
    bookingId: string;
    amountMinorUnits: number;
    currency: string;
    description: string;
    validUntil: string;
    terms: string;
  }) =>
    quoteApi.patch(`/quotes/${quoteId}`, data).then(r => r.data),
  
  /** Customer accepts a quote (triggers job creation + technician assignment) */
  accept: (id: string) => quoteApi.patch(`/quotes/${id}/accept`).then(r => r.data),
  
  /** Customer declines a quote */
  decline: (id: string) => quoteApi.patch(`/quotes/${id}/decline`).then(r => r.data),
}

// ────────────────── Job API ──────────────────
export const jobService = {
  /** Get all jobs for the authenticated technician */
  list: () => jobApi.get('/jobs/my').then(r => r.data),

  /** Get a single job by ID */
  get: (id: string) => jobApi.get(`/jobs/${id}`).then(r => r.data),

  /** Get job by booking ID (used by customers to find the jobId for review submission) */
  getByBooking: (bookingId: string) => jobApi.get(`/jobs/booking/${bookingId}`).then(r => r.data),

  /** Update job status (ASSIGNED → TECHNICIAN_EN_ROUTE → IN_PROGRESS → COMPLETED) */
  updateStatus: (id: string, status: string) => jobApi.patch(`/jobs/${id}/status`, { status }).then(r => r.data),
}

// ────────────────── Payment API ──────────────────
export const paymentService = {
  /** Get payment for a specific booking */
  getByBooking: (bookingId: string) => paymentApi.get(`/payments/booking/${bookingId}`).then(r => r.data),
  
  /** Get a single payment by ID */
  get: (id: string) => paymentApi.get(`/payments/${id}`).then(r => r.data),
  
  /** Initiate a payment */
  initiate: (data: Record<string, unknown>) => paymentApi.post('/payments', data).then(r => r.data),
}

// ────────────────── Review API ──────────────────
export const reviewService = {
  /** Submit a review (requires jobId, validates COMPLETED status) */
  submit: (data: { jobId: string; rating: number; comment?: string }) =>
    reviewApi.post('/reviews', data).then(r => r.data),
  
  /** Get all reviews for a technician */
  getForTechnician: (technicianId: string) => reviewApi.get(`/reviews/technician/${technicianId}`).then(r => r.data),
}

// ────────────────── Trust Score API ──────────────────
export const trustScoreService = {
  /** Get full score breakdown for a user (technician or customer) */
  getBreakdown: (accountId: string) =>
    accountApi.get(`/trust-score/${accountId}/breakdown`).then(r => r.data),
  /** Get score change history for a user */
  getHistory: (accountId: string) =>
    accountApi.get(`/trust-score/${accountId}/history`).then(r => r.data),
}
