import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notifApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { Bell, CalendarCheck, CreditCard, Shield, Star, Briefcase, Settings, Check, Trash2, Info } from 'lucide-react'
import { timeAgo } from '../../lib/utils'
import { useT } from '../../hooks/useTranslation'
import toast from 'react-hot-toast'

interface Notification {
  id: string
  subject: string
  body: string
  type: string
  channel: string
  read: boolean
  createdAt: string
}

const TYPE_CONFIG: Record<string, {
  icon: React.ComponentType<{ className?: string }>
  bg: string
  color: string
}> = {
  BOOKING:      { icon: CalendarCheck, bg: 'bg-blue-50',    color: 'text-blue-600'   },
  PAYMENT:      { icon: CreditCard,    bg: 'bg-green-50',   color: 'text-green-600'  },
  VERIFICATION: { icon: Shield,        bg: 'bg-purple-50',  color: 'text-purple-600' },
  REVIEW:       { icon: Star,          bg: 'bg-yellow-50',  color: 'text-yellow-600' },
  JOB:          { icon: Briefcase,     bg: 'bg-orange-50',  color: 'text-orange-600' },
  SYSTEM:       { icon: Settings,      bg: 'bg-gray-50',    color: 'text-gray-600'   },
  GENERAL:      { icon: Info,          bg: 'bg-primary-50', color: 'text-primary-600'},
}

export default function NotificationsPage() {
  const qc = useQueryClient()
  const { t } = useT()

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['my-notifications'],
    queryFn: () => notifApi.get('/notifications/my').then(r => r.data),
    refetchInterval: 30000,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notifApi.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
      qc.invalidateQueries({ queryKey: ['notif-unread-count'] })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: () => notifApi.patch('/notifications/read-all'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
      qc.invalidateQueries({ queryKey: ['notif-unread-count'] })
      toast.success('All notifications marked as read')
    },
    onError: () => toast.error('Failed to mark all as read'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notifApi.delete(`/notifications/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
      qc.invalidateQueries({ queryKey: ['notif-unread-count'] })
      toast.success('Notification deleted')
    },
  })

  const deleteAllMutation = useMutation({
    mutationFn: () => notifApi.delete('/notifications'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
      qc.invalidateQueries({ queryKey: ['notif-unread-count'] })
      toast.success('All notifications cleared')
    },
  })

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={t('notifications.title')} />
        <div className="dashboard-content max-w-4xl">

          {/* Header with stats and actions */}
          {notifications.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between">
                {/* Stats */}
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-xs text-gray-500">{t('notifications.total')}</p>
                    <p className="text-2xl font-bold text-gray-900">{notifications.length}</p>
                  </div>
                  <div className="h-10 w-px bg-gray-200" />
                  <div>
                    <p className="text-xs text-gray-500">{t('notifications.unread')}</p>
                    <p className="text-2xl font-bold text-primary-600">{unreadCount}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllMutation.mutate()}
                      disabled={markAllMutation.isPending}
                      className="btn-secondary text-sm"
                    >
                      <Check className="w-4 h-4" />
                      {t('notifications.markAll')}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm('Clear all notifications? This cannot be undone.')) {
                        deleteAllMutation.mutate()
                      }
                    }}
                    disabled={deleteAllMutation.isPending}
                    className="btn-ghost text-sm text-red-600 hover:bg-red-50 border border-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    {t('notifications.clearAll')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="card animate-pulse">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-100 rounded w-3/4" />
                      <div className="h-3 bg-gray-100 rounded w-full" />
                      <div className="h-3 bg-gray-100 rounded w-1/3" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!isLoading && notifications.length === 0 && (
            <div className="card empty-state py-16">
              <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mb-4">
                <Bell className="w-10 h-10 text-primary-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-700 mb-2">{t('notifications.empty')}</h3>
              <p className="text-sm text-gray-400 max-w-sm text-center">{t('notifications.emptyDesc')}</p>
            </div>
          )}

          {/* Notification list */}
          {!isLoading && notifications.length > 0 && (
            <div className="space-y-2">
              {notifications.map(notif => {
                const config = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.GENERAL
                const Icon = config.icon
                return (
                  <div
                    key={notif.id}
                    className={`card group relative transition-all hover:shadow-md ${
                      notif.read ? 'bg-white' : 'bg-blue-50/30 ring-1 ring-blue-100'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${config.bg}`}>
                        <Icon className={`w-6 h-6 ${config.color}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <h3 className={`text-sm leading-snug ${notif.read ? 'text-gray-700' : 'font-bold text-gray-900'}`}>
                            {notif.subject}
                          </h3>
                          {!notif.read && (
                            <span className="w-2 h-2 bg-primary-600 rounded-full mt-1 flex-shrink-0" />
                          )}
                        </div>

                        <p className="text-sm text-gray-600 leading-relaxed mb-2">
                          {notif.body}
                        </p>

                        <div className="flex items-center gap-3">
                          <span className="text-xs text-gray-400">{timeAgo(notif.createdAt)}</span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-md ${config.bg} ${config.color}`}>
                            {notif.type.replace('_', ' ')}
                          </span>
                          {notif.read && (
                            <span className="flex items-center gap-1 text-xs text-gray-400">
                              <Check className="w-3 h-3" /> Read
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions (show on hover) */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!notif.read && (
                          <button
                            onClick={() => markReadMutation.mutate(notif.id)}
                            disabled={markReadMutation.isPending}
                            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                            title="Mark as read"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm('Delete this notification?')) {
                              deleteMutation.mutate(notif.id)
                            }
                          }}
                          disabled={deleteMutation.isPending}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
