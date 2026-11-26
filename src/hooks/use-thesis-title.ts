import { useFormatter, useTranslations } from 'next-intl'
import { betMessage, type ThesisBet } from '@/lib/theses/bet'

/**
 * A thesis's title: its claim, or its bet in words when it has none (P-042, specs/backend-answer-1125
 * BB-03). In Server and Client Components alike; `thesisSummary` is a client namespace.
 */
/** `bet` null: what has a title of its own (a post in the same list); then `claim` is that title. */
export function useThesisTitle(claim: string | null, bet: ThesisBet | null): string {
  const t = useTranslations('thesisSummary')
  const format = useFormatter()
  if (claim !== null) return claim
  if (!bet) return ''
  const [key, values] = betMessage(bet, format)
  return t(key, values)
}
