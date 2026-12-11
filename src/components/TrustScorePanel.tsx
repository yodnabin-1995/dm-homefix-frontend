import { useQuery } from '@tanstack/react-query'
import {
  Shield, Lock, CheckCircle2, CreditCard, XCircle,
  MessageSquare, AlertTriangle, UserCheck, Info,
} from 'lucide-react'
import { trustScoreService } from '../lib/api'
import { getTrustLevel } from '../lib/trustLevel'

export interface TrustBreakdown {
  type: 'TECHNICIAN' | 'CUSTOMER'
  total: number
  level: { label: string; display: string; color: string }
  breakdown: Record<string, { score: number; max: number; label: string }>
}

interface Props {
  accountId: string
  scoreType: 'TECHNICIAN' | 'CUSTOMER'
  full?: boolean
}

// Icon map keyed by partial label match
const BREAKDOWN_ICONS: { match: string; icon: React.ElementType; color: string }[] = [
  { match: 'Verification',  icon: UserCheck,      color: 'text-purple-500' },
  { match: 'Rating',        icon: CheckCircle2,   color: 'text-yellow-500' },
  { match: 'Completion',    icon: CheckCircle2,   color: 'text-green-500'  },
  { match: 'Reliability',   icon: Shield,         color: 'text-blue-500'   },
  { match: 'Complaint',     icon: AlertTriangle,  color: 'text-orange-500' },
  { match: 'Communication', icon: MessageSquare,  color: 'text-sky-500'    },
  { match: 'Payment',       icon: CreditCard,     color: 'text-emerald-500'},
  { match: 'Cancellation',  icon: XCircle,        color: 'text-red-400'    },
  { match: 'Integrity',     icon: Lock,           color: 'text-violet-500' },
]

function getIcon(label: string) {
  const found = BREAKDOWN_ICONS.find(e => label.includes(e.match))
  return found ?? { icon: Shield, color: 'text-gray-400' }
}

/** SVG arc gauge — renders a semi-circular progress ring */
function ArcGauge({ score, color }: { score: number; color: string }) {
  const r = 54
  const cx = 70
  const cy = 70
  const circumference = Math.PI * r          // half-circle arc length
  const offset = circumference * (1 - score / 100)

  return (
    <svg width="140" height="82" viewBox="0 0 140 82" fill="none">
      {/* Track */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        stroke="#e5e7eb"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      {/* Fill */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${circumference}`}
        strokeDashoffset={`${offset}`}
        fill="none"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
    </svg>
  )
}

export default function TrustScorePanel({ accountId, scoreType, full = true }: Props) {
  const { data, isLoading, error } = useQuery<TrustBreakdown>({
    queryKey: ['trust-breakdown', accountId],
    queryFn: () => trustScoreService.getBreakdown(accountId),
    retry: false,
    staleTime: 60_000,
  })

  if (isLoading) return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 animate-pulse space-y-4">
      <div className="flex justify-center">
        <div className="w-36 h-20 bg-gray-100 rounded-xl" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-gray-100 rounded w-2/3" />
              <div className="h-2 bg-gray-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  if (error || !data) return null

  const c = getTrustLevel(data.total)
  const items = Object.values(data.breakdown)

  // Determine level description
  const levelDesc =
    data.total >= 90 ? 'Outstanding account standing' :
    data.total >= 75 ? 'Good account standing' :
    data.total >= 60 ? 'Average account standing' :
    data.total >= 40 ? 'Needs attention' :
    'Account at risk'

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">

      {/* ── Header band ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center`}>
            <Shield className={`w-4 h-4 ${c.text}`} />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">
              {scoreType === 'TECHNICIAN' ? 'Technician' : 'Customer'} Trust Score
            </p>
            <p className="text-[11px] text-gray-400">Only visible to you</p>
          </div>
        </div>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${c.bg} ${c.text} border ${c.border}`}>
          {c.label.split(' ')[0]}
        </span>
      </div>

      {/* ── Arc gauge ────────────────────────────────────────────────── */}
      <div className="relative flex justify-center pt-1 pb-0">
        <ArcGauge score={data.total} color={c.color} />
        {/* Centered score number overlaid on gauge */}
        <div className="absolute bottom-0 flex flex-col items-center" style={{ bottom: '2px' }}>
          <span className={`text-4xl font-extrabold leading-none ${c.text}`}>{data.total}</span>
          <span className="text-xs text-gray-400 font-medium">/ 100</span>
        </div>
      </div>

      {/* Level label below gauge */}
      <p className={`text-center text-xs font-semibold ${c.text} pb-3`}>{levelDesc}</p>

      {/* Thin divider */}
      <div className="mx-5 border-t border-gray-100" />

      {/* ── Breakdown rows ───────────────────────────────────────────── */}
      {full && (
        <div className="px-5 pt-4 pb-3 space-y-3.5">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Score Breakdown</p>
          {items.map(item => {
            const pct = item.max > 0 ? (item.score / item.max) * 100 : 0
            const { icon: ItemIcon, color: iconColor } = getIcon(item.label)
            // Per-row bar color based on how full it is
            const barColor =
              pct >= 80 ? 'bg-green-500' :
              pct >= 55 ? 'bg-blue-500' :
              pct >= 35 ? 'bg-amber-400' :
              'bg-red-400'

            return (
              <div key={item.label} className="flex items-center gap-3">
                {/* Icon */}
                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                  <ItemIcon className={`w-4 h-4 ${iconColor}`} />
                </div>

                {/* Label + bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-700 truncate pr-2">{item.label}</span>
                    <span className="text-xs font-bold text-gray-900 flex-shrink-0">
                      {item.score}
                      <span className="text-gray-400 font-normal">/{item.max}</span>
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${barColor} transition-all duration-700`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Footer note ──────────────────────────────────────────────── */}
      <div className="mx-5 mb-4 mt-1 flex items-start gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
        <Info className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-gray-500 leading-relaxed">
          {scoreType === 'TECHNICIAN'
            ? 'Score updates after reviews, completed jobs, and resolved complaints. Only confirmed violations affect your score.'
            : 'This score is internal and helps us ensure fair booking access. It improves as you complete bookings and maintain good conduct.'}
        </p>
      </div>
    </div>
  )
}
