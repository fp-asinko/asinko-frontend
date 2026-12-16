import type { Locale } from './routing'

/**
 * The page to create a post, by locale (specs/submit-page SU-01): /en/submit, /es/publicar,
 * /pt/publicar. Two folders draw it (submit and publicar): next-intl's `pathnames` would type every
 * link of the site against a list of routes.
 */
export const SUBMIT_SEGMENT: Record<Locale, 'submit' | 'publicar'> = {
  en: 'submit',
  es: 'publicar',
  pt: 'publicar',
}

/** The format the page opens on (`?type=`). */
export type SubmitType = 'text' | 'link' | 'image' | 'thought' | 'poll' | 'thesis'

/**
 * Where "Create" goes: the page of the locale, with the community (its slug), the related ones
 * (their slugs, specs/related-aside RA-04), the format and the thesis it answers (`?counter=`,
 * specs/thesis-agree AG-11). A path without the locale: the localized Link adds it.
 */
export function submitPath(
  locale: Locale,
  {
    community,
    type,
    related = [],
    counter,
  }: {
    community?: string | null
    type?: SubmitType
    related?: readonly string[]
    /** The thesis a new one answers: its id. */
    counter?: string
  } = {},
): string {
  const query = new URLSearchParams()
  if (community) query.set('community', community)
  if (related.length) query.set('related', related.join(','))
  if (type && type !== 'text') query.set('type', type)
  if (counter) query.set('counter', counter)
  const search = query.toString()
  return `/${SUBMIT_SEGMENT[locale]}${search ? `?${search}` : ''}`
}
