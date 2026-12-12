/** What the UI knows of a search's results (specs/search design § 3): never the raw response. */

export type AssetHit = {
  kind: 'asset'
  symbol: string
  /** MIC; null for crypto. Tells markets apart when a symbol is ambiguous (SR-19). */
  exchange: string | null
  name: string
  logoUrl: string | null
  price: number | null
  priceChangePct: number | null
  /** Its page: /asset/{symbol}. */
  href: string
}

export type GroupHit = {
  kind: 'group'
  slug: string
  name: string
  avatarUrl: string | null
  memberCount: number
  /**
   * Plain text, trimmed (P-064, proposal); null when the group has none or the backend does not
   * send it yet (specs/search-groups R-04).
   */
  description: string | null
  /** For the avatar's identity color: the slug (design-system.md). */
  colorKey: string
  href: string
  /**
   * The viewer's membership (P-060, proposal): null when not a member, undefined when the backend
   * does not say. Only a known non-member gets "Join" (specs/search SR-18).
   */
  viewerMembership?: 'MEMBER' | 'MODERATOR' | 'PRINCIPAL_MODERATOR' | null
}

export type UserHit = {
  kind: 'user'
  username: string
  /** null when it says the same as the username. */
  displayName: string | null
  avatarUrl: string | null
  /** 0 to 1; null without resolved theses. */
  accuracyRate: number | null
  href: string
}

export type Hit = AssetHit | GroupHit | UserHit

export type SearchHits = { assets: AssetHit[]; groups: GroupHit[]; users: UserHit[] }

/** A page of one tab: the other lists empty. */
export type HitsPage = SearchHits & { nextCursor: string | null }

/** The Todo tab: three of each, and the content as the backend sent it, for the feed to draw. */
export type SearchAll = SearchHits & { content: unknown[] }

/** An asset's results (SR-19): found, ambiguous without a market, or missing. */
export type AssetLookup =
  | { kind: 'found'; asset: AssetHit; id: string }
  | { kind: 'ambiguous'; markets: AssetHit[] }
  | { kind: 'missing' }
