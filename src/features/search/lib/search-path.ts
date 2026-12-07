import type { Locale } from '@/i18n/routing'

/**
 * The results page, by locale (specs/search Q7): /en/search, /es/buscar, /pt/busca. Three folders
 * draw it, as submit/publicar (src/i18n/submit-path.ts): next-intl's `pathnames` would type every
 * link of the site against a list of routes.
 */
export const SEARCH_SEGMENT = {
  en: 'search',
  es: 'buscar',
  pt: 'busca',
} as const satisfies Record<Locale, string>

export type SearchSegment = (typeof SEARCH_SEGMENT)[Locale]

/** The tabs other than All, in the URL (`?type=`), the same in every locale. */
export const SEARCH_TABS = ['assets', 'groups', 'users', 'posts'] as const
export type SearchTab = (typeof SEARCH_TABS)[number]

export type SearchQuery = {
  q?: string | null
  /** Without it, All. */
  type?: SearchTab | null
  /** An asset's results (SR-19): its symbol, and its market when the symbol is ambiguous. */
  asset?: string | null
  exchange?: string | null
}

/** A path without the locale: the localized Link adds it. */
export function searchPath(locale: Locale, { q, type, asset, exchange }: SearchQuery = {}): string {
  const query = new URLSearchParams()
  const text = q?.trim()
  if (text) query.set('q', text)
  if (type) query.set('type', type)
  if (asset) query.set('asset', asset)
  if (asset && exchange) query.set('exchange', exchange)
  const search = query.toString()
  return `/${SEARCH_SEGMENT[locale]}${search ? `?${search}` : ''}`
}
