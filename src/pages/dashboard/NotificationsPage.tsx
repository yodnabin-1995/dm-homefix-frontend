import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notifApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import {
  Bell, CalendarCheck, CreditCard, Shield, Star,
  Briefcase, Settings, CheckCheck, X, Trash2, Info,
} from 'lucide-react'
import { timeAgo } from '../../lib/utils'
import toast from 'react-hot-toast'

interface Notification {
  id: string; subject: string; body: string;
  type: string; channel: string; read: boolean; createdAt: string;
}

const TYPE_CFG: Record<string, {
  icon: React.ComponentType<{ className?: string }>
  iconBg: string; iconColor: string; borderColor: string;
}> = {
  BOOKING:      { icon: CalendarCheck, iconBg: 'bg-blue-100',   iconColor: 'text-blue-600',   borderColor: 'border-blue-200'   },
  PAYMENT:      { icon: CreditCard,    iconBg: 'bg-green-100',  iconColor: 'text-green-600',  borderColor: 'border-green-200'  },
  VERIFICATION: { icon: Shield,        iconBg: 'bg-purple-100', iconColor: 'text-purple-600', borderColor: 'border-purple-200' },
  REVIEW:       { icon: Star,          iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600', borderColor: 'border-yellow-200' },
  JOB:          { icon: Briefcase,     iconBg: 'bg-orange-100', iconColor: 'text-orange-600', borderColor: 'border-orange-200' },
  SYSTEM:       { icon: Settings,      iconBg: 'bg-gray-100',   iconColor: 'text-gray-600',   borderColor: 'border-gray-200'   },
  GENERAL:      { icon: Info,          iconBg: 'bg-primary-100',iconColor: 'text-primary-600',borderColor: 'border-primary-200'},
}

export default function NotificationsPage() {
  const qc = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['my-notifications'],
    queryFn: () => notifApi.get('/notifications/my').then(r => r.data),
    refetchInterval: 30000,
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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] }); toast.success('All marked as read') },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => notifApi.delete(`/notifications/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] }); toast.success('Notification removed') },
  })
  const deleteAllMutation = useMutation({
    mutationFn: () => notifApi.delete('/notifications'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-notifications', 'notif-unread-count'] }); toast.success('All notifications cleared') },
  })

  const unread = unreadData?.count ?? notifications.filter(n => !n.read).length

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <div className="max-w-2xl mx-auto p-6 space-y-6">

          {/* Page header */}
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                Notifications
                {unread > 0 && (
                  <span className="bg-orange-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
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
                    className="btn-secondary text-xs px-3 py-2">
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => { if (confirm('Clear all notifications?')) deleteAllMutation.mutate() }}
                  disabled={deleteAllMutation.isPending}
                  className="inline-flex items-center gap-1.5 text-xs text-red-500 font-semibold border border-red-200 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Summary bar */}
          {notifications.length > 0 && (
            <div className="flex items-center gap-6 text-sm">
              <span className="text-gray-500"><span className="font-semibold text-gray-900">{notifications.length}</span> total</span>
              <span className={`font-semibold ${unread > 0 ? 'text-orange-600' : 'text-gray-400'}`}>
                {unread} unread
              </span>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="space-y-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="card flex items-start gap-4 animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-3 bg-gray-100 rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!isLoading && notifications.length === 0 && (
            <div className="card empty-state">
              <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-primary-300" />
              </div>
              <h3 className="text-base font-bold text-gray-700 mb-1">You&apos;re all caught up!</h3>
              <p className="text-sm text-gray-400 max-w-xs text-center">
                No notifications yet. We&apos;ll notify you when something important happens with your bookings or account.
              </p>
            </div>
          )}

          {/* Notification list */}
          {!isLoading && notifications.length > 0 && (
            <div className="space-y-3">
              {notifications.map(n => {
                const cfg = TYPE_CFG[n.type] ?? TYPE_CFG.GENERAL
                const Icon = cfg.icon
                return (
                  <div
                    key={n.id}
                    onClick={() => !n.read && markReadMutation.mutate(n.id)}
                    className={`group relative bg-white rounded-2xl border p-4 cursor-pointer transition-all hover:shadow-md ${
                      n.read
                        ? 'border-gray-100'
                        : `border-l-4 ${cfg.borderColor} shadow-sm`
                    }`}
                  >
                    <div className="flex items-start gap-4">

                      {/* Icon */}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.iconBg}`}>
                        <Icon className={`w-5 h-5 ${cfg.iconColor}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <p className={`text-sm leading-snug ${n.read ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>
                            {n.subject}
                          </p>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {!n.read && (
                              <span className="w-2.5 h-2.5 bg-primary-600 rounded-full flex-shrink-0" />
                            )}
                            {/* Delete on hover */}
                            <button
                              onClick={e => { e.stopPropagation(); deleteMutation.mutate(n.id) }}
                              className="opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center hover:bg-red-50 rounded-lg transition-all text-red-400">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                          {n.body}
                        </p>

                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-xs text-gray-400">{timeAgo(n.createdAt)}</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.iconBg} ${cfg.iconColor}`}>
                            {n.type.replace('_', ' ')}
                          </span>
                          {n.read && (
                            <span className="flex items-center gap-1 text-xs text-gray-300">
                              <CheckCheck className="w-3 h-3" /> Read
                            </span>
                          )}
                        </div>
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
