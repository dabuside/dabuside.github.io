import { LinkPreset, type NavBarLink } from '@/types/config'
import I18nKey from '@i18n/i18nKey'
import { i18n, type Locale } from '@i18n/translation'

export function getLinkPresets(lang: Locale): {
  [key in LinkPreset]: NavBarLink
} {
  return {
    [LinkPreset.Home]: {
      name: i18n(I18nKey.home, lang),
      url: '/',
    },
    [LinkPreset.About]: {
      name: i18n(I18nKey.about, lang),
      url: '/about/',
    },
    [LinkPreset.Archive]: {
      name: i18n(I18nKey.archive, lang),
      url: '/archive/',
    },
  }
}
