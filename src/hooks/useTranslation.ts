import { useTranslation as useI18nTranslation } from 'react-i18next'
import type en from '../i18n/en'

type NestedKeyOf<T, Prefix extends string = ''> = {
  [K in keyof T]: T[K] extends object
    ? NestedKeyOf<T[K], `${Prefix}${Prefix extends '' ? '' : '.'}${string & K}`>
    : `${Prefix}${Prefix extends '' ? '' : '.'}${string & K}`
}[keyof T]

type TranslationKeys = NestedKeyOf<typeof en>

/**
 * Typed translation hook.
 * Usage: const { t, lang } = useT()
 *        t('dashboard.welcome')
 */
export function useT() {
  const { t, i18n } = useI18nTranslation()
  return {
    t: t as (key: TranslationKeys | string, options?: Record<string, unknown>) => string,
    lang: i18n.language as 'en' | 'am',
    isAmharic: i18n.language === 'am',
  }
}
