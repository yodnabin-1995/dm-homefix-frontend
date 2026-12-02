import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, AlertCircle, Mail, Lock, CheckCircle } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import BrandLogo from '../../components/BrandLogo'
import { useT } from '../../hooks/useTranslation'
import AuthLangSwitch from '../../components/AuthLangSwitch'

type FieldError = { identifier?: string; password?: string }
function InlineError({ msg }: { msg?: string }) {
  if (!msg) return null
  return (
    <p className="flex items-center gap-1.5 text-red-600 text-xs mt-1.5 font-medium">
      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />{msg}
    </p>
  )
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { t } = useT()
  const [form, setForm] = useState({
    identifier: localStorage.getItem('dm_remember_email') || '',
    password: '',
  })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [remember, setRemember] = useState(!!localStorage.getItem('dm_remember_email'))
  const [fieldErrors, setFieldErrors] = useState<FieldError>({})
  const [globalError, setGlobalError] = useState('')
  const [success, setSuccess] = useState('')

  function validate(): boolean {
    const errors: FieldError = {}
    if (!form.identifier.trim()) errors.identifier = 'Email or phone number is required'
    else if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(form.identifier) && !/^\+?[0-9]{9,15}$/.test(form.identifier))
      errors.identifier = 'Enter a valid email address or phone number'
    if (!form.password) errors.password = 'Password is required'
    else if (form.password.length < 8) errors.password = 'Password must be at least 8 characters'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setGlobalError('')
    setSuccess('')
    if (!validate()) return
    setLoading(true)
    try {
      const user = await login(form.identifier, form.password)
      // Remember me — persist identifier in localStorage so it pre-fills next time
      if (remember) {
        localStorage.setItem('dm_remember_email', form.identifier)
      } else {
        localStorage.removeItem('dm_remember_email')
      }
      setSuccess(`Welcome back, ${user.firstName}! Redirecting…`)
      setTimeout(() => navigate('/dashboard'), 800)
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response?.status
      const msg    = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      if (status === 401 || msg === 'INVALID_CREDENTIALS') {
        setFieldErrors({ password: 'Incorrect email or password. Please try again.' })
      } else if (msg === 'ACCOUNT_SUSPENDED') {
        setGlobalError('Your account has been suspended. Contact support for help.')
      } else if (msg === 'ACCOUNT_DEACTIVATED') {
        setGlobalError('This account has been deactivated. Contact support.')
      } else if (status === 0 || !status) {
        setGlobalError('Cannot connect to server. Check your internet connection.')
      } else {
        setGlobalError('Login failed. Please try again.')
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 bg-white">
        <div className="max-w-md mx-auto w-full">
          <div className="flex items-center justify-between mb-8">
            <BrandLogo variant="full" />
            <AuthLangSwitch />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{t('auth.welcomeBack')}</h1>
          <p className="text-gray-500 text-sm mb-8">{t('auth.signIn')} to your DM HomeFix account</p>

          {/* Global error banner */}
          {globalError && (
            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{globalError}</span>
            </div>
          )}

          {/* Success banner */}
          {success && (
            <div className="mb-5 flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email / Phone */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {t('auth.emailOrPhone')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  className={`input pl-9 ${fieldErrors.identifier ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="you@example.com or +251..."
                  value={form.identifier}
                  onChange={e => { setForm(f => ({ ...f, identifier: e.target.value })); setFieldErrors(fe => ({ ...fe, identifier: undefined })); setGlobalError('') }}
                />
              </div>
              <InlineError msg={fieldErrors.identifier} />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-gray-700">{t('auth.password')}</label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`input pl-9 pr-10 ${fieldErrors.password ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => { setForm(f => ({ ...f, password: e.target.value })); setFieldErrors(fe => ({ ...fe, password: undefined })); setGlobalError('') }}
                />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <InlineError msg={fieldErrors.password} />
            </div>

            {/* Remember me + Forgot password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-600">{t('auth.rememberMe')}</span>
              </label>
              <Link to="/auth/forgot-password" className="text-xs text-primary-600 hover:underline font-medium">
                {t('auth.forgotPassword')}
              </Link>
            </div>

            <button type="submit" disabled={loading}
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold w-full flex items-center justify-center gap-2 py-3 rounded-xl text-base transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('auth.signingIn') : `${t('auth.signIn')} →`}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            {t('auth.noAccount')}{' '}
            <Link to="/auth/register" className="text-primary-600 font-semibold hover:underline">{t('nav.signup')}</Link>
          </p>
        </div>
      </div>

      {/* Right — hero */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <img src="/images/background.png" alt="DM HomeFix" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary-900/65" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-12">
          <h2 className="text-3xl font-bold mb-3">{t('common.fixItRight')}</h2>
          <p className="text-white/75 text-base max-w-sm">
            {t('common.heroSubtitle')}
          </p>
          <div className="mt-8 grid grid-cols-3 gap-6 w-full max-w-sm">
            {[['10K+', t('common.customers') || 'Customers'],['98%', t('common.satisfaction') || 'Satisfaction'],['500+', t('common.technicians') || 'Technicians']].map(([v,l]) => (
              <div key={l} className="text-center">
                <p className="text-2xl font-bold text-orange-400">{v}</p>
                <p className="text-xs text-white/70 mt-1">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
