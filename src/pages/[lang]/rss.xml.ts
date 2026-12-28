import { SUPPORTED_LOCALES, type Locale } from '@i18n/translation'
import { buildRssResponse } from '@utils/rss'
import type { APIRoute } from 'astro'

export function getStaticPaths() {
  return SUPPORTED_LOCALES.map(lang => ({ params: { lang } }))
}

export const GET: APIRoute = async context => {
  const lang = context.params.lang as Locale
  return buildRssResponse(context.site!, lang)
}
