import 'server-only'
import { env } from '@/env'

/** Where the texts say their date (specs/launch-0104 LA-05). */
export const DATE_PLACEHOLDER = '[date of publication]'

/** Said for the date in preview and development while the texts are not published. */
export const NOT_PUBLISHED = 'Not published yet'

export type LegalPublication = {
  /** Published: links everywhere, and the pages in production (LA-06, LA-13). */
  published: boolean
  /** The pages can be opened here: published, or for review outside production. */
  visible: boolean
  /** The date the texts say, in English as they are (LA-03). */
  dateText: string
}

/**
 * Whether the legal pages are published (design.md § 1.5, Q1): a date in LEGAL_PUBLISHED_ON
 * publishes them, without a code deploy. Without one, a 404 in production and a preview elsewhere.
 */
export function legalPublicationFor(
  appEnv: string,
  publishedOn: string | undefined,
): LegalPublication {
  if (!publishedOn) {
    return { published: false, visible: appEnv !== 'production', dateText: NOT_PUBLISHED }
  }
  const dateText = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${publishedOn}T00:00:00Z`))
  return { published: true, visible: true, dateText }
}

export function legalPublication(): LegalPublication {
  return legalPublicationFor(env.APP_ENV, env.LEGAL_PUBLISHED_ON)
}

/** The text with its date in place. */
export function withDate(markdown: string, dateText: string): string {
  return markdown.replaceAll(DATE_PLACEHOLDER, dateText)
}
