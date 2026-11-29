import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'
import { User } from '../types'

const ACCOUNT_API = import.meta.env.VITE_ACCOUNT_API || 'http://localhost:3001/api/v1'

interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  setAuth: (user: User, token: string, refresh: string) => void
  updateUser: (u: Partial<User>) => void
  refreshProfile: () => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      setAuth: (user, accessToken, refreshToken) => {
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        set({ user, accessToken, isAuthenticated: true })
      },

      updateUser: (u) => set(s => ({ user: s.user ? { ...s.user, ...u } : null })),

      /** Fetch fresh profile from API and merge into store — always up to date */
      refreshProfile: async () => {
        const token = get().accessToken || localStorage.getItem('accessToken')
        if (!token) return
        try {
          const { data } = await axios.get(`${ACCOUNT_API}/profile`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          // Merge all returned fields including trustScore, avgRating, totalJobs
          set(s => ({
            user: s.user ? { ...s.user, ...data } : data,
          }))
        } catch {
          // silent — stale data is acceptable if API fails
        }
      },

      logout: () => {
        localStorage.clear()
        set({ user: null, accessToken: null, isAuthenticated: false })
      },
    }),
    { name: 'dm-homefix-auth', version: 2 }  // bump version to clear stale cached profiles
  )
)
