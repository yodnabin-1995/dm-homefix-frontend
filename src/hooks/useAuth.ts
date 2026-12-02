import { useAuthStore } from '../store/authStore'
import { accountApi } from '../lib/api'
import { useNavigate } from 'react-router-dom'
import { setLanguage } from '../i18n'

export function useAuth() {
  const { user, isAuthenticated, setAuth, logout } = useAuthStore()
  const navigate = useNavigate()

  async function login(identifier: string, password: string) {
    const { data } = await accountApi.post('/auth/login', { identifier, password })
    const profileRes = await accountApi.get('/profile', { headers: { Authorization: `Bearer ${data.accessToken}` } })
    setAuth(profileRes.data, data.accessToken, data.refreshToken)

    // Language priority:
    // 1. What the user explicitly chose before login (localStorage) — highest priority
    // 2. What's saved in their profile
    const storedLang = localStorage.getItem('dm_lang') as 'en' | 'am' | null
    const profileLang = profileRes.data?.preferredLanguage as 'en' | 'am' | undefined

    if (storedLang === 'am' || storedLang === 'en') {
      // User explicitly chose a language before login — keep it and save to profile if different
      setLanguage(storedLang)
      if (profileLang !== storedLang) {
        try {
          await accountApi.patch('/profile', { preferredLanguage: storedLang }, {
            headers: { Authorization: `Bearer ${data.accessToken}` }
          })
        } catch { /* silent */ }
      }
    } else if (profileLang === 'am' || profileLang === 'en') {
      // No explicit choice — use profile preference
      setLanguage(profileLang)
    }

    return profileRes.data
  }

  async function register(payload: object) {
    const { data } = await accountApi.post('/auth/register', payload)
    return data
  }

  async function verifyOtp(accountId: string, otp: string) {
    return accountApi.post('/auth/verify-otp', { accountId, otp })
  }

  function signOut() { logout(); navigate('/auth/login') }

  return { user, isAuthenticated, login, register, verifyOtp, signOut }
}
