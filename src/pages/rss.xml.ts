import { DEFAULT_LOCALE } from '@i18n/translation'
import { buildRssResponse } from '@utils/rss'
import type { APIRoute } from 'astro'

export const GET: APIRoute = async context => {
  return buildRssResponse(context.site!, DEFAULT_LOCALE)
}
