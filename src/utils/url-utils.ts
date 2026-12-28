import { UNCATEGORIZED } from '@constants/constants'
import type { Locale } from '@i18n/translation'

export function pathsEqual(path1: string, path2: string) {
  const normalizedPath1 = path1.replace(/^\/|\/$/g, '').toLowerCase()
  const normalizedPath2 = path2.replace(/^\/|\/$/g, '').toLowerCase()
  return normalizedPath1 === normalizedPath2
}

function joinUrl(...parts: string[]): string {
  const joined = parts.join('/')
  return joined.replace(/\/+/g, '/')
}

export function getLocaleUrl(lang: Locale, path: string): string {
  return url(`/${lang}${path.startsWith('/') ? path : `/${path}`}`)
}

export function getPostUrlBySlug(slug: string, lang: Locale): string {
  return getLocaleUrl(lang, `/posts/${slug}/`)
}

export function getCategoryUrl(category: string, lang: Locale): string {
  if (!category || category === UNCATEGORIZED) {
    return getLocaleUrl(lang, '/archive/category/uncategorized/')
  }
  return getLocaleUrl(lang, `/archive/category/${encodeURIComponent(category)}/`)
}

export function getTagUrl(tag: string, lang: Locale): string {
  return getLocaleUrl(lang, `/archive/tag/${encodeURIComponent(tag)}/`)
}

export function swapLocaleInPath(pathname: string, target: Locale): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  let rel = pathname
  if (base && rel.startsWith(base)) {
    rel = rel.slice(base.length)
  }
  if (!rel.startsWith('/')) rel = `/${rel}`
  const match = rel.match(/^\/(en|zh)(\/.*|$)/)
  if (match) {
    const rest = match[2] || '/'
    return url(`/${target}${rest.startsWith('/') ? rest : `/${rest}`}`)
  }
  return url(`/${target}${rel}`)
}

export function isHomePath(pathname: string): boolean {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  let rel = pathname
  if (base && rel.startsWith(base)) {
    rel = rel.slice(base.length)
  }
  return /^\/(en|zh)\/?$/.test(rel)
}

export function getDir(path: string): string {
  const lastSlashIndex = path.lastIndexOf('/')
  if (lastSlashIndex < 0) {
    return '/'
  }
  return path.substring(0, lastSlashIndex + 1)
}

export function url(path: string) {
  return joinUrl('', import.meta.env.BASE_URL, path)
}
