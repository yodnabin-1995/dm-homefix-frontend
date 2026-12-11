// Trust level thresholds — matches backend spec
// 90–100: Excellent | 75–89: Good | 60–74: Fair | 40–59: Low | 0–39: Critical
export function getTrustLevel(score: number) {
  if (score >= 90) return { label: 'Excellent Standing', short: 'Excellent', color: '#16a34a', ring: 'bg-green-500',  text: 'text-green-700',  bg: 'bg-green-50',  border: 'border-green-300'  }
  if (score >= 75) return { label: 'Good Standing',      short: 'Good',      color: '#2563eb', ring: 'bg-blue-500',   text: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-300'   }
  if (score >= 60) return { label: 'Fair Standing',      short: 'Fair',      color: '#d97706', ring: 'bg-amber-500',  text: 'text-amber-700',  bg: 'bg-amber-50',  border: 'border-amber-300'  }
  if (score >= 40) return { label: 'Caution',            short: 'Low',       color: '#dc2626', ring: 'bg-red-500',    text: 'text-red-700',    bg: 'bg-red-50',    border: 'border-red-300'    }
  return               { label: 'Restricted',           short: 'Critical',  color: '#7f1d1d', ring: 'bg-red-900',    text: 'text-red-900',    bg: 'bg-red-100',   border: 'border-red-500'    }
}
