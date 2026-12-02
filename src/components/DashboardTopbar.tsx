import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Globe, ChevronDown, LogOut, User, Settings } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useT } from '../hooks/useTranslation'
import { setLanguage } from '../i18n'
import { accountApi } from '../lib/api'
import { useQuery } from '@tanstack/react-query'
import { notifApi } from '../lib/api'

interface Props {
  title: string
  subtitle?: string
}

export default function DashboardTopbar({ title, subtitle }: Props) {
  const { user, isAuthenticated, logout, updateUser } = useAuthStore()
  const navigate = useNavigate()
  const { t, lang } = useT()

  const [userOpen, setUserOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
    enabled: !!user,
  })
  const unreadCount = unreadData?.count ?? 0

  async function handleLangChange(code: 'en' | 'am') {
    setLanguage(code)
    setLangOpen(false)
    if (isAuthenticated) {
      try {
        await accountApi.patch('/profile', { preferredLanguage: code })
        updateUser({ ...user, preferredLanguage: code } as never)
      } catch { /* silent */ }
    }
  }

  return (
    <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
      {/* Page title */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 leading-tight">{title}</h2>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2">

        {/* Language switcher */}
        <div className="relative">
          <button
            onClick={() => { setLangOpen(o => !o); setUserOpen(false) }}
            className="flex items-center gap-1.5 border border-gray-200 rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
            <Globe className="w-3.5 h-3.5" />
            {lang === 'am' ? 'አማርኛ' : 'EN'}
            <ChevronDown className="w-3 h-3 text-gray-400" />
          </button>
          {langOpen && (
            <div className="absolute right-0 top-full mt-1 w-28 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
              {(['en', 'am'] as const).map(code => (
                <button
                  key={code}
                  onClick={() => handleLangChange(code)}
                  className={`block w-full text-left px-3 py-2 text-xs hover:bg-primary-50 hover:text-primary-600 transition-colors ${lang === code ? 'font-bold text-primary-600 bg-primary-50' : 'text-gray-700'}`}>
                  {code === 'en' ? '🇬🇧 English' : '🇪🇹 አማርኛ'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications bell */}
        <Link
          to="/dashboard/notifications"
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors">
          <Bell className="w-5 h-5 text-gray-600" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User dropdown */}
        <div className="relative">
          <button
            onClick={() => { setUserOpen(o => !o); setLangOpen(false) }}
            className="flex items-center gap-2 hover:bg-gray-50 rounded-full pl-1 pr-3 py-1 transition-colors border border-gray-200">
            {(user as { avatarUrl?: string })?.avatarUrl ? (
              <img
                src={(user as { avatarUrl?: string }).avatarUrl}
                alt={user?.firstName}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </div>
            )}
            <span className="text-sm font-semibold text-gray-700 max-w-[120px] truncate">
              {user?.firstName} {user?.lastName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {userOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
              <div className="px-4 py-2 border-b border-gray-100 mb-1">
                <p className="text-xs font-bold text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
              <Link
                to="/dashboard/profile"
                onClick={() => setUserOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <User className="w-4 h-4 text-gray-400" /> {t('nav.profile')}
              </Link>
              <Link
                to="/dashboard/settings"
                onClick={() => setUserOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <Settings className="w-4 h-4 text-gray-400" /> Settings
              </Link>
              <hr className="my-1 border-gray-100" />
              <button
                onClick={() => { logout(); navigate('/'); setUserOpen(false) }}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                <LogOut className="w-4 h-4" /> {t('nav.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
