import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { quoteService } from '../lib/api'
import { X, Loader2, FileText, AlertCircle, CheckCircle2, Info } from 'lucide-react'
import toast from 'react-hot-toast'

interface SubmitQuoteModalProps {
  booking: {
    id: string
    serviceCategoryId: string
    problemDescription: string
    location: string
  }
  existingQuote?: {
    id: string
    amountMinorUnits: number
    description: string
    validUntil: string
    terms: string
  } | null
  onClose: () => void
  onSuccess?: () => void
}

export default function SubmitQuoteModal({ booking, existingQuote, onClose, onSuccess }: SubmitQuoteModalProps) {
  const qc = useQueryClient()
  const isUpdate = !!existingQuote
  
  const [form, setForm] = useState({
    estimatedCost: existingQuote ? (existingQuote.amountMinorUnits / 100).toString() : '',
    description: existingQuote?.description ?? '',
    estimatedDuration: '',
    validUntil: existingQuote 
      ? new Date(existingQuote.validUntil).toISOString().slice(0, 16)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    terms: existingQuote?.terms ?? 'Payment upon completion. Work guaranteed for 30 days.',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    
    const cost = parseFloat(form.estimatedCost)
    if (!form.estimatedCost || isNaN(cost) || cost <= 0) {
      newErrors.estimatedCost = 'Please enter a valid cost greater than 0'
    } else if (cost < 50) {
      newErrors.estimatedCost = 'Minimum quote amount is ETB 50'
    } else if (cost > 100000) {
      newErrors.estimatedCost = 'Maximum quote amount is ETB 100,000'
    }

    if (!form.description.trim()) {
      newErrors.description = 'Please describe the work you will perform'
    } else if (form.description.length < 20) {
      newErrors.description = 'Please provide more details (minimum 20 characters)'
    }

    if (!form.validUntil) {
      newErrors.validUntil = 'Please specify quote validity period'
    } else {
      const selectedDate = new Date(form.validUntil)
      const now = new Date()
      // Allow a 1-minute grace period for updates
      const minDate = new Date(now.getTime() - 60000)
      if (selectedDate <= minDate) {
        newErrors.validUntil = 'Quote validity must be in the future'
      }
    }

    if (!form.terms.trim()) {
      newErrors.terms = 'Please specify your terms and conditions'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!validateForm()) {
        throw new Error('Please fix validation errors')
      }

      const cost = parseFloat(form.estimatedCost)
      const payload = {
        bookingId: booking.id,
        amountMinorUnits: Math.round(cost * 100), // Convert ETB to cents
        currency: 'ETB',
        description: form.description,
        validUntil: new Date(form.validUntil).toISOString(),
        terms: form.terms,
      }
      
      return isUpdate
        ? quoteService.update(existingQuote!.id, payload)
        : quoteService.submit(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['open-bookings'] })
      qc.invalidateQueries({ queryKey: ['booking-quotes'] })
      toast.success(isUpdate ? 'Quote updated successfully!' : 'Quote submitted successfully!')
      onSuccess?.()
      onClose()
    },
    onError: (error: { response?: { data?: { message?: string } }; message?: string }) => {
      const msg = error.response?.data?.message || error.message || `Failed to ${isUpdate ? 'update' : 'submit'} quote`
      toast.error(msg)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    submitMutation.mutate()
  }

  const costInBirr = parseFloat(form.estimatedCost) || 0

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-5 text-white">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h2 className="text-xl font-bold">{isUpdate ? 'Update Your Quote' : 'Submit Your Quote'}</h2>
              <p className="text-primary-100 text-sm mt-1">
                {isUpdate ? 'Revise your pricing and work description' : 'Provide detailed pricing and work description'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            
            {/* Job Details Card */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-5 border border-blue-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-blue-900">{booking.serviceCategoryId}</h3>
                    <span className="text-xs bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full font-medium">
                      {booking.location}
                    </span>
                  </div>
                  <p className="text-sm text-blue-800 leading-relaxed">{booking.problemDescription}</p>
                </div>
              </div>
            </div>

            {/* Info Banner */}
            {isUpdate ? (
              <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold mb-1">You Already Submitted a Quote</p>
                  <p className="text-xs text-blue-700">
                    Current quote: <span className="font-bold">ETB {(existingQuote!.amountMinorUnits / 100).toLocaleString()}</span>.
                    Update the fields below to revise your offer.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4">
                <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <p className="font-semibold mb-1">Quote Submission Guidelines</p>
                  <ul className="text-xs space-y-1 list-disc list-inside text-amber-700">
                    <li>Be transparent about all costs and work involved</li>
                    <li>Provide realistic time estimates</li>
                    <li>Customer can accept or decline your quote</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Estimated Cost */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Estimated Cost *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-500 font-medium">ETB</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={form.estimatedCost}
                  onChange={e => {
                    setForm(f => ({ ...f, estimatedCost: e.target.value }))
                    setErrors(e => ({ ...e, estimatedCost: '' }))
                  }}
                  placeholder="0.00"
                  className={`input pl-16 text-lg font-semibold ${errors.estimatedCost ? 'border-red-300 focus:ring-red-200' : ''}`}
                />
              </div>
              {errors.estimatedCost ? (
                <div className="flex items-center gap-1.5 mt-2 text-red-600 text-xs">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.estimatedCost}
                </div>
              ) : costInBirr > 0 ? (
                <div className="flex items-center gap-1.5 mt-2 text-green-600 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Total quote: <span className="font-bold">ETB {costInBirr.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              ) : (
                <p className="text-xs text-gray-500 mt-2">Enter the total cost for this job in Ethiopian Birr</p>
              )}
            </div>

            {/* Work Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Work Description *
              </label>
              <textarea
                rows={5}
                required
                value={form.description}
                onChange={e => {
                  setForm(f => ({ ...f, description: e.target.value }))
                  setErrors(e => ({ ...e, description: '' }))
                }}
                placeholder="Describe in detail:&#10;• What work you will perform&#10;• Materials and tools needed&#10;• Step-by-step process&#10;• Any preparations required"
                className={`input resize-none ${errors.description ? 'border-red-300 focus:ring-red-200' : ''}`}
                maxLength={500}
              />
              <div className="flex items-center justify-between mt-2">
                {errors.description ? (
                  <div className="flex items-center gap-1.5 text-red-600 text-xs">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.description}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">Be specific to build customer trust</p>
                )}
                <span className={`text-xs font-medium ${form.description.length > 450 ? 'text-orange-600' : 'text-gray-400'}`}>
                  {form.description.length}/500
                </span>
              </div>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Estimated Duration */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Estimated Duration
                  <span className="text-gray-400 font-normal text-xs ml-1">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={form.estimatedDuration}
                  onChange={e => setForm(f => ({ ...f, estimatedDuration: e.target.value }))}
                  placeholder="e.g., 2-3 hours"
                  className="input"
                />
                <p className="text-xs text-gray-500 mt-2">How long will this job take?</p>
              </div>

              {/* Valid Until */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Quote Valid Until *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.validUntil}
                  onChange={e => {
                    setForm(f => ({ ...f, validUntil: e.target.value }))
                    setErrors(e => ({ ...e, validUntil: '' }))
                  }}
                  min={new Date().toISOString().slice(0, 16)}
                  className={`input ${errors.validUntil ? 'border-red-300 focus:ring-red-200' : ''}`}
                />
                {errors.validUntil ? (
                  <div className="flex items-center gap-1.5 mt-2 text-red-600 text-xs">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.validUntil}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 mt-2">When this quote expires</p>
                )}
              </div>
            </div>

            {/* Terms & Conditions */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Terms & Conditions *
              </label>
              <textarea
                rows={3}
                required
                value={form.terms}
                onChange={e => {
                  setForm(f => ({ ...f, terms: e.target.value }))
                  setErrors(e => ({ ...e, terms: '' }))
                }}
                placeholder="e.g., Payment upon completion. 30-day warranty on all work. Materials cost included."
                className={`input resize-none ${errors.terms ? 'border-red-300 focus:ring-red-200' : ''}`}
                maxLength={500}
              />
              {errors.terms ? (
                <div className="flex items-center gap-1.5 mt-2 text-red-600 text-xs">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.terms}
                </div>
              ) : (
                <p className="text-xs text-gray-500 mt-2">Payment terms, warranty, guarantees, etc.</p>
              )}
            </div>

          </form>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitMutation.isPending}
              className="flex-1 btn-ghost"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitMutation.isPending}
              onClick={handleSubmit}
              className="flex-1 btn-primary text-base py-3"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {isUpdate ? 'Updating Quote...' : 'Submitting Quote...'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  {isUpdate ? 'Update Quote' : 'Submit Quote'}
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
