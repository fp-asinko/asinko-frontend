import type { MetadataRoute } from 'next'
import { env } from '@/env'
import { LEGAL_SLUGS, legalPath, legalPublication } from '@/features/legal'
import { buildAlternates, localizedUrl } from '@/i18n/alternates'
import { routing } from '@/i18n/routing'

// One entry per page in the default locale, with every language as an alternate (seo.md).
// Each view's spec adds its routes here.
const PAGES = ['/'] as const

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = PAGES.map((href) => {
    const { canonical, languages } = buildAlternates(
      env.NEXT_PUBLIC_SITE_URL,
      routing.defaultLocale,
      href,
    )
    return { url: canonical, alternates: { languages } }
  })
  // The legal pages only in English, their canonical, and only once published (specs/launch-0104
  // LA-07, design.md § 1.6): es and pt are the same text, not indexed.
  const legal = legalPublication().published
    ? LEGAL_SLUGS.map((slug) => ({
        url: localizedUrl(env.NEXT_PUBLIC_SITE_URL, routing.defaultLocale, legalPath(slug)),
      }))
    : []
  return [...pages, ...legal]
}
