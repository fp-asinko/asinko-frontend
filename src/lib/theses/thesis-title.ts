import 'server-only'
import type { Locale } from 'next-intl'
import { getFormatter, getTranslations } from 'next-intl/server'
import { betMessage, type ThesisBet } from './bet'

/**
 * A thesis's title where a Server Component cannot use hooks (metadata, its share image, a
 * profile's activity): its claim, or its bet in words (P-042, specs/backend-answer-1125 BB-03).
 * Without a locale, the request's.
 */
export async function getThesisTitle(
  claim: string | null,
  bet: ThesisBet,
  locale?: Locale,
): Promise<string> {
  if (claim !== null) return claim
  const [t, format] = await Promise.all([
    locale
      ? getTranslations({ locale, namespace: 'thesisSummary' })
      : getTranslations('thesisSummary'),
    locale ? getFormatter({ locale }) : getFormatter(),
  ])
  const [key, values] = betMessage(bet, format)
  return t(key, values)
}
