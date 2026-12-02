'use client'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard, CalendarCheck, User, Bell, HelpCircle,
  Settings, LogOut, Briefcase, Shield, Heart, Headphones,
} from 'lucide-react'
import Logo from './Logo'
import { useAuthStore } from '../store/authStore'
import { notifApi } from '../lib/api'

type NavLink = { to: string; icon: React.ComponentType<{ className?: string }>; label: string; badge?: number }

const customerLinks: NavLink[] = [
  { to: '/dashboard',               icon: LayoutDashboard, label: 'Dashboard'      },
  { to: '/dashboard/bookings',      icon: CalendarCheck,   label: 'My Bookings'    },
  { to: '/dashboard/profile',       icon: User,            label: 'My Profile'     },
  { to: '/dashboard/favorites',     icon: Heart,           label: 'Favorites'      },
  { to: '/dashboard/notifications', icon: Bell,            label: 'Notifications'  },
  { to: '/dashboard/support',       icon: HelpCircle,      label: 'Support'        },
  { to: '/dashboard/settings',      icon: Settings,        label: 'Settings'       },
]

const technicianLinks: NavLink[] = [
  { to: '/dashboard',               icon: LayoutDashboard, label: 'Dashboard'      },
  { to: '/dashboard/jobs',          icon: Briefcase,       label: 'My Jobs'        },
  { to: '/dashboard/verification',  icon: Shield,          label: 'Verification'   },
  { to: '/dashboard/notifications', icon: Bell,            label: 'Notifications'  },
  { to: '/dashboard/profile',       icon: User,            label: 'Profile'        },
  { to: '/dashboard/settings',      icon: Settings,        label: 'Settings'       },
]

export default function DashboardSidebar() {
  const { user, logout, refreshProfile } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const links = user?.role === 'TECHNICIAN' ? technicianLinks : customerLinks
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`
  const trustScore = (user as { trustScore?: number })?.trustScore ?? 0

  useEffect(() => { refreshProfile() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Real unread notification count
  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
    enabled: !!user,
  })
  const unreadCount = unreadData?.count ?? 0

  return (
    <aside className="w-60 h-screen bg-primary-700 flex flex-col flex-shrink-0 sticky top-0">

      {/* ── Logo ── */}
      <div className="px-4 pt-3 pb-2.5 border-b border-primary-600/60 flex-shrink-0">
        <Logo size="sm" />
      </div>

      {/* ── User card ── */}
      <div className="px-3 py-3 flex-shrink-0">
        <div className="bg-primary-600/60 rounded-xl px-3 py-3 flex items-center gap-3">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            {(user as { avatarUrl?: string })?.avatarUrl ? (
              <img
                src={(user as { avatarUrl?: string }).avatarUrl}
                alt={user?.firstName}
                className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                {initials || <User className="w-5 h-5 text-white/60" />}
              </div>
            )}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-primary-600 rounded-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-white text-sm truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-primary-200 text-xs truncate capitalize">
              {user?.role === 'TECHNICIAN' ? 'Technician' : user?.role === 'ADMIN' ? 'Admin' : 'Customer'}
            </p>
            {user?.role === 'TECHNICIAN' && (
              <p className="text-xs text-yellow-300 font-medium">{trustScore}/100 ✓</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-3 space-y-0.5 min-h-0">
        {links.map(link => {
          const Icon = link.icon
          const active = pathname === link.to || (link.to !== '/dashboard' && pathname.startsWith(link.to))
          return (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-white text-primary-700 shadow-sm'
                  : 'text-white/80 hover:bg-primary-600/60 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{link.label}</span>
              {link.to === '/dashboard/notifications' && unreadCount > 0 ? (
                <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : link.badge ? (
                <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {link.badge}
                </span>
              ) : null}            </Link>
          )
        })}

        <button
          onClick={() => { logout(); navigate('/') }}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-white/50 hover:bg-primary-600/60 hover:text-white transition-all w-full mt-1"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* ── Footer ── */}
      <div className="px-4 py-3 border-t border-primary-600/60 flex-shrink-0 flex items-center gap-2">
        <Headphones className="w-4 h-4 text-primary-300 flex-shrink-0" />
        <Link to="/dashboard/support" className="text-xs text-primary-200 hover:text-white transition-colors">
          Need help? Contact support
        </Link>
      </div>
    </aside>
  )
}
