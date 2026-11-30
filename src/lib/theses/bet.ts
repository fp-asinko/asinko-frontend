import type { createFormatter } from 'next-intl'
import { thesisPrice } from './price'
import type { ThesisTicketData } from './ticket.types'

/** What a thesis bets: its asset, which way, the price and by when (specs/backend-answer-1125). */
export type ThesisBet = {
  symbol: string | null
  target: ThesisTicketData['target']
  deadline: string
}

type Formatter = Pick<ReturnType<typeof createFormatter>, 'number' | 'dateTime'>

/** The bet of a thesis's ticket. */
export function betOf(ticket: Pick<ThesisTicketData, 'asset' | 'target' | 'deadline'>): ThesisBet {
  return { symbol: ticket.asset?.symbol ?? null, target: ticket.target, deadline: ticket.deadline }
}

/**
 * The bet as words, for a thesis without a claim (P-042, BB-03): "$ETH above $3,773 by Nov 4,
 * 2027". The key of `thesisSummary` and its values: ICU puts them in each language's order.
 */
export function betMessage(bet: ThesisBet, format: Formatter) {
  const values = {
    symbol: bet.symbol ?? '',
    price: bet.target ? thesisPrice(format, bet.target.price) : '',
    date: format.dateTime(new Date(bet.deadline), { dateStyle: 'medium' }),
  }
  const key =
    bet.symbol && bet.target ? (`bet.${bet.target.direction}` as const) : ('bet.none' as const)
  return [key, values] as const
}
