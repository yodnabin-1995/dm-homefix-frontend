import { useState } from 'react'
import { ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react'

// ── Trust Level thresholds — matches backend spec ─────────────────────────────
// 90–100: Excellent  |  75–89: Good  |  60–74: Fair  |  40–59: Low  |  0–39: Critical
export function getTrustLevel(score: number) {
  if (score >= 90) return { label: 'Excellent Standing', short: 'Excellent', color: '#16a34a', ring: 'bg-green-500',  text: 'text-green-700',  bg: 'bg-green-50',  border: 'border-green-300'  }
  if (score >= 75) return { label: 'Good Standing',      short: 'Good',      color: '#2563eb', ring: 'bg-blue-500',   text: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-300'   }
  if (score >= 60) return { label: 'Fair Standing',      short: 'Fair',      color: '#d97706', ring: 'bg-amber-500',  text: 'text-amber-700',  bg: 'bg-amber-50',  border: 'border-amber-300'  }
  if (score >= 40) return { label: 'Caution',            short: 'Low',       color: '#dc2626', ring: 'bg-red-500',    text: 'text-red-700',    bg: 'bg-red-50',    border: 'border-red-300'    }
  return               { label: 'Restricted',           short: 'Critical',  color: '#7f1d1d', ring: 'bg-red-900',    text: 'text-red-900',    bg: 'bg-red-100',   border: 'border-red-500'    }
}

export interface TrustBreakdown {
  type: 'TECHNICIAN' | 'CUSTOMER'
  total: number
  level: { label: string; display: string; color: string }
  breakdown: Record<string, { score: number; max: number; label: string }>
}

interface Props {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  breakdown?: TrustBreakdown | null
}

export default function TrustScoreBadge({ score, size = 'md', showLabel = false, breakdown }: Props) {
  const [open, setOpen] = useState(false)
  const c   = getTrustLevel(score)
  const dim = size === 'lg' ? 'w-16 h-16 text-xl' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-11 h-11 text-sm'
  const icon = size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'

  return (
    <div className="inline-flex flex-col gap-1">
      <div className="flex items-center gap-2">
        {/* Score circle */}
        <div
          className={`${dim} rounded-full ${c.bg} border-2 ${c.border} ${c.text} flex flex-col items-center justify-center font-bold leading-none flex-shrink-0`}
        >
          <span>{score}</span>
          {size !== 'sm' && <span className="text-[8px] font-medium opacity-60">/ 100</span>}
        </div>

        {/* Label + bar */}
        {showLabel && (
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <ShieldCheck className={`${icon} ${c.text} flex-shrink-0`} />
              <span className={`text-xs font-bold ${c.text} truncate`}>{c.label}</span>
            </div>
            <div className="w-20 h-1.5 bg-gray-200 rounded-full mt-0.5">
              <div className={`h-1.5 rounded-full ${c.ring} transition-all`} style={{ width: `${score}%` }} />
            </div>
          </div>
        )}

        {/* Expand toggle if breakdown is available */}
        {breakdown && (
          <button
            onClick={() => setOpen(v => !v)}
            className={`ml-1 flex items-center gap-0.5 text-xs font-medium ${c.text} hover:opacity-80 transition-opacity`}
          >
            {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Details</span>
          </button>
        )}
      </div>

      {/* Breakdown panel */}
      {open && breakdown && (
        <div className={`rounded-xl border ${c.border} ${c.bg} p-3 mt-1 min-w-[260px] shadow-sm`}>
          <p className={`text-xs font-bold ${c.text} mb-2`}>
            Trust Score Breakdown — {breakdown.type === 'TECHNICIAN' ? 'Technician' : 'Customer'}
          </p>
          <div className="space-y-1.5">
            {Object.values(breakdown.breakdown).map(item => (
              <div key={item.label}>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="text-xs text-gray-600">{item.label}</span>
                  <span className={`text-xs font-bold ${c.text}`}>{item.score}/{item.max}</span>
                </div>
                <div className="h-1 bg-gray-200 rounded-full">
                  <div
                    className={`h-1 rounded-full ${c.ring} transition-all`}
                    style={{ width: `${(item.score / item.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-gray-400 mt-2">
            Score updates automatically after reviews, completed jobs, and resolved complaints.
          </p>
        </div>
      )}
    </div>
  )
}
