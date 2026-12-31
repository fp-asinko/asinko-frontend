/** What happened: each has its icon and its text (specs/notifications-center NC-06). */
export type NotificationKind =
  | 'reply'
  | 'mention'
  | 'mentionComment'
  | 'mentionThesis'
  | 'thesisCorrect'
  | 'thesisIncorrect'
  | 'thesisDisputed'
  | 'thesisCancelled'
  | 'priceAlert'
  | 'newFollower'
  | 'milestone'
  | 'thesisVote'
  | 'groupOwnership'

export type NotificationItem = {
  id: string
  kind: NotificationKind
  /**
   * Who did it last; null when nobody did (a thesis resolved, a price alert, a milestone, votes).
   * A deleted account is not named (P-076, specs/backend-answer-1230 BR-04).
   */
  actor: { deleted?: false; username: string; avatarUrl: string | null } | { deleted: true } | null
  /** The others who did the same, newest first, after `actor`: at most two names (A2). */
  others: string[]
  /** How many events it groups: 1 when it does not (A2). */
  count: number
  /** The thesis's asset or the alert's, without "$", when it is known. */
  symbol: string | null
  /** The alert's price. */
  price: number | null
  /** CONTENT_MILESTONE and THESIS_VOTE: which step, of what and on what. */
  milestone: {
    threshold: number
    metric: 'upvotes' | 'pollVotes' | 'votes'
    on: 'post' | 'poll' | 'thesis' | 'comment'
  } | null
  /** GROUP_OWNERSHIP_RECEIVED: the group that passed to you (BR-07). */
  communityName: string | null
  /** What they wrote, or the title of where it is. */
  detail: string | null
  /** Where it leads; null in a poll, which has no page (Q5), or once its content was deleted. */
  href: string | null
  read: boolean
  /** When it last happened: its place in the list (specs/backend-answer-1210 Q5). */
  at: string
}

export type NotificationPage = { items: NotificationItem[]; nextCursor: string | null }

export type NotificationFilter = 'all' | 'unread'

/** The types one can turn off, in the panel's order (specs/notification-settings NS-02). */
export const PREFERENCE_TYPES = [
  'reply',
  'mention',
  'newFollower',
  'milestone',
  'thesisResolved',
  'thesisVote',
  'priceAlert',
  'groupOwnership',
] as const

export type PreferenceType = (typeof PREFERENCE_TYPES)[number]

/**
 * Whether each type shows in the app: only that channel for now (Q1, email with MVP-147). Only the
 * types the backend sends and the front can name (specs/backend-answer-1215 Q2, BA-09).
 */
export type Preferences = Partial<Record<PreferenceType, boolean>>
