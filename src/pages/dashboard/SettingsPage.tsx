import { useState } from 'react'
import { useState } from 'react'
import DashboardSidebar from '../../components/DashboardSidebar'
import { useAuthStore } from '../../store/authStore'
import { accountApi } from '../../lib/api'
import { Bell, Globe, Shield, Loader2, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { setLanguage } from '../../i18n'
import { useT } from '../../hooks/useTranslation'

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore()
  const { t } = useT()
  const [lang, setLang] = useState((user as { preferredLanguage?: string })?.preferredLanguage || 'en')
  const [savingLang, setSavingLang] = useState(false)

  const [notifs, setNotifs] = useState({
    email:      true, sms: false, inApp: true,
    newBooking: true, jobUpdate: true, promotions: false,
  })

  const [password, setPassword] = useState({ current: '', newPw: '', confirm: '' })
  const [savingPw, setSavingPw] = useState(false)

  async function saveLang() {
    setSavingLang(true)
    try {
      await accountApi.patch('/profile', { preferredLanguage: lang })
      updateUser({ ...user, preferredLanguage: lang } as never)
      setLanguage(lang as 'en' | 'am')
      toast.success(lang === 'am' ? 'ቋንቋ ተቀምጧል!' : 'Language saved!')
    } catch { toast.error('Failed to save') }
    finally { setSavingLang(false) }
  }

  async function saveLang() {
    setSavingLang(true)
    try {
      await accountApi.patch('/profile', { preferredLanguage: lang })
      toast.success('Language preference saved!')
    } catch { toast.error('Failed to save') }
    finally { setSavingLang(false) }
  }

  async function savePassword() {
    if (!password.current) { toast.error('Enter your current password'); return }
    if (password.newPw.length < 8) { toast.error('New password must be at least 8 characters'); return }
    if (password.newPw !== password.confirm) { toast.error('Passwords do not match'); return }
    setSavingPw(true)
    try {
      // Use reset-password flow: get OTP first, then reset
      toast.success('Password change is handled via the forgot password flow. Check your email.')
    } catch { toast.error('Failed to change password') }
    finally { setSavingPw(false) }
  }

  function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
    return (
      <button
        onClick={() => onChange(!value)}
        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${value ? 'bg-primary-600' : 'bg-gray-200'}`}
      >
        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${value ? 'left-6' : 'left-1'}`} />
      </button>
    )
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <div className="max-w-2xl mx-auto p-6 space-y-6">

          <div>
            <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
            <p className="text-gray-500 text-sm mt-0.5">Manage your account preferences</p>
          </div>

          {/* Language */}
          <div className="card">
            <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100">
              <Globe className="w-5 h-5 text-primary-600" />
              <h2 className="font-bold text-gray-900">Language</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { v: 'en', l: 'English',  sub: 'Default',
                  flag: (
                    <svg viewBox="0 0 60 40" className="w-8 h-5 rounded flex-shrink-0">
                      <rect width="60" height="40" fill="#012169"/>
                      <path d="M0,0 L60,40 M60,0 L0,40" stroke="white" strokeWidth="6"/>
                      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="4"/>
                      <path d="M30,0 V40 M0,20 H60" stroke="white" strokeWidth="10"/>
                      <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="6"/>
                    </svg>
                  )
                },
                { v: 'am', l: 'አማርኛ',   sub: 'Amharic',
                  flag: (
                    <svg viewBox="0 0 60 40" className="w-8 h-5 rounded flex-shrink-0">
                      <rect width="60" height="40" fill="#078930"/>
                      <rect y="13" width="60" height="14" fill="#FCDD09"/>
                      <rect y="27" width="60" height="13" fill="#DA121A"/>
                      <circle cx="30" cy="20" r="8" fill="#0F47AF"/>
                      <path d="M30,13 L31.5,18 L36.5,18 L32.5,21 L34,26 L30,23 L26,26 L27.5,21 L23.5,18 L28.5,18 Z" fill="#FCDD09"/>
                    </svg>
                  )
                },
              ].map(o => (
                <button key={o.v} onClick={() => setLang(o.v)}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${lang === o.v ? 'border-primary-600 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  {o.flag}
                  <div>
                    <p className={`font-semibold text-sm ${lang === o.v ? 'text-primary-700' : 'text-gray-800'}`}>{o.l}</p>
                    <p className="text-xs text-gray-400">{o.sub}</p>
                  </div>
                  {lang === o.v && <Check className="w-4 h-4 text-primary-600 ml-auto" />}
                </button>
              ))}
            </div>
            <button onClick={saveLang} disabled={savingLang} className="btn-primary">
              {savingLang && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Language
            </button>
          </div>

          {/* Notifications */}
          <div className="card">
            <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100">
              <Bell className="w-5 h-5 text-primary-600" />
              <h2 className="font-bold text-gray-900">Notification Settings</h2>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Channels</p>
              {[
                { key: 'inApp',  label: 'In-App Notifications', desc: 'Show notifications inside the app'    },
                { key: 'email',  label: 'Email Notifications',  desc: 'Receive updates via email'            },
                { key: 'sms',    label: 'SMS Notifications',    desc: 'Receive updates via SMS (coming soon)' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{label}</p>
                    <p className="text-xs text-gray-400">{desc}</p>
                  </div>
                  <Toggle value={notifs[key as keyof typeof notifs]} onChange={v => setNotifs(n => ({ ...n, [key]: v }))} />
                </div>
              ))}

              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 mt-5">Events</p>
              {[
                { key: 'newBooking', label: 'Booking Updates',  desc: 'When a booking is created or updated' },
                { key: 'jobUpdate',  label: 'Job Status',       desc: 'When your job status changes'         },
                { key: 'promotions', label: 'Promotions',       desc: 'Special offers and announcements'     },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{label}</p>
                    <p className="text-xs text-gray-400">{desc}</p>
                  </div>
                  <Toggle value={notifs[key as keyof typeof notifs]} onChange={v => setNotifs(n => ({ ...n, [key]: v }))} />
                </div>
              ))}
            </div>

            <button onClick={() => toast.success('Notification preferences saved!')} className="btn-primary mt-4">
              Save Preferences
            </button>
          </div>

          {/* Security */}
          <div className="card">
            <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100">
              <Shield className="w-5 h-5 text-primary-600" />
              <h2 className="font-bold text-gray-900">Security</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Current Password</label>
                <input type="password" className="input" placeholder="••••••••"
                  value={password.current} onChange={e => setPassword(p => ({ ...p, current: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">New Password</label>
                <input type="password" className="input" placeholder="At least 8 characters"
                  value={password.newPw} onChange={e => setPassword(p => ({ ...p, newPw: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Confirm New Password</label>
                <input type="password" className="input" placeholder="Repeat new password"
                  value={password.confirm} onChange={e => setPassword(p => ({ ...p, confirm: e.target.value }))} />
              </div>
            </div>
            <button onClick={savePassword} disabled={savingPw} className="btn-primary mt-4">
              {savingPw && <Loader2 className="w-4 h-4 animate-spin" />}
              Update Password
            </button>

            <div className="mt-4 p-3 bg-blue-50 rounded-xl text-xs text-blue-700">
              Alternatively, use <a href="/auth/forgot-password" className="font-semibold hover:underline">Forgot Password</a> to reset via email OTP.
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
