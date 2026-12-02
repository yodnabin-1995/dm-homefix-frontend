import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle, Lock } from 'lucide-react'
import { accountApi } from '../../lib/api'
import BrandLogo from '../../components/BrandLogo'
import toast from 'react-hot-toast'
import { useT } from '../../hooks/useTranslation'
import AuthLangSwitch from '../../components/AuthLangSwitch'

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null
  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains a number',     ok: /\d/.test(password) },
    { label: 'Contains a letter',     ok: /[a-zA-Z]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const color = score === 3 ? 'bg-green-500' : score === 2 ? 'bg-yellow-400' : 'bg-red-400'
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[0,1,2].map(i => <div key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? color : 'bg-gray-200'}`} />)}
      </div>
      <div className="space-y-0.5 mt-1">
        {checks.map(c => (
          <p key={c.label} className={`text-xs flex items-center gap-1 ${c.ok ? 'text-green-600' : 'text-gray-400'}`}>
            {c.ok ? <CheckCircle className="w-3 h-3" /> : <div className="w-3 h-3 rounded-full border border-gray-300" />}
            {c.label}
          </p>
        ))}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useT()
  const accountId = searchParams.get('accountId') || ''
  const email     = searchParams.get('email')     || ''
  const prefillOtp = searchParams.get('otp')      || ''

  const [otp, setOtp]               = useState(prefillOtp)
  const [password, setPassword]     = useState('')
  const [confirm, setConfirm]       = useState('')
  const [showPass, setShowPass]     = useState(false)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ otp?: string; password?: string; confirm?: string }>({})

  if (!accountId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Invalid reset link.</p>
          <Link to="/auth/forgot-password" className="text-primary-600 hover:underline">Request a new code</Link>
        </div>
      </div>
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const fe: typeof fieldErrors = {}
    if (!otp || otp.length !== 6) fe.otp = 'Enter the 6-digit code from your email'
    if (!password) fe.password = 'Password is required'
    else if (password.length < 8) fe.password = 'Password must be at least 8 characters'
    if (password !== confirm) fe.confirm = 'Passwords do not match'
    if (Object.keys(fe).length) { setFieldErrors(fe); return }

    setLoading(true)
    try {
      await accountApi.post('/auth/reset-password', { accountId, otp, newPassword: password })
      toast.success('Password reset successfully!')
      navigate('/auth/login', { replace: true })
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      if (msg === 'INVALID_OR_EXPIRED_OTP') {
        setFieldErrors({ otp: 'Invalid or expired code. Request a new one.' })
      } else {
        setError('Reset failed. Please try again.')
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex">
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 bg-white">
        <div className="max-w-md mx-auto w-full">
          <div className="flex items-center justify-between mb-8">
            <BrandLogo variant="full" />
            <AuthLangSwitch />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Reset Your Password</h1>
          <p className="text-gray-500 text-sm mb-6">
            Enter the code sent to <strong>{email}</strong> and your new password.
          </p>

          {error && (
            <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}

          {prefillOtp && (
            <div className="mb-5 bg-orange-50 border border-orange-200 rounded-xl p-3">
              <p className="text-xs text-orange-700">Reset code pre-filled from email delivery fallback.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* OTP */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reset Code</label>
              <input
                type="text" inputMode="numeric" maxLength={6}
                className={`input text-2xl text-center tracking-[0.5em] font-bold ${fieldErrors.otp ? 'border-red-400' : ''}`}
                placeholder="000000"
                value={otp}
                onChange={e => { setOtp(e.target.value.replace(/\D/g,'').slice(0,6)); setFieldErrors(f=>({...f,otp:undefined})) }}
              />
              {fieldErrors.otp && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{fieldErrors.otp}</p>}
            </div>

            {/* New password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`input pl-9 pr-10 ${fieldErrors.password ? 'border-red-400' : ''}`}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setFieldErrors(f=>({...f,password:undefined})) }}
                />
                <button type="button" onClick={() => setShowPass(s=>!s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{fieldErrors.password}</p>}
              <PasswordStrength password={password} />
            </div>

            {/* Confirm */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`input pl-9 ${fieldErrors.confirm ? 'border-red-400' : ''}`}
                  placeholder="Repeat your password"
                  value={confirm}
                  onChange={e => { setConfirm(e.target.value); setFieldErrors(f=>({...f,confirm:undefined})) }}
                />
              </div>
              {fieldErrors.confirm && <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{fieldErrors.confirm}</p>}
            </div>

            <button type="submit" disabled={loading || otp.length < 6}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Resetting…' : 'Reset Password →'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Code expired?{' '}
            <Link to="/auth/forgot-password" className="text-primary-600 font-semibold hover:underline">
              Request a new one
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:block lg:w-1/2 relative">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary-900/70" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-12">
          <h2 className="text-3xl font-bold mb-3">Create a Strong Password</h2>
          <p className="text-white/75 text-base max-w-sm">Use at least 8 characters with a mix of letters and numbers.</p>
        </div>
      </div>
    </div>
  )
}
