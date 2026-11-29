import { ShieldCheck } from 'lucide-react'

interface Props {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

function color(score: number) {
  if (score >= 80) return { ring: 'bg-green-500',  text: 'text-green-700',  bg: 'bg-green-50',  label: 'Top Rated'   }
  if (score >= 60) return { ring: 'bg-blue-500',   text: 'text-blue-700',   bg: 'bg-blue-50',   label: 'Trusted'     }
  if (score >= 40) return { ring: 'bg-yellow-500', text: 'text-yellow-700', bg: 'bg-yellow-50', label: 'Verified'    }
  return               { ring: 'bg-gray-400',   text: 'text-gray-600',   bg: 'bg-gray-50',   label: 'Unverified'  }
}

export default function TrustScoreBadge({ score, size = 'md', showLabel = false }: Props) {
  const c = color(score)
  const dim = size === 'lg' ? 'w-16 h-16 text-xl' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-11 h-11 text-sm'
  const icon = size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'

  return (
    <div className="flex items-center gap-2">
      <div className={`${dim} rounded-full ${c.bg} border-2 border-current ${c.text} flex flex-col items-center justify-center font-bold leading-none`}>
        <span>{score}</span>
        {size !== 'sm' && <span className="text-[8px] font-medium opacity-70">/ 100</span>}
      </div>
      {showLabel && (
        <div>
          <div className="flex items-center gap-1">
            <ShieldCheck className={`${icon} ${c.text}`} />
            <span className={`text-xs font-bold ${c.text}`}>{c.label}</span>
          </div>
          <div className="w-20 h-1.5 bg-gray-200 rounded-full mt-0.5">
            <div className={`h-1.5 rounded-full ${c.ring}`} style={{ width: `${score}%` }} />
          </div>
        </div>
      )}
    </div>
  )
}
