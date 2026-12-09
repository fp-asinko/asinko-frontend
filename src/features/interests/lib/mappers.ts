import type {
  RawAsset,
  RawCommunity,
  RawSuggestedCommunity,
  RawUserSummary,
} from '@/lib/api/contract'
import type { AssetRow, Group, Person, Suggestion } from '../interests.types'
import { communityPath, kindOf, mentionOf } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'

/** Up to 8, with or without a session: Suggested shows the ones that fit (specs/sidebar-fill SF-02). */
export const SUGGESTION_COUNT = { signedIn: 8, guest: 8 } as const

/** A community's mention: an asset's symbol from its name (specs/backend-answer-1020 BA-10). */
const communityHandle = (community: Pick<RawCommunity, 'slug' | 'name' | 'type'>) =>
  mentionOf(community).handle

/** Asset communities the viewer belongs to (one row each). */
export function memberAssetCommunities(communities: readonly RawCommunity[]) {
  return communities.filter((c) => c.type === 'SYSTEM_ASSET' && c.viewerMembership && c.assetId)
}

export function toAssetRow(
  asset: RawAsset,
  communitySlug: string,
  favorite = false,
  canFavorite = true,
): AssetRow {
  return {
    handle: `$${asset.symbol}`,
    symbol: asset.symbol,
    name: asset.name,
    changePct: asset.priceChangePct,
    price: asset.price,
    stale: asset.priceStale,
    priceUpdatedAt: asset.priceUpdatedAt,
    logoUrl: allowedImageUrl(asset.logoUrl ?? null),
    assetClass: asset.assetClass,
    communitySlug,
    path: communityPath('asset', asset.symbol),
    favorite,
    canFavorite,
  }
}

/** Favorites first, the rest in the order they came (specs/favorites FV-01). */
export function favoritesFirst<T extends { favorite: boolean }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => Number(b.favorite) - Number(a.favorite))
}

/**
 * A person the viewer follows (P-051, backend 2026-11-25): their favorite comes with them, and their
 * channel's slug is their username.
 */
export function toPerson(user: RawUserSummary): Person {
  return {
    handle: `@${user.username}`,
    path: communityPath('user', user.username),
    id: user.id,
    username: user.username,
    avatarUrl: allowedImageUrl(user.avatarUrl),
    accuracyRate: user.accuracyRate ?? null,
    channelSlug: user.username,
    favorite: user.isFavorite === true,
  }
}

/** A text that says something, or null: blanks are nothing (IR-01, IR-02). */
const text = (value: string | null | undefined) => value?.trim() || null

/** Non-asset communities the viewer belongs to, moderated ones first. */
export function toGroups(communities: readonly RawCommunity[]): Group[] {
  return (
    communities
      .filter(
        (c) => c.viewerMembership && c.type !== 'SYSTEM_ASSET' && c.type !== 'PERSONAL_CHANNEL',
      )
      .map((c) => ({
        handle: communityHandle(c),
        slug: c.slug,
        path: communityPath(kindOf(c.type), c.slug),
        name: c.name,
        description: text(c.description),
        topPostTitle: text(c.topPost?.title),
        memberCount: c.memberCount,
        avatarUrl: allowedImageUrl(c.avatarUrl),
        isModerator:
          c.viewerMembership === 'MODERATOR' || c.viewerMembership === 'PRINCIPAL_MODERATOR',
        favorite: c.viewerIsFavorite === true,
      }))
      // Favorites first (specs/favorites FV-01), then the ones the viewer moderates.
      .sort(
        (a, b) =>
          Number(b.favorite) - Number(a.favorite) || Number(b.isModerator) - Number(a.isModerator),
      )
  )
}

/** What Suggested reads of a community: GET /communities' or onboarding's (P-052). */
type SuggestedSource = Pick<
  RawSuggestedCommunity,
  'slug' | 'name' | 'type' | 'avatarUrl' | 'viewerMembership' | 'description' | 'memberCount'
> & { topPost?: RawSuggestedCommunity['topPost'] }

/**
 * The biggest communities the viewer is not in yet, as the backend orders them (P-052): none the
 * viewer is in, nor a personal channel.
 */
export function toSuggestions(
  communities: readonly SuggestedSource[],
  count: number = SUGGESTION_COUNT.signedIn,
): Suggestion[] {
  return communities
    .filter((c) => !c.viewerMembership && c.type !== 'PERSONAL_CHANNEL')
    .slice(0, count)
    .map((c) => ({
      handle: communityHandle(c),
      slug: c.slug,
      // An asset's page goes by its symbol, never its slug (/asset/XAU%2FUSD, not /asset/xauusd).
      path: mentionOf(c).path,
      name: c.name,
      memberCount: c.memberCount,
      description: text(c.description),
      topPostTitle: text(c.topPost?.title),
      avatarUrl: allowedImageUrl(c.avatarUrl),
    }))
}
