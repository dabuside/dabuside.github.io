import type I18nKey from './i18nKey'
import { en } from './languages/en'
import { zh_CN } from './languages/zh_CN'

export const SUPPORTED_LOCALES = ['en', 'zh'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'

export type Translation = {
  [K in I18nKey]: string
}

const map: Record<Locale, Translation> = {
  en,
  zh: zh_CN,
}

const htmlLangMap: Record<Locale, string> = {
  en: 'en',
  zh: 'zh-CN',
}

export const CATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  Tech: {
    en: 'Tech',
    zh: '技术',
  },
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

export function getOtherLocale(lang: Locale): Locale {
  return lang === 'zh' ? 'en' : 'zh'
}

export function getHtmlLang(lang: Locale): string {
  return htmlLangMap[lang] || htmlLangMap[DEFAULT_LOCALE]
}

export function getCategoryLabel(category: string, lang: Locale): string {
  return CATEGORY_LABELS[category]?.[lang] ?? category
}

export function getTranslation(lang: Locale): Translation {
  return map[lang] || map[DEFAULT_LOCALE]
}

export function i18n(key: I18nKey, lang: Locale = DEFAULT_LOCALE): string {
  return getTranslation(lang)[key]
}

export function i18nFmt(
  key: I18nKey,
  lang: Locale,
  vars: Record<string, string | number>,
): string {
  let text = i18n(key, lang)
  for (const [k, v] of Object.entries(vars)) {
    text = text.replaceAll(`{${k}}`, String(v))
  }
  return text
}
