import 'server-only'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { env } from '@/env'
import { localizedUrl } from '@/i18n/alternates'
import { routing, type Locale } from '@/i18n/routing'
import { isIndexable } from '@/lib/seo/robots'
import { LEGAL_CONTENT } from '../content/legal-content'
import { linkLegalMentions } from '../lib/legal-links'
import { LEGAL_DESCRIPTIONS, legalPath, type LegalSlug } from '../lib/legal-pages'
import { legalPublication, withDate } from '../lib/legal-published'
import { legalSections, splitLegal } from '../lib/legal-sections'
import { LegalHeader } from './legal-header'
import { LegalMarkdown } from './legal-markdown'
import { LegalNav } from './legal-nav'
import { LegalToc } from './legal-toc'

/**
 * A legal page's metadata (specs/launch-0104 LA-07, design.md § 1.6). The text is the same in the
 * three languages (LA-03): the canonical of each goes to /en, with hreflang for all, and es and pt
 * are not indexed. Outside production, nothing is (the layout's). The tab's title follows the
 * URL's language, with the footer's names (LA-03; Juan, 2027-01-01).
 */
export async function legalMetadata(slug: LegalSlug, locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'siteFooter.links' })
  const site = env.NEXT_PUBLIC_SITE_URL
  const path = legalPath(slug)
  const languages: Record<string, string> = {}
  for (const each of routing.locales) languages[each] = localizedUrl(site, each, path)
  languages['x-default'] = localizedUrl(site, routing.defaultLocale, path)
  const indexable = isIndexable(env.APP_ENV) && locale === routing.defaultLocale
  return {
    title: t(slug),
    description: LEGAL_DESCRIPTIONS[slug],
    alternates: { canonical: localizedUrl(site, routing.defaultLocale, path), languages },
    robots: indexable ? undefined : { index: false, follow: isIndexable(env.APP_ENV) },
  }
}

/**
 * A legal page (LA-01 to LA-08): its text, with the other pages' names as links and the date in
 * place. In English in every language, said so to screen readers. Not published, a 404 in
 * production and a preview elsewhere (LA-06). Over the text, the header, the five documents, in
 * es and pt a line saying the text is in English, and the index (specs/legal-pages-polish).
 */
export function LegalPage({ slug }: { slug: LegalSlug }) {
  const publication = legalPublication()
  const locale = useLocale()
  const t = useTranslations('legal')
  if (!publication.visible) notFound()
  const { title, dateLine, body } = splitLegal(
    withDate(linkLegalMentions(LEGAL_CONTENT[slug], slug), publication.dateText),
  )
  return (
    <article lang="en" className="flex flex-col gap-4 px-4 pt-4 pb-8 md:px-0 md:pt-0">
      <LegalHeader title={title} dateLine={dateLine} />
      {/* The site's own words go in the URL's language (LP-05 to LP-08). */}
      <div lang={locale} className="flex flex-col gap-3">
        <LegalNav current={slug} />
        {locale !== routing.defaultLocale && (
          <p className="type-meta text-muted-foreground">{t('englishOnly')}</p>
        )}
        <LegalToc sections={legalSections(body)} />
      </div>
      <LegalMarkdown>{body}</LegalMarkdown>
    </article>
  )
}
