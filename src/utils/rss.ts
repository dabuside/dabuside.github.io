import rss from '@astrojs/rss'
import { siteConfig } from '@/config'
import I18nKey from '@i18n/i18nKey'
import { getHtmlLang, i18n, type Locale } from '@i18n/translation'
import { getPostBaseSlug, getSortedPosts } from '@utils/content-utils'
import { getPostUrlBySlug } from '@utils/url-utils'
import MarkdownIt from 'markdown-it'
import sanitizeHtml from 'sanitize-html'

const parser = new MarkdownIt()

export async function buildRssResponse(site: URL, lang: Locale) {
  const blog = await getSortedPosts(lang)
  return rss({
    title: siteConfig.title,
    description: i18n(I18nKey.siteSubtitle, lang),
    site,
    items: blog.map(post => ({
      title: post.data.title,
      pubDate: post.data.published,
      description: post.data.description,
      link: getPostUrlBySlug(getPostBaseSlug(post), lang),
      content: sanitizeHtml(parser.render(post.body), {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
      }),
    })),
    customData: `<language>${getHtmlLang(lang)}</language>`,
  })
}
