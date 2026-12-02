import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, AlertCircle, Mail, Lock, User, CheckCircle } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import BrandLogo from '../../components/BrandLogo'
import { useT } from '../../hooks/useTranslation'
import AuthLangSwitch from '../../components/AuthLangSwitch'

type FieldErrors = {
  firstName?: string; lastName?: string;
  email?: string; password?: string; global?: string;
}

function InlineError({ msg }: { msg?: string }) {
  if (!msg) return null
  return (
    <p className="flex items-center gap-1.5 text-red-600 text-xs mt-1.5 font-medium">
      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />{msg}
    </p>
  )
}

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null
  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains a number',     ok: /\d/.test(password) },
    { label: 'Contains a letter',     ok: /[a-zA-Z]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const color = score === 3 ? 'bg-green-500' : score === 2 ? 'bg-yellow-400' : 'bg-red-400'
  const label = score === 3 ? 'Strong' : score === 2 ? 'Medium' : 'Weak'
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[0,1,2].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i < score ? color : 'bg-gray-200'}`} />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${score===3?'text-green-600':score===2?'text-yellow-600':'text-red-500'}`}>{label} password</p>
      </div>
      <div className="mt-1 space-y-0.5">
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

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const { t } = useT()
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '',
    role: 'CUSTOMER' as 'CUSTOMER' | 'TECHNICIAN',
  })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm(f => ({ ...f, [field]: e.target.value }))
      setErrors(err => ({ ...err, [field]: undefined, global: undefined }))
    }
  }

  function validate(): boolean {
    const e: FieldErrors = {}
    if (!form.firstName.trim())   e.firstName = 'First name is required'
    else if (form.firstName.trim().length < 2) e.firstName = 'First name must be at least 2 characters'
    if (!form.lastName.trim())    e.lastName  = 'Last name is required'
    else if (form.lastName.trim().length < 2)  e.lastName  = 'Last name must be at least 2 characters'
    if (!form.email.trim())       e.email     = 'Email address is required'
    else if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(form.email)) e.email = 'Enter a valid email address (e.g. name@example.com)'
    if (!form.password)           e.password  = 'Password is required'
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        email: form.email.trim(), firstName: form.firstName.trim(),
        lastName: form.lastName.trim(), password: form.password,
        role: form.role, preferredLanguage: 'en',
      }
      const res = await register(payload)
      const otpParam = res.otp ? `&otp=${res.otp}` : ''
      navigate(`/auth/verify-otp?accountId=${res.accountId}&email=${encodeURIComponent(payload.email)}${otpParam}`, { replace: true })
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
      const msg  = Array.isArray(data?.message) ? data.message[0] : data?.message
      if (msg === 'EMAIL_TAKEN') {
        setErrors({ email: 'This email is already registered. Try logging in instead.' })
      } else if (msg === 'PHONE_TAKEN') {
        setErrors({ email: 'This phone number is already registered.' })
      } else if (typeof msg === 'string' && msg.toLowerCase().includes('email')) {
        setErrors({ email: msg })
      } else if (typeof msg === 'string' && msg.toLowerCase().includes('password')) {
        setErrors({ password: msg })
      } else if (msg) {
        setErrors({ global: msg })
      } else {
        setErrors({ global: 'Registration failed. Check your connection and try again.' })
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 bg-white">
        <div className="max-w-md mx-auto w-full">
          <div className="flex items-center justify-between mb-6">
            <BrandLogo variant="full" />
            <AuthLangSwitch />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{t('auth.joinUs')}</h1>
          <p className="text-gray-500 text-sm mb-6">{t('auth.getStarted')}</p>

          {/* Global error */}
          {errors.global && (
            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errors.global}</span>
            </div>
          )}

          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            {(['CUSTOMER', 'TECHNICIAN'] as const).map(role => (
              <button key={role} type="button"
                onClick={() => setForm(f => ({ ...f, role }))}
                className={`py-3 px-4 rounded-xl border-2 text-sm font-semibold transition-all ${
                  form.role === role
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}>
                {role === 'CUSTOMER' ? `👤 ${t('auth.customer')}` : `🔧 ${t('auth.technician')}`}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Name row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  {t('auth.firstName')} *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    className={`input pl-9 ${errors.firstName ? 'border-red-400 focus:ring-red-400' : ''}`}
                    placeholder="Abebe"
                    value={form.firstName}
                    onChange={set('firstName')}
                  />
                </div>
                <InlineError msg={errors.firstName} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  {t('auth.lastName')} *
                </label>
                <input
                  className={`input ${errors.lastName ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="Kebede"
                  value={form.lastName}
                  onChange={set('lastName')}
                />
                <InlineError msg={errors.lastName} />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {t('auth.email')} *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  className={`input pl-9 ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={set('email')}
                />
              </div>
              <InlineError msg={errors.email} />
              {errors.email === 'This email is already registered. Try logging in instead.' && (
                <Link to="/auth/login" className="text-xs text-primary-600 font-semibold hover:underline mt-1 inline-block">
                  Go to login →
                </Link>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {t('auth.password')} *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`input pl-9 pr-10 ${errors.password ? 'border-red-400 focus:ring-red-400' : ''}`}
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={set('password')}
                />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <InlineError msg={errors.password} />
              <PasswordStrength password={form.password} />
            </div>

            <button type="submit" disabled={loading}
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold w-full flex items-center justify-center gap-2 py-3 rounded-xl text-base transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('auth.creatingAccount') : `${t('auth.createAccount')}`}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            {t('auth.alreadyAccount')}{' '}
            <Link to="/auth/login" className="text-primary-600 font-semibold hover:underline">{t('auth.signIn')}</Link>
          </p>
        </div>
      </div>

      {/* Right — hero */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary-900/65" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-12">
          <h2 className="text-3xl font-bold mb-3">{t('common.fixItRight')}</h2>
          <p className="text-white/75 text-base max-w-sm">
            {form.role === 'TECHNICIAN'
              ? t('common.techHeroSub')
              : t('common.heroSubtitle')}
          </p>
          {form.role === 'TECHNICIAN' && (
            <div className="mt-6 bg-white/10 rounded-2xl p-4 text-left max-w-xs w-full">
              <p className="text-sm font-bold mb-2">{t('common.techBenefits')}</p>
              <ul className="space-y-1 text-xs text-white/80">
                <li>✓ {t('common.techBenefit1')}</li>
                <li>✓ {t('common.techBenefit2')}</li>
                <li>✓ {t('common.techBenefit3')}</li>
                <li>✓ {t('common.techBenefit4')}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
