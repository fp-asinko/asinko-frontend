import type { ThesisBet } from '@/lib/theses/bet'
import type { ThesisTicketData } from '@/lib/theses/ticket.types'
// Domain types of the community, asset and profile pages (specs/community-pages § 3). The UI only
// knows these, never the raw contract shapes.

import type { AchievementCode } from '@/lib/api/contract'
import type { CommunityKind } from '@/lib/communities/paths'
import type { OpenTo } from './open-to.constants'
import type { ProfileLink } from '@/lib/profile-links'

export type { CommunityKind }

/** The profile part of a /user page (specs/community-pages § 12). */
export type ProfileDetails = {
  /** The user's id: their theses are asked by it (specs/profile-track-record). */
  id: string
  username: string
  /** P-011: null until the backend sends it; the title is then @username. */
  displayName: string | null
  badge: 'verified' | 'institutional' | null
  /** Part of the founding cohort: `FOUNDER` in the backend's `badges` (specs/founder-badge). */
  founder: boolean
  bio: string | null
  avatarUrl: string | null
  /** The presentation, as LinkedIn's (specs/profile-presentation, P-019, P-020): null if unset. */
  headline: string | null
  city: string | null
  /** ISO 3166-1 alpha-2; the name, in the page's language. */
  countryCode: string | null
  /** Up to five, only http(s), in the person's order. */
  links: ProfileLink[]
  /** What they are open to (P-026, specs/profile-showcase PS-10), in the list's order. */
  openTo: OpenTo[]
  /** Their own banner; null: the personal channel's, or the color of their identity. */
  bannerUrl: string | null
  /** False: a private profile, which only its owner can open (specs/onboarding OB3-04b). */
  isPublic: boolean
  followerCount: number
  followingCount: number
  accuracyRate: number | null
  /** The points of their reputation (specs/profile-aside PA-01). */
  points: number
  /** The track record (PT-02): theses resolved right, wrong, and cancelled. */
  correctCount: number
  incorrectCount: number
  cancelledCount: number
  currentStreak: number
  /** When they joined Asinko ("Member since", specs/mention-preview MP-05). */
  joinedAt: string
  /** The viewer is this user: no follow actions (CP-12). */
  isSelf: boolean
}

/** What "Edit profile" starts with (specs/profile-presentation PP-05): what the profile has now. */
export type EditableProfile = Pick<
  ProfileDetails,
  | 'username'
  | 'displayName'
  | 'headline'
  | 'countryCode'
  | 'city'
  | 'bio'
  | 'avatarUrl'
  | 'bannerUrl'
  | 'openTo'
  | 'isPublic'
> & { links: string[] }

/**
 * A field "Edit profile" can open on (PP-04: "Add a headline" goes to the headline), and each step
 * of "Complete your profile" (specs/profile-showcase PS-02).
 */
export type EditProfileField =
  'avatar' | 'banner' | 'headline' | 'bio' | 'location' | 'links' | 'openTo'

export type CommunityPage = {
  /** Where a post from this page goes (specs/post-create-detail PC-06). */
  id: string
  /** For the API only (join, members): an asset's is not its symbol (brk-b, 2026-10-20). */
  slug: string
  /** #macro, $BTC or @maria: the page title. */
  handle: string
  /** Its page: /hub/macro, /asset/BRK.B (the symbol, never the slug) or /user/maria. */
  path: string
  /** Its name as saved: what "Edit group" starts with (specs/community-edit). */
  name: string
  /** The display name, only when it says more than the handle (NVIDIA under $NVDA). */
  subtitle: string | null
  description: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  kind: CommunityKind
  memberCount: number
  /** When a person created it; null for the system's (assets, regions, categories). */
  createdAt: string | null
  rules: string | null
  /** Only http(s), with the real domain to show (security.md § 1). */
  mainUrl: { url: string; domain: string } | null
  viewerMembership: 'MEMBER' | 'MODERATOR' | 'PRINCIPAL_MODERATOR' | null
  viewerIsFavorite: boolean
}

/** An asset of the catalog without a community yet: its page (specs/backend-answer-1013 BA-09). */
export type AssetSummary = {
  symbol: string
  /** $TSLA */
  handle: string
  name: string
  logoUrl: string | null
  /** Its community's slug; null while it has none. */
  communitySlug: string | null
  /** Its price (P-003, specs/backend-adoption BK-05); null without one. */
  market: AssetMarket | null
}

/** An asset's market data, as its page shows it. */
export type AssetMarket = {
  price: number
  /** The day's change in percent (2.14 is +2.14 %); null without one. */
  changePct: number | null
  /** The last price known, older than 15 minutes (priceStale). */
  stale: boolean
  updatedAt: string | null
  /** USD, or null for a currency pair (EUR/USD), whose price has no currency of its own. */
  currency: 'USD' | null
}

/** The community part of a hover card (specs/mention-preview § 3): only what the card shows. */
export type PreviewCommunity = Pick<
  CommunityPage,
  | 'slug'
  | 'handle'
  | 'subtitle'
  | 'description'
  | 'avatarUrl'
  | 'bannerUrl'
  | 'kind'
  | 'memberCount'
  | 'createdAt'
  | 'viewerMembership'
>

/** A hover card: a group or an asset, or a person with their personal channel. */
export type Preview = { community: PreviewCommunity; profile: ProfileDetails | null }

/** A thesis of a person's "Theses" tab (specs/profile-track-record PT-07). */
/** A thesis in a person's Theses tab (specs/thesis-ticket Q5): its ticket and its claim. */
/** `claim` null without one (P-042): its bet says it (BB-03). */
export type ThesisItem = ThesisTicketData & { claim: string | null; publishedAt: string }

export type ThesesPage = { items: ThesisItem[]; nextCursor: string | null }

/** Which list of a person (specs/follow-lists). */
export type FollowKind = 'followers' | 'following'

/** Which list of people: a person's (specs/follow-lists) or a community's (specs/community-members). */
export type PeopleList = FollowKind | 'members'

/** Where a list of people comes from: a person's id, or a community's slug. */
export type PeopleSource = { list: FollowKind; userId: string } | { list: 'members'; slug: string }

/** A person in a followers or following list (FL-02, FL-05). */
export type FollowItem = {
  username: string
  /** Shown first, with the @username beside it (2026-10-20). */
  displayName: string | null
  /** Their page: /user/maria. */
  path: string
  avatarUrl: string | null
  accuracyRate: number | null
  /** Whether the viewer follows them (P-017); null without a session, or for oneself. */
  followed: boolean | null
  /** The viewer themself: no button. */
  isSelf: boolean
}

/** Where a featured item belongs (specs/profile-showcase PS-05): its community, as a mention. */
type FeaturedCommunity = { handle: string; path: string }

/** A post or a thesis a person put at the front of their profile (P-025, PS-05): a small card. */
export type FeaturedItem =
  | {
      kind: 'post'
      id: string
      title: string
      path: string
      community: FeaturedCommunity
      score: number
      commentCount: number
    }
  | {
      /** A poll has no page yet: its card leads to the profile's posts. */
      kind: 'poll'
      id: string
      title: string
      community: FeaturedCommunity
      commentCount: number
    }
  | {
      kind: 'thesis'
      id: string
      /** null without one (P-042): `bet` says it in words (BB-03). */
      claim: string | null
      bet: ThesisBet
      state: ThesisItem['state']
      community: FeaturedCommunity
    }

/** The four groups of the catalog (specs/profile-achievements AC-01). */
export type AchievementGroup = 'theses' | 'community' | 'tenure' | 'profile'

/** An achievement (P-030): earned (`earnedAt`) or, on your own profile, missing. */
export type Achievement = {
  code: AchievementCode
  group: AchievementGroup
  earnedAt: string | null
  /** The anniversary's years. */
  level: number | null
  progress: { current: number; target: number } | null
}

/** A community or asset where a person published lately (P-027, specs/profile-aside PA-05). */
export type ActiveCommunity = {
  /** $GGAL, #macro or @maria. */
  handle: string
  path: string
  avatarUrl: string | null
  /** The stable key of its color: its slug. */
  colorKey: string
  kind: CommunityKind
  postCount: number
}

/** A link a moderator wrote (specs/community-widgets CW-07): a page of the site, or http(s). */
export type WidgetLink = {
  /** Used as is: a path of the site (/hub/defi) or an http(s) URL. */
  url: string
  external: boolean
  /** The real host of an external link (security.md § 1); null for a page of the site. */
  host: string | null
}

/** A community in a "Communities" widget (CW-06), with what its row and "Join" need. */
export type WidgetCommunity = {
  id: string
  slug: string
  handle: string
  name: string
  path: string
  kind: CommunityKind
  avatarUrl: string | null
  memberCount: number
  /** null without a session: "Join" asks to sign in. */
  viewerIsMember: boolean | null
}

/** A widget of a group's right column (P-028, CW-06), as the UI shows and edits it. */
export type CommunityWidget = { id: string; title: string } & (
  | { type: 'TEXT'; body: string }
  | { type: 'RULES'; rules: { title: string; description: string }[] }
  | { type: 'BUTTONS'; buttons: { label: string; link: WidgetLink }[] }
  | { type: 'COMMUNITIES'; communities: WidgetCommunity[] }
  | { type: 'IMAGES'; images: { src: string; alt: string; link: WidgetLink | null }[] }
  | {
      type: 'CALENDAR'
      events: {
        title: string
        startsAt: string
        endsAt: string | null
        allDay: boolean
        location: string | null
        link: WidgetLink | null
      }[]
    }
)

/** A group's widgets and their last save (`null` before the first), sent back as `ifUpdatedAt`. */
export type WidgetList = { updatedAt: string | null; widgets: CommunityWidget[] }

/** What "Edit group" starts with (specs/community-edit § 3): only what the window shows. */
export type EditableGroup = {
  /** For its images' upload (P-029). */
  id: string
  slug: string
  handle: string
  name: string
  description: string | null
  rules: string | null
  /** The link as saved, to edit it. */
  mainUrl: string | null
  avatarUrl: string | null
  bannerUrl: string | null
}

/** A field "Edit group" can open on: each step of "Get your group started" (CE-07). */
export type EditGroupField = 'images' | 'name' | 'description' | 'rules' | 'mainUrl'
