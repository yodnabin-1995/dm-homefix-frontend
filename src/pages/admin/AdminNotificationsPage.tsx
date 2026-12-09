import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { notifApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { Bell, Send, Loader2, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AdminNotificationsPage() {
  const [form, setForm] = useState({
    recipientId: '', type: 'SYSTEM' as 'SYSTEM' | 'JOB' | 'BOOKING',
    subject: '', body: '',
  })
  const [sent, setSent] = useState(false)

  const sendMutation = useMutation({
    mutationFn: () => notifApi.post('/notifications', form),
    onSuccess: () => {
      setSent(true)
      toast.success('Notification sent successfully')
      setTimeout(() => setSent(false), 3000)
      setForm(f => ({ ...f, recipientId: '', subject: '', body: '' }))
    },
    onError: () => toast.error('Failed to send notification'),
  })

  const isValid = form.recipientId.trim() && form.subject.trim() && form.body.trim()

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Send Notification" subtitle="Send targeted notifications to any user" />
        <div className="dashboard-content max-w-2xl">

          <div className="card space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
                <Bell className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="font-bold text-gray-900">Send a Notification</p>
                <p className="text-xs text-gray-400">The user will see this in their notification bell immediately.</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Recipient User ID <span className="text-red-400">*</span></label>
              <input className="input text-sm font-mono"
                placeholder="e.g. 698a3225-f1c6-4442-abf1-917267b60601"
                value={form.recipientId}
                onChange={e => setForm(f => ({ ...f, recipientId: e.target.value.trim() }))} />
              <p className="text-xs text-gray-400 mt-1">Find user IDs on the User Management page.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Type</label>
              <div className="flex gap-2">
                {(['SYSTEM','JOB','BOOKING'] as const).map(t => (
                  <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      form.type === t ? 'bg-primary-600 text-white border-primary-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-300'
                    }`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject <span className="text-red-400">*</span></label>
              <input className="input text-sm" placeholder="Notification title"
                value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Message <span className="text-red-400">*</span></label>
              <textarea rows={4} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                placeholder="Enter the notification message…"
                value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
              <p className="text-xs text-gray-400 mt-1 text-right">{form.body.length} chars</p>
            </div>

            <button onClick={() => sendMutation.mutate()} disabled={!isValid || sendMutation.isPending}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold py-3.5 rounded-xl transition-colors">
              {sendMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</>
              : sent ? <><CheckCircle className="w-4 h-4" /> Sent!</>
              : <><Send className="w-4 h-4" /> Send Notification</>}
            </button>
          </div>

          {/* Quick templates */}
          <div className="card">
            <p className="text-sm font-bold text-gray-700 mb-3">Quick Templates</p>
            <div className="space-y-2">
              {[
                { label: 'Welcome new user',    subject: 'Welcome to DM HomeFix!', body: 'Welcome to DM HomeFix — the easiest way to find trusted technicians in Debre Markos. Book your first service today!' },
                { label: 'Maintenance notice',  subject: 'Scheduled Maintenance', body: 'DM HomeFix will be undergoing scheduled maintenance on [DATE] from [TIME] to [TIME]. Some features may be temporarily unavailable.' },
                { label: 'New feature update',  subject: 'New Feature Available', body: 'We\'ve added a new feature to improve your experience on DM HomeFix. Log in to check it out!' },
              ].map(t => (
                <button key={t.label} onClick={() => setForm(f => ({ ...f, subject: t.subject, body: t.body }))}
                  className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-primary-50 border border-gray-100 hover:border-primary-200 rounded-xl text-sm transition-colors">
                  <p className="font-semibold text-gray-800">{t.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{t.subject}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
