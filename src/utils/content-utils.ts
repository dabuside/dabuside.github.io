import { UNCATEGORIZED } from '@constants/constants'
import I18nKey from '@i18n/i18nKey'
import {
  DEFAULT_LOCALE,
  getCategoryLabel,
  i18n,
  isLocale,
  type Locale,
} from '@i18n/translation'
import { type CollectionEntry, getCollection } from 'astro:content'

export type PostEntry = CollectionEntry<'posts'>

export function getPostLang(entry: { id: string }): Locale {
  const fileName = entry.id.split('/').pop() || ''
  const stem = fileName.replace(/\.(md|mdx)$/i, '')
  return isLocale(stem) ? stem : DEFAULT_LOCALE
}

export function getPostBaseSlug(entry: { id: string; slug: string }): string {
  const parts = entry.slug.split('/')
  if (parts.length > 1) {
    return parts.slice(0, -1).join('/')
  }
  const idParts = entry.id.split('/')
  if (idParts.length > 1) {
    return idParts.slice(0, -1).join('/')
  }
  return entry.slug
}

export async function getAllPosts(lang?: Locale): Promise<PostEntry[]> {
  return getCollection('posts', entry => {
    const visible = import.meta.env.PROD ? entry.data.draft !== true : true
    if (!visible) return false
    if (!lang) return true
    return getPostLang(entry) === lang
  })
}

export async function getSortedPosts(lang: Locale): Promise<PostEntry[]> {
  const allBlogPosts = await getAllPosts(lang)
  const sorted = allBlogPosts.sort((a, b) => {
    const dateA = new Date(a.data.published)
    const dateB = new Date(b.data.published)
    return dateA > dateB ? -1 : 1
  })

  for (let i = 1; i < sorted.length; i++) {
    sorted[i].data.nextSlug = getPostBaseSlug(sorted[i - 1])
    sorted[i].data.nextTitle = sorted[i - 1].data.title
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    sorted[i].data.prevSlug = getPostBaseSlug(sorted[i + 1])
    sorted[i].data.prevTitle = sorted[i + 1].data.title
  }

  return sorted
}

export type Tag = {
  name: string
  count: number
}

export async function getTagList(lang: Locale): Promise<Tag[]> {
  const allBlogPosts = await getAllPosts(lang)

  const countMap: { [key: string]: number } = {}
  allBlogPosts.forEach(post => {
    post.data.tags.forEach((tag: string) => {
      if (!countMap[tag]) countMap[tag] = 0
      countMap[tag]++
    })
  })

  const keys: string[] = Object.keys(countMap).sort((a, b) => {
    return a.toLowerCase().localeCompare(b.toLowerCase())
  })

  return keys.map(key => ({ name: key, count: countMap[key] }))
}

export async function getAllTags(): Promise<string[]> {
  const allBlogPosts = await getAllPosts()
  const tags = new Set<string>()
  allBlogPosts.forEach(post => {
    post.data.tags.forEach(tag => tags.add(tag))
  })
  return Array.from(tags).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  )
}

export type Category = {
  key: string
  name: string
  count: number
}

export async function getCategoryList(lang: Locale): Promise<Category[]> {
  const allBlogPosts = await getAllPosts(lang)
  const count: { [key: string]: number } = {}
  allBlogPosts.forEach(post => {
    const key = post.data.category || UNCATEGORIZED
    count[key] = count[key] ? count[key] + 1 : 1
  })

  const lst = Object.keys(count).sort((a, b) => {
    return a.toLowerCase().localeCompare(b.toLowerCase())
  })

  return lst.map(key => ({
    key,
    name:
      key === UNCATEGORIZED
        ? i18n(I18nKey.uncategorized, lang)
        : getCategoryLabel(key, lang),
    count: count[key],
  }))
}

export async function getAllCategoryKeys(): Promise<string[]> {
  const allBlogPosts = await getAllPosts()
  const categories = new Set<string>()
  allBlogPosts.forEach(post => {
    if (post.data.category) categories.add(post.data.category)
  })
  return Array.from(categories).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  )
}

export async function getAllPostBaseSlugs(): Promise<string[]> {
  const allBlogPosts = await getAllPosts()
  const slugs = new Set<string>()
  allBlogPosts.forEach(post => {
    slugs.add(getPostBaseSlug(post))
  })
  return Array.from(slugs)
}
