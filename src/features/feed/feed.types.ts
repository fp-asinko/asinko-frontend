// Domain types of the Home feed (specs/home/design.md § 5 and § 6). The UI only knows these, never
// the raw contract shapes.

import type { ThesisTicketData } from '@/lib/theses/ticket.types'
import type { CommunityKind } from '@/lib/communities/paths'

/** A person who wrote something, with an account that still exists. */
export type LiveAuthor = {
  deleted?: false
  username: string
  /** The profile: /user/{username} (specs/community-pages CP-21). */
  path: string
  /** How it is mentioned: @maria */
  handle: string
  /** Their visible name, when the backend sends it; the feeds do not yet (P-011). */
  displayName?: string | null
  avatarUrl: string | null
  accuracyRate: number | null
}

/**
 * Who wrote it deleted their account (P-076, specs/backend-answer-1230 BR-02): shown as "Deleted
 * account", without photo or link. Nothing of theirs reaches the page, not even the `del_…` name.
 */
export type DeletedAuthor = { deleted: true }

export type Author = LiveAuthor | DeletedAuthor

export type CommunityRef = {
  slug: string
  name: string
  /** $BTC for an asset community, #defi for a group. */
  handle: string
}

/** The community of a card (specs/community-first): the protagonist of its header. */
export type CardCommunity = CommunityRef & {
  /** Its page: /hub/{slug} or /asset/{SYMBOL} (specs/community-pages CP-14). */
  path: string
  avatarUrl: string | null
  /** Its page and its hover card: group or asset (or user, a personal channel). */
  kind: CommunityKind
  /** The personal channel of a user: no group to show nor to join. */
  personal: boolean
  /** null without a session: the join button shows and opens the account modal. */
  viewerIsMember: boolean | null
}

/**
 * Why Explore shows a card (specs/explore-v1): only the reasons the card does not tell by itself
 * (Q1). A community the viewer follows brought it, or it is popular in their country.
 */
export type FeedReason =
  | { type: 'similar'; community: { handle: string; path: string } }
  | { type: 'country'; countryCode: string }

export type PostMedia =
  /** `alt`: what the image shows, written by its author (imageAlt); null without one. */
  | { type: 'image'; url: string; alt: string | null }
  /** Only http(s) links; `domain` is shown so the text cannot disguise the destination. */
  | { type: 'link'; url: string; domain: string }

export type PostItem = {
  kind: 'post'
  id: string
  /** A thought (specs/thoughts): no title (""), its text as a quote, its own card and badge. */
  thought: boolean
  title: string
  /** Its page: /post/{id}/{slug} (specs/post-create-detail § 1). */
  path: string
  /** Markdown, with the resolved mentions turned into `asinko:` links (lib/mentions.ts). */
  body: string
  /** null for system posts. */
  author: Author | null
  /** null when the community could not be resolved. */
  community: CardCommunity | null
  media: PostMedia | null
  score: number
  viewerVote: 1 | -1 | null
  commentCount: number
  publishedAt: string
  edited: boolean
  deleted: boolean
  /** Its tag, beside the title (P-023, specs/drafts-tags DT-10); null without one. */
  tag: string | null
  /** The communities and assets its author tagged it with (P-018), as mentions with their page. */
  related: { handle: string; path: string }[]
  /** Why the Home's Explore shows it (specs/explore-v1); absent or null anywhere else. */
  reason?: FeedReason | null
}

export type PollOption = {
  id: string
  label: string
  /** null while the results are hidden from the viewer. */
  votes: number | null
  /** 0–1, null while hidden. */
  share: number | null
}

export type PollItem = {
  kind: 'poll'
  id: string
  question: string
  /**
   * Context under the question, Markdown with its mentions marked as a post's body (specs/poll-create
   * Q9, P-067); null without one.
   */
  description: string | null
  options: PollOption[]
  totalVotes: number | null
  viewerOptionId: string | null
  /** Whether the viewer can change a vote already cast. */
  allowVoteChange: boolean
  /** False when the results stay hidden until voting (ON_VOTE) or closing (ON_CLOSE). */
  resultsVisible: boolean
  /**
   * When its results show: always, once the viewer votes, or only when it closes (E03). Says why
   * they are hidden: "vote to see" is wrong for one that shows them only at the close.
   */
  resultsVisibility: 'ALWAYS' | 'ON_VOTE' | 'ON_CLOSE'
  isClosed: boolean
  closesAt: string | null
  /** Without deleted comments (P-006). */
  commentCount: number
  author: Author | null
  community: CardCommunity | null
  publishedAt: string
  /** Why the Home's Explore shows it (specs/explore-v1); absent or null anywhere else. */
  reason?: FeedReason | null
}

/** What changes in a poll after voting. */
export type PollResults = Pick<
  PollItem,
  'options' | 'totalVotes' | 'viewerOptionId' | 'resultsVisible'
>

/**
 * An ad where the backend puts it: in a feed, or after a comment (specs/ads). Only http(s) links,
 * with the real domain to show (AD-06).
 */
export type AdItem = {
  kind: 'ad'
  id: string
  advertiser: string
  logoUrl: string | null
  body: string | null
  url: string
  domain: string
  image: { src: string; width: number; height: number; alt: string } | null
}

/** A glossary term, the platform's own content, in the Home's feeds (specs/glossary). */
export type GlossaryItem = {
  kind: 'glossary'
  id: string
  term: string
  category: string
  definition: string
  example: string | null
}

/**
 * A thesis in a feed and on its page (specs/thesis-detail § 2). Its summary is the profile's
 * (components/organisms/thesis-summary); the rest is what the card and the page add.
 */
/**
 * A thesis of a feed or of its page (specs/thesis-detail § 2): what its ticket draws
 * (specs/thesis-ticket) and what the card adds around it.
 */
export type ThesisItem = ThesisTicketData & {
  kind: 'thesis'
  path: string
  /** null without one (P-042): the ticket is its title, and its bet its name (BB-03). */
  claim: string | null
  /** Markdown: whole only on its page; null without one (P-042). */
  reasoning: string | null
  author: Author | null
  community: CardCommunity | null
  score: number
  viewerVote: 1 | -1 | null
  argumentCount: { pro: number; contra: number }
  canCancel: boolean
  /** "Do you agree?" (specs/thesis-agree); null while the backend does not send it (AG-18). */
  agreement: ThesisAgreement | null
  publishedAt: string
  reason?: FeedReason | null
}

/** Who thinks a thesis will happen (specs/thesis-agree § 3). */
export type ThesisAgreement = {
  yes: number
  no: number
  viewerVote: 'yes' | 'no' | null
  /** false for its author and once closed: the result without buttons (AG-02, AG-07). */
  canVote: boolean
}

export type FeedItem = PostItem | PollItem | ThesisItem | AdItem | GlossaryItem

/** A comment of the card's preview (H-28): top level only, never deleted. */
export type CommentPreview = {
  id: string
  author: Author
  /** Markdown. Comments carry no entities, so mentions show as plain text. */
  body: string
  createdAt: string
}

export type FeedPage = {
  items: FeedItem[]
  nextCursor: string | null
  /** The filtered community (?community=), when there is one. */
  community: CommunityRef | null
  /** The page the impressions refer to (specs/explore-v1); null for an empty page or a profile. */
  requestId: string | null
}

/** A comment of a post's page, with its replies (specs/post-create-detail § 4). */
export type CommentNode = {
  id: string
  /** null when deleted: the comment stays only to hold its replies. */
  author: Author | null
  /** Markdown; empty when deleted. */
  body: string
  createdAt: string
  edited: boolean
  deleted: boolean
  score: number
  viewerVote: 1 | -1 | null
  replies: CommentNode[]
  /** The ad that goes right after it, before its replies (specs/ads AD-04). */
  ad?: AdItem
}

/** A person's comment on their profile, out of its thread (specs/backend-adoption BK-03). */
export type UserReply = {
  id: string
  /** Markdown, as a comment's. */
  body: string
  score: number
  createdAt: string
  edited: boolean
  /** Where it is: the post's (or poll's) title; a path only for a post, to the comment itself. */
  where: { title: string; path: string | null; community: CardCommunity | null }
}

/**
 * Where comments go and come from (specs/thesis-arguments § 2): a post, a poll (from its card), or
 * a thesis on one of its sides. The side comes from here, never from what someone writes.
 */
export type CommentTarget =
  { kind: 'post' | 'poll'; id: string } | { kind: 'thesis'; id: string; side: 'PRO' | 'CONTRA' }

/** An update of a thesis by its author (specs/thesis-arguments TA-09): what changed, and when. */
export type ThesisUpdate = { id: string; body: string; createdAt: string }
