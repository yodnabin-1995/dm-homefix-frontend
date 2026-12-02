import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notifApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import {
  Bell, CalendarCheck, CreditCard, Shield, Star,
  Briefcase, Settings, Trash2, CheckCheck, X,
} from 'lucide-react'
import { timeAgo } from '../../lib/utils'
import toast from 'react-hot-toast'

interface Notification {
  id: string; subject: string; body: string;
  type: string; channel: string; read: boolean; createdAt: string;
}

const TYPE_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  BOOKING:      { icon: CalendarCheck, color: 'text-blue-600',   bg: 'bg-blue-50'   },
  PAYMENT:      { icon: CreditCard,    color: 'text-green-600',  bg: 'bg-green-50'  },
  VERIFICATION: { icon: Shield,        color: 'text-purple-600', bg: 'bg-purple-50' },
  REVIEW:       { icon: Star,          color: 'text-yellow-500', bg: 'bg-yellow-50' },
  JOB:          { icon: Briefcase,     color: 'text-orange-600', bg: 'bg-orange-50' },
  SYSTEM:       { icon: Settings,      color: 'text-gray-600',   bg: 'bg-gray-100'  },
  GENERAL:      { icon: Bell,          color: 'text-primary-600',bg: 'bg-primary-50'},
}

export default function NotificationsPage() {
  const qc = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['my-notifications'],
    queryFn: () => notifApi.get('/notifications/my').then(r => r.data),
    refetchInterval: 30000, // poll every 30s
  })

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notifApi.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] }),
  })

  const markAllMutation = useMutation({
    mutationFn: () => notifApi.patch('/notifications/read-all'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] })
      toast.success('All notifications marked as read')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notifApi.delete(`/notifications/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] })
      toast.success('Notification deleted')
    },
  })

  const deleteAllMutation = useMutation({
    mutationFn: () => notifApi.delete('/notifications'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] })
      toast.success('All notifications cleared')
    },
  })

  const unread = unreadData?.count ?? notifications.filter(n => !n.read).length

  function handleClick(n: Notification) {
    if (!n.read) markReadMutation.mutate(n.id)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto p-6">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                Notifications
                {unread > 0 && (
                  <span className="bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {unread}
                  </span>
                )}
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">Stay updated with your service activity</p>
            </div>
            {notifications.length > 0 && (
              <div className="flex items-center gap-2">
                {unread > 0 && (
                  <button onClick={() => markAllMutation.mutate()}
                    disabled={markAllMutation.isPending}
                    className="flex items-center gap-1.5 text-xs text-primary-600 font-semibold border border-primary-200 px-3 py-1.5 rounded-full hover:bg-primary-50 transition-colors">
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
                <button onClick={() => { if (confirm('Clear all notifications?')) deleteAllMutation.mutate() }}
                  disabled={deleteAllMutation.isPending}
                  className="flex items-center gap-1.5 text-xs text-red-500 font-semibold border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" /> Clear all
                </button>
              </div>
            )}
          </div>

          {/* Summary bar */}
          {notifications.length > 0 && (
            <div className="flex items-center gap-4 mb-5 text-sm text-gray-500">
              <span>{notifications.length} total</span>
              <span className="w-1 h-1 bg-gray-300 rounded-full" />
              <span className={unread > 0 ? 'text-orange-600 font-semibold' : ''}>{unread} unread</span>
            </div>
          )}

          {/* List */}
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-24">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-1">All caught up!</h3>
              <p className="text-gray-400 text-sm">No notifications yet. We'll notify you about your bookings here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map(n => {
                const cfg = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.GENERAL
                const Icon = cfg.icon
                return (
                  <div key={n.id}
                    onClick={() => handleClick(n)}
                    className={`group flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                      n.read
                        ? 'bg-white border-gray-100 hover:border-gray-200'
                        : 'bg-white border-primary-200 shadow-sm hover:border-primary-300'
                    }`}>
                    {/* Icon */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                      <Icon className={`w-5 h-5 ${cfg.color}`} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm leading-snug ${n.read ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>
                          {n.subject}
                        </p>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {!n.read && <span className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0" />}
                          <button
                            onClick={e => { e.stopPropagation(); deleteMutation.mutate(n.id) }}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded-lg transition-all text-red-400">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-xs text-gray-400">{timeAgo(n.createdAt)}</span>
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                          {n.type.replace('_', ' ')}
                        </span>
                        {n.read && <CheckCheck className="w-3 h-3 text-gray-300" />}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
