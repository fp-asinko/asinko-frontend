import type { RawThesis } from '@/lib/api/contract'
import { allowedImageUrl } from '@/lib/images'

/**
 * The logo of a thesis's asset (specs/thesis-ticket TK-04): the one the backend sends (P-041,
 * 2026-11-25), its community's avatar. None without an asset or a logo: the ticket draws the
 * initials.
 */
export function thesisAssetLogo(thesis: Pick<RawThesis, 'asset'>): string | null {
  return allowedImageUrl(thesis.asset?.logoUrl ?? null)
}
