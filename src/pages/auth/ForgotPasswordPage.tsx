import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Loader2, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react'
import { accountApi } from '../../lib/api'
import BrandLogo from '../../components/BrandLogo'
import AuthLangSwitch from '../../components/AuthLangSwitch'
import { useT } from '../../hooks/useTranslation'

export default function ForgotPasswordPage() {
  const { t } = useT()
  const [email, setEmail]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [sent, setSent]         = useState(false)
  const [accountId, setAccountId] = useState('')
  const [devOtp, setDevOtp]     = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!email.trim()) { setError(t('auth.email') + ' is required'); return }
    if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(email)) { setError('Enter a valid email address'); return }
    setLoading(true)
    try {
      const { data } = await accountApi.post('/auth/forgot-password', { identifier: email })
      setAccountId(data.accountId || '')
      if (data.otp) setDevOtp(data.otp)
      setSent(true)
    } catch {
      setError(t('common.error'))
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

          {!sent ? (
            <>
              <Link to="/auth/login" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 w-fit">
                <ArrowLeft className="w-4 h-4" /> {t('common.back')}
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">{t('auth.forgotPasswordTitle')}</h1>
              <p className="text-gray-500 text-sm mb-8">
                Enter your email and we'll send you a 6-digit code to reset your password.
              </p>

              {error && (
                <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">{t('auth.email')}</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      className={`input pl-9 ${error ? 'border-red-400' : ''}`}
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => { setEmail(e.target.value); setError('') }}
                    />
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? t('auth.sending') : t('auth.sendResetCode')}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-5">
                <CheckCircle className="w-7 h-7 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('auth.checkEmail')}</h1>
              <p className="text-gray-500 text-sm mb-6">
                We sent a 6-digit reset code to <strong>{email}</strong>. It expires in 10 minutes.
              </p>

              {devOtp && (
                <div className="mb-5 bg-orange-50 border border-orange-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-orange-700 mb-2 uppercase tracking-wide">
                    Email delivery failed — use this code
                  </p>
                  <div className="text-3xl font-black tracking-[0.4em] text-orange-800 font-mono text-center py-2 bg-white rounded-lg border border-orange-200">
                    {devOtp}
                  </div>
                </div>
              )}

              <Link
                to={`/auth/reset-password?accountId=${accountId}&email=${encodeURIComponent(email)}${devOtp ? `&otp=${devOtp}` : ''}`}
                className="w-full block text-center bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-colors">
                {t('auth.resetPassword')} →
              </Link>

              <button onClick={() => { setSent(false); setDevOtp('') }}
                className="w-full mt-3 text-sm text-gray-500 hover:text-gray-700 py-2">
                Use a different email
              </button>
            </>
          )}
        </div>
      </div>

      <div className="hidden lg:block lg:w-1/2 relative">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary-900/70" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-12">
          <h2 className="text-3xl font-bold mb-3">Secure Account Recovery</h2>
          <p className="text-white/75 text-base max-w-sm">
            We'll send a one-time code to your email. Use it to set a new password.
          </p>
        </div>
      </div>
    </div>
  )
}
