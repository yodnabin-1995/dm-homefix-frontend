import { Globe } from 'lucide-react'
import { setLanguage } from '../i18n'
import { useT } from '../hooks/useTranslation'

/**
 * Compact EN / አማ language toggle for auth pages (login, register, etc.)
 * Placed in the top-right of the form panel so unauthenticated users can switch language.
 */
export default function AuthLangSwitch() {
  const { lang } = useT()

  function toggle() {
    setLanguage(lang === 'en' ? 'am' : 'en')
  }

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary-600 border border-gray-200 rounded-full px-3 py-1.5 transition-colors hover:border-primary-300 hover:bg-primary-50"
      title={lang === 'en' ? 'Switch to Amharic' : 'Switch to English'}
    >
      <Globe className="w-3.5 h-3.5" />
      {lang === 'en' ? 'አማርኛ' : 'English'}
    </button>
  )
}
