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

export type NotificationItem = {
  id: string
  kind: NotificationKind
  /** Who did it; null when nobody did (a thesis resolved, a price alert). */
  actor: { username: string; avatarUrl: string | null } | null
  /** The thesis's asset or the alert's, without "$", when it is known. */
  symbol: string | null
  /** The alert's price. */
  price: number | null
  /** What they wrote, or the title of where it is: only with P-056. */
  detail: string | null
  /** Where it leads; null in a poll, which has no page (Q5). */
  href: string | null
  read: boolean
  createdAt: string
}

export type NotificationPage = { items: NotificationItem[]; nextCursor: string | null }

export type NotificationFilter = 'all' | 'unread'
