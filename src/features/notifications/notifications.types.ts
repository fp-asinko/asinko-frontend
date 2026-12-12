/** What happened: each has its icon and its text (specs/notifications-center NC-06). */
export type NotificationKind =
  | 'reply'
  | 'mention'
  | 'mentionComment'
  | 'mentionThesis'
  | 'thesisUpdate'
  | 'thesisCorrect'
  | 'thesisIncorrect'
  | 'thesisDisputed'
  | 'thesisCancelled'
  | 'priceAlert'
  | 'newFollower'
  | 'milestone'
  | 'followedThesisCorrect'
  | 'followedThesisIncorrect'
  | 'followedThesisDisputed'
  | 'followedThesisCancelled'

export type NotificationItem = {
  id: string
  kind: NotificationKind
  /** Who did it last; null when nobody did (a thesis resolved, a price alert, a milestone). */
  actor: { username: string; avatarUrl: string | null } | null
  /** The others who did the same, newest first, after `actor`: at most two names (A2). */
  others: string[]
  /** How many events it groups: 1 when it does not (A2). */
  count: number
  /** The thesis's asset or the alert's, without "$", when it is known. */
  symbol: string | null
  /** The alert's price. */
  price: number | null
  /** CONTENT_MILESTONE: which step, of what and on what. */
  milestone: {
    threshold: number
    metric: 'upvotes' | 'pollVotes'
    on: 'post' | 'poll' | 'thesis' | 'comment'
  } | null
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
  'thesisUpdate',
  'thesisResolved',
  'followedThesis',
  'priceAlert',
] as const

export type PreferenceType = (typeof PREFERENCE_TYPES)[number]

/** Whether each type shows in the app: only that channel for now (Q1, email with MVP-147). */
export type Preferences = Record<PreferenceType, boolean>
