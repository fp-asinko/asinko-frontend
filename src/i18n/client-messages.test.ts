// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import en from '../../messages/en.json'
import { CLIENT_NAMESPACES, pickClientMessages } from './client-messages'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : []
  })
}

describe('client messages (i18n.md § Server y Client Components)', () => {
  it('covers every namespace a Client Component uses', () => {
    const missing: string[] = []
    for (const file of sourceFiles(join(process.cwd(), 'src'))) {
      const code = readFileSync(file, 'utf8')
      if (!/^['"]use client['"]/m.test(code)) continue
      for (const [, namespace = ''] of code.matchAll(/useTranslations\(\s*'([^']*)'\s*\)/g)) {
        const covered = CLIENT_NAMESPACES.some(
          (allowed) => namespace === allowed || namespace.startsWith(`${allowed}.`),
        )
        if (!covered) missing.push(`${file}: ${namespace}`)
      }
      // A namespace-less useTranslations() would need every message on the client.
      if (/useTranslations\(\s*\)/.test(code)) missing.push(`${file}: (all)`)
    }
    expect(missing).toEqual([])
  })

  it('keeps only those namespaces, with their nesting', () => {
    const picked = pickClientMessages(en)
    expect(Object.keys(picked).sort()).toEqual([
      // The bar of "Do you agree?" (specs/thesis-agree AG-04).
      'agreeBar',
      'auth',
      'authGate',
      'comments',
      'common',
      'communities',
      'composer',
      // The form to create a group (specs/community-create).
      'createGroup',
      // The messages window (specs/direct-messages).
      'directMessages',
      'emoji',
      'errors',
      'featured',
      'feed',
      'join',
      'mentions',
      // The panel (specs/notifications-center).
      'notifications',
      // The count of joined groups (specs/onboarding OB-07).
      'onboarding',
      'postDetail',
      'preview',
      // The profile menu (specs/profile-menu).
      'profileMenu',
      // The investor quiz's runner (specs/investor-quiz).
      'quiz',
      'rightColumn',
      // The search's panel (specs/search).
      'search',
      // "Notify me at launch" (specs/season-tokens-banner).
      'seasonTokens',
      // Settings' account and preferences (specs/profile-menu).
      'settings',
      'share',
      'thesisSummary',
      'thesisTicket',
    ])
    expect(Object.keys(picked.feed as object).sort()).toEqual([
      'card',
      'comments',
      'loadMore',
      'poll',
      // Only "Load more" of a profile's replies (specs/backend-adoption): the list is the server's.
      'replies',
      // Only cancelling a thesis (specs/thesis-detail TD-13): its card and page are the server's.
      'thesis',
      // The feed's type menu (specs/feed-type-filter FT-04).
      'type',
      'vote',
    ])
    expect(Object.keys((picked.feed as Record<string, Record<string, unknown>>).replies!)).toEqual([
      'more',
    ])
    expect(Object.keys((picked.feed as Record<string, Record<string, unknown>>).thesis!)).toEqual([
      // "Do you agree?" on a thesis (specs/thesis-agree).
      'agree',
      'cancel',
      'updates',
    ])
    // Only the client part of the namespace: the page texts stay on the server.
    // (profile: the badge of the hover cards, specs/mention-preview).
    expect(Object.keys(picked.communities as object)).toEqual([
      'actions',
      'edit',
      // "Edit group" (specs/community-edit).
      'editGroup',
      'follows',
      'openTo',
      'profile',
      'theses',
      'widgets',
    ])
    expect(picked.errors).toEqual({ unexpected: en.errors.unexpected })
    // The order and the search of the comments; the rest of the post's page stays on the server.
    expect(Object.keys(picked.postDetail as object).sort()).toEqual(['search', 'sort'])
    // Recently viewed only: the rest of the right column is drawn on the server.
    expect(Object.keys(picked.rightColumn as object)).toEqual(['recent'])
    expect(picked).not.toHaveProperty('interests')
  })
})
