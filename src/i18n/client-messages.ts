import type { AbstractIntlMessages } from 'next-intl'

/**
 * Namespaces the Client Components use (i18n.md § Server y Client Components: the browser gets
 * only what it needs). `client-messages.test.ts` scans every 'use client' file and fails if one
 * uses a namespace missing here.
 */
export const CLIENT_NAMESPACES = [
  'agreeBar',
  'auth',
  'authGate',
  'common',
  'comments',
  'composer',
  'createGroup',
  'communities.actions',
  'communities.edit',
  'communities.editGroup',
  'communities.follows',
  'communities.openTo',
  'communities.profile',
  'communities.theses.more',
  'communities.widgets',
  // The messages window (specs/direct-messages).
  'directMessages',
  'emoji',
  'errors.unexpected',
  'featured',
  'feed.card',
  'feed.comments',
  'feed.loadMore',
  'feed.poll',
  'feed.replies.more',
  'feed.thesis.agree',
  'feed.thesis.cancel',
  'feed.thesis.updates',
  'feed.type',
  'feed.vote',
  'join',
  'mentions',
  'notifications',
  // The onboarding's steps in the account modal (specs/onboarding R2-3).
  'onboarding',
  'postDetail.search',
  'postDetail.sort',
  'preview',
  'rightColumn.recent',
  'profileMenu',
  // The investor quiz's runner (specs/investor-quiz).
  'quiz',
  'search',
  // "Notify me at launch" (specs/season-tokens-banner).
  'seasonTokens',
  'settings',
  'share',
  // The ticket in the thesis's confirmation (specs/thesis-create TC-11).
  'thesisSummary',
  'thesisTicket',
] as const

/** The subset of `messages` under CLIENT_NAMESPACES, keeping their nesting. */
export function pickClientMessages(messages: AbstractIntlMessages): AbstractIntlMessages {
  const picked: AbstractIntlMessages = {}
  for (const namespace of CLIENT_NAMESPACES) {
    const path = namespace.split('.')
    let source: unknown = messages
    let target = picked
    path.forEach((part, index) => {
      source = (source as Record<string, unknown> | undefined)?.[part]
      if (source === undefined) return
      if (index === path.length - 1) target[part] = source as AbstractIntlMessages
      else target = (target[part] ??= {}) as AbstractIntlMessages
    })
  }
  return picked
}
