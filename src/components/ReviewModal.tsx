import { useState } from 'react'
import { Star, X, Loader2, CheckCircle, MessageSquare } from 'lucide-react'
import { reviewService } from '../lib/api'
import toast from 'react-hot-toast'

interface Props {
  jobId: string
  technicianName: string
  technicianAvatar?: string
  serviceName: string
  onClose: () => void
  onSuccess: () => void
}

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent']

export default function ReviewModal({ jobId, technicianName, technicianAvatar, serviceName, onClose, onSuccess }: Props) {
  const [rating, setRating]   = useState(0)
  const [hover, setHover]     = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone]       = useState(false)

  async function submit() {
    if (rating === 0) { toast.error('Please select a star rating'); return }
    setLoading(true)
    try {
      await reviewService.submit({ jobId, rating, comment: comment.trim() || undefined })
      setDone(true)
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      if (msg === 'REVIEW_ALREADY_SUBMITTED') toast.error('You already reviewed this job.')
      else if (msg === 'JOB_NOT_COMPLETED') toast.error('This job is not completed yet.')
      else toast.error('Failed to submit review. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const initials = technicianName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary-600" />
            <h2 className="font-bold text-gray-900">Leave a Review</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          /* ── Success state ── */
          <div className="px-6 py-10 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Thank you!</h3>
            <p className="text-sm text-gray-500 mb-6">Your review has been submitted successfully.</p>
            <button onClick={onClose}
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-2.5 rounded-xl transition-colors">
              Done
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Technician info */}
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              {technicianAvatar
                ? <img src={technicianAvatar} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" alt="" />
                : <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {initials}
                  </div>
              }
              <div>
                <p className="font-bold text-gray-900 text-sm">{technicianName}</p>
                <p className="text-xs text-gray-500">{serviceName}</p>
              </div>
            </div>

            {/* Star rating */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">How would you rate the service?</label>
              <div className="flex items-center gap-2">
                {[1,2,3,4,5].map(star => (
                  <button key={star} type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    className="transition-transform hover:scale-110 active:scale-95">
                    <Star className={`w-9 h-9 transition-colors ${
                      star <= (hover || rating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-200 fill-gray-100'
                    }`} />
                  </button>
                ))}
                {(hover || rating) > 0 && (
                  <span className="text-sm font-semibold text-amber-600 ml-2">
                    {LABELS[hover || rating]}
                  </span>
                )}
              </div>
            </div>

            {/* Comment */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Share your experience <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                rows={4}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none transition"
                placeholder="What did the technician do well? Any areas for improvement?"
                value={comment}
                onChange={e => setComment(e.target.value)}
                maxLength={1000}
              />
              <p className="text-xs text-gray-400 mt-1 text-right">{comment.length}/1000</p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button onClick={onClose}
                className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors text-sm">
                Cancel
              </button>
              <button onClick={submit} disabled={loading || rating === 0}
                className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                {loading
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</>
                  : <><CheckCircle className="w-4 h-4" /> Submit Review</>
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
