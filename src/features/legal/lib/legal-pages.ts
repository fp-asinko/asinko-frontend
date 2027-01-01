/**
 * The five legal pages (specs/launch-0104 LA-01), in the order of the footer. Their titles are the
 * texts' own, in English in every language (LA-03): the text is, and they link its mentions. The
 * tab's title follows the URL's language (`siteFooter.links`).
 */
export const LEGAL_SLUGS = ['terms', 'privacy', 'rules', 'cookies', 'risk'] as const

export type LegalSlug = (typeof LEGAL_SLUGS)[number]

export const LEGAL_TITLES: Record<LegalSlug, string> = {
  terms: 'Terms of Use',
  privacy: 'Privacy Policy',
  rules: 'Community Rules',
  cookies: 'Cookie Policy',
  risk: 'Risk Disclosure',
}

/** A short description for search results (LA-07), in English as the page. */
export const LEGAL_DESCRIPTIONS: Record<LegalSlug, string> = {
  terms: 'The terms that apply to everyone who uses ASINKO.',
  privacy: 'What ASINKO collects, why, and your rights over it.',
  rules: 'What can and cannot be published on ASINKO.',
  cookies: 'The cookies ASINKO uses, and what for.',
  risk: 'The risks of investing, and why nothing on ASINKO is financial advice.',
}

export function isLegalSlug(value: string): value is LegalSlug {
  return (LEGAL_SLUGS as readonly string[]).includes(value)
}

/** The page's path without the locale: the localized Link adds it. */
export const legalPath = (slug: LegalSlug) => `/${slug}` as const
