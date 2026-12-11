import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard, CalendarCheck, User, Bell, HelpCircle,
  Settings, LogOut, Briefcase, Shield, Heart, Star, Search, Home,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { useAuthStore } from '../store/authStore'
import { notifApi, jobService, reviewApi } from '../lib/api'
import { getTrustLevel } from './TrustScoreBadge'

type NavLink = {
  to: string
  icon: React.ComponentType<{ className?: string }>
  label: string
}

const customerLinks: NavLink[] = [
  { to: '/dashboard',                  icon: LayoutDashboard, label: 'Dashboard'        },
  { to: '/dashboard/bookings',         icon: CalendarCheck,   label: 'My Bookings'      },
  { to: '/dashboard/find-technician',  icon: Search,          label: 'Find Technician'  },
  { to: '/technicians',                icon: Briefcase,       label: 'Browse All'       },
  { to: '/dashboard/favorites',        icon: Heart,           label: 'Favorites'        },
  { to: '/dashboard/notifications',    icon: Bell,            label: 'Notifications'    },
  { to: '/dashboard/profile',          icon: User,            label: 'Profile'          },
  { to: '/dashboard/settings',         icon: Settings,        label: 'Settings'         },
]

const technicianLinks: NavLink[] = [
  { to: '/dashboard',               icon: LayoutDashboard, label: 'Dashboard'      },
  { to: '/dashboard/open-jobs',     icon: Search,          label: 'Open Jobs'      },
  { to: '/dashboard/jobs',          icon: Briefcase,       label: 'My Jobs'        },
  { to: '/dashboard/verification',  icon: Shield,          label: 'Verification'   },
  { to: '/dashboard/notifications', icon: Bell,            label: 'Notifications'  },
  { to: '/dashboard/profile',       icon: User,            label: 'Profile'        },
  { to: '/dashboard/settings',      icon: Settings,        label: 'Settings'       },
]

const adminLinks: NavLink[] = [
  { to: '/dashboard',              icon: LayoutDashboard, label: 'Dashboard'        },
  { to: '/admin/users',            icon: User,            label: 'Users'            },
  { to: '/admin/verifications',    icon: Shield,          label: 'Verifications'    },
  { to: '/admin/bookings',         icon: CalendarCheck,   label: 'Bookings'         },
  { to: '/admin/jobs',             icon: Briefcase,       label: 'Jobs'             },
  { to: '/admin/categories',       icon: Search,          label: 'Categories'       },
  { to: '/admin/complaints',       icon: Bell,            label: 'Complaints'       },
  { to: '/admin/notifications',    icon: Bell,            label: 'Notifications'    },
  { to: '/dashboard/settings',     icon: Settings,        label: 'Settings'         },
]

export default function DashboardSidebar() {
  const { user, logout, refreshProfile } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isTech = user?.role === 'TECHNICIAN'
  const isAdmin = user?.role === 'ADMIN'
  const links = isAdmin ? adminLinks : isTech ? technicianLinks : customerLinks
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`
  const trustScore = (user as { trustScore?: number })?.trustScore ?? 0
  const avgRating = (user as { avgRating?: number })?.avgRating ?? 0
  const totalJobs = (user as { totalJobs?: number })?.totalJobs ?? 0

  // Live job count and rating for technicians — override stale store values
  const { data: liveJobs = [] } = useQuery<{ status: string }[]>({
    queryKey: ['sidebar-jobs', user?.id],
    queryFn: () => jobService.list(),
    enabled: isTech && !!user?.id,
    staleTime: 60_000,
  })
  const { data: liveReceivedReviews = [] } = useQuery<{ rating: number }[]>({
    queryKey: ['sidebar-reviews', user?.id],
    queryFn: () => reviewApi.get(`/reviews/technician/${user?.id}`).then(r => r.data).catch(() => []),
    enabled: isTech && !!user?.id,
    staleTime: 60_000,
  })
  const liveCompletedJobs = isTech ? liveJobs.filter(j => j.status === 'COMPLETED').length : totalJobs
  const liveAvgRating = isTech && liveReceivedReviews.length > 0
    ? liveReceivedReviews.reduce((s, r) => s + r.rating, 0) / liveReceivedReviews.length
    : avgRating

  useEffect(() => {
    refreshProfile().then(() => {
      // Apply user's language preference from profile
      const pref = (useAuthStore.getState().user as { preferredLanguage?: string })?.preferredLanguage
      if (pref && pref !== localStorage.getItem('dm_lang')) {
        import('../i18n').then(({ setLanguage }) => setLanguage(pref as 'en' | 'am'))
      }
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
    enabled: !!user,
  })
  const unreadCount = unreadData?.count ?? 0

  return (
    <aside className="w-56 h-screen bg-primary-800 flex flex-col flex-shrink-0 sticky top-0">

      {/* Logo + brand name */}
      <div className="px-4 pt-4 pb-4 flex-shrink-0 border-b border-white/10">
        <div className="flex items-center gap-3">
          <BrandLogo variant="icon" linkTo="/" />
          <div>
            <p className="text-white font-bold text-sm leading-tight">DM HomeFix</p>
            <p className="text-primary-200 text-xs">Fix It Right. Live Better.</p>
          </div>
        </div>
      </div>

      {/* User card — reference image: horizontal layout */}
      <div className="mx-3 mb-3 flex-shrink-0">
        <div className="bg-primary-700 rounded-2xl px-3 py-3">
          <div className="flex items-center gap-3">
            {/* Avatar with online dot */}
            <div className="relative flex-shrink-0">
              {(user as { avatarUrl?: string })?.avatarUrl ? (
                <img
                  src={(user as { avatarUrl?: string }).avatarUrl}
                  alt={user?.firstName}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-white/20"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                  {initials}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-primary-700 rounded-full" />
            </div>

            {/* Name + role */}
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white text-sm leading-tight truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-primary-200 text-xs mt-0.5">
                {isTech ? 'Technician' : isAdmin ? 'Admin' : 'Customer'}
              </p>
            </div>
          </div>

          {/* Stats row for technicians */}
          {isTech && (
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-1 text-xs text-white/80">
                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                <span className="font-semibold">{liveAvgRating > 0 ? liveAvgRating.toFixed(1) : 'No rating'}</span>
              </div>
              <span className="text-white/20 text-xs">|</span>
              <div className="flex items-center gap-1 text-xs text-white/80">
                <span className="font-semibold">{liveCompletedJobs}</span>
                <span className="text-white/50">Jobs</span>
              </div>
              {trustScore > 0 && (
                <>
                  <span className="text-white/20 text-xs">|</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold`}
                    style={{ background: getTrustLevel(trustScore).color + '33', color: '#fff' }}>
                    {getTrustLevel(trustScore).short} {trustScore}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5 min-h-0 overflow-hidden">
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
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{link.label}</span>
              {link.to === '/dashboard/notifications' && unreadCount > 0 && (
                <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          )
        })}

        <button
          onClick={() => { logout(); navigate('/') }}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-white/50 hover:bg-white/10 hover:text-white transition-all w-full mt-1">
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Help footer */}
      <div className="px-4 py-3 border-t border-white/10 flex-shrink-0 space-y-2">
        <Link to="/" className="flex items-center gap-2 text-xs text-primary-200 hover:text-white transition-colors">
          <Home className="w-3.5 h-3.5 flex-shrink-0" />
          Back to Home
        </Link>
        <Link to="/dashboard/support" className="flex items-center gap-2 text-xs text-primary-200 hover:text-white transition-colors">
          <HelpCircle className="w-3.5 h-3.5 flex-shrink-0" />
          Need help? Contact support
        </Link>
      </div>
    </aside>
  )
}
