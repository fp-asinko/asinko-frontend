import type { RawThesis } from '@/lib/api/contract'
import { communityPath } from '@/lib/communities/paths'
import { thesisAssetLogo } from './asset-logo'
import { presentedThesisState } from './state'
import type { ThesisTicketData } from './ticket.types'

const CONVICTION = { LOW: 1, MEDIUM: 2, HIGH: 3, EXTREME: 4 } as const

/**
 * What a thesis's ticket draws, from the backend's thesis (specs/thesis-ticket § 4): the same in a
 * feed, on its page and in a person's theses.
 */
export function toThesisTicket(thesis: RawThesis): ThesisTicketData {
  const resolved = thesis.state === 'CORRECT' || thesis.state === 'INCORRECT'
  return {
    id: thesis.id,
    asset: thesis.asset
      ? {
          symbol: thesis.asset.symbol,
          name: thesis.asset.name,
          path: communityPath('asset', thesis.asset.symbol),
          logoUrl: thesisAssetLogo(thesis),
        }
      : null,
    target:
      thesis.targetDirection && thesis.targetPrice !== null
        ? {
            direction: thesis.targetDirection.toLowerCase() as 'above' | 'below' | 'equals',
            price: thesis.targetPrice,
          }
        : null,
    // P-044: today's price, only when the backend sends it (specs/thesis-identity TI-06).
    current:
      typeof thesis.asset?.price === 'number'
        ? {
            price: thesis.asset.price,
            at: thesis.asset.priceUpdatedAt ?? null,
            stale: thesis.asset.priceStale ?? false,
          }
        : null,
    reference:
      thesis.referencePrice !== null
        ? { price: thesis.referencePrice, at: thesis.referencePriceAt }
        : null,
    deadline: thesis.deadline,
    // P-047: only an author's thesis has one (TN-05).
    number: thesis.creatorType === 'USER' ? (thesis.authorSequence ?? null) : null,
    conviction: CONVICTION[thesis.conviction],
    // Open past its deadline, it waits for its result (specs/thesis-resolution-vote RV-01).
    state: presentedThesisState(thesis.state, thesis.deadline),
    resolution:
      resolved && thesis.resolvedAt
        ? {
            price: thesis.resolutionPrice,
            at: thesis.resolvedAt,
            source: (thesis.resolutionSource?.toLowerCase() ?? null) as NonNullable<
              ThesisTicketData['resolution']
            >['source'],
          }
        : null,
    cancellation:
      thesis.state === 'CANCELLED' && thesis.cancelledAt
        ? { at: thesis.cancelledAt, reason: thesis.cancellationReason?.trim() || null }
        : null,
  }
}
