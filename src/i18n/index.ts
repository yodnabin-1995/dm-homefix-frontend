import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en'
import am from './am'

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      am: { translation: am },
    },
    lng: localStorage.getItem('dm_lang') || 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })

export default i18n

/** Change app language, persist to localStorage, and sync to backend if logged in */
export function setLanguage(lang: 'en' | 'am') {
  i18n.changeLanguage(lang)
  localStorage.setItem('dm_lang', lang)
}
