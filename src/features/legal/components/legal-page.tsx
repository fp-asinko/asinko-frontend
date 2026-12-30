import 'server-only'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { env } from '@/env'
import { localizedUrl } from '@/i18n/alternates'
import { routing, type Locale } from '@/i18n/routing'
import { isIndexable } from '@/lib/seo/robots'
import { LEGAL_CONTENT } from '../content/legal-content'
import { linkLegalMentions } from '../lib/legal-links'
import { LEGAL_DESCRIPTIONS, LEGAL_TITLES, legalPath, type LegalSlug } from '../lib/legal-pages'
import { legalPublication, withDate } from '../lib/legal-published'
import { LegalMarkdown } from './legal-markdown'

/**
 * A legal page's metadata (specs/launch-0104 LA-07, design.md § 1.6). The text is the same in the
 * three languages (LA-03): the canonical of each goes to /en, with hreflang for all, and es and pt
 * are not indexed. Outside production, nothing is (the layout's).
 */
export function legalMetadata(slug: LegalSlug, locale: Locale): Metadata {
  const site = env.NEXT_PUBLIC_SITE_URL
  const path = legalPath(slug)
  const languages: Record<string, string> = {}
  for (const each of routing.locales) languages[each] = localizedUrl(site, each, path)
  languages['x-default'] = localizedUrl(site, routing.defaultLocale, path)
  const indexable = isIndexable(env.APP_ENV) && locale === routing.defaultLocale
  return {
    title: LEGAL_TITLES[slug],
    description: LEGAL_DESCRIPTIONS[slug],
    alternates: { canonical: localizedUrl(site, routing.defaultLocale, path), languages },
    robots: indexable ? undefined : { index: false, follow: isIndexable(env.APP_ENV) },
  }
}

/**
 * A legal page (LA-01 to LA-08): its text, with the other pages' names as links and the date in
 * place. In English in every language, said so to screen readers. Not published, a 404 in
 * production and a preview elsewhere (LA-06).
 */
export function LegalPage({ slug }: { slug: LegalSlug }) {
  const publication = legalPublication()
  if (!publication.visible) notFound()
  const text = withDate(linkLegalMentions(LEGAL_CONTENT[slug], slug), publication.dateText)
  return (
    <article lang="en" className="px-4 pt-4 pb-8 md:px-0 md:pt-0">
      <LegalMarkdown>{text}</LegalMarkdown>
    </article>
  )
}
