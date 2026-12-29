/**
 * Where a post can go from the share window (specs/share-menu SM-03), in its order: Reddit after X
 * (specs/share-cards SC-19). Discord has no share page: its link is pasted (SC-20).
 */
export const SHARE_TARGETS = ['x', 'reddit', 'whatsapp', 'telegram', 'email'] as const

export type ShareTarget = (typeof SHARE_TARGETS)[number]

/** What the share window shares: its title says it (specs/share-menu SM-09). */
export type ShareKind = 'post' | 'thesis' | 'group' | 'asset' | 'profile' | 'comment'

/**
 * Each network's own share page, with the link and the title: no script of theirs is loaded
 * (SM-03). Email opens the mail app.
 */
export function shareTargetUrl(target: ShareTarget, url: string, title: string): string {
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)
  switch (target) {
    case 'x':
      return `https://x.com/intent/post?url=${u}&text=${t}`
    case 'reddit':
      return `https://www.reddit.com/submit?url=${u}&title=${t}`
    case 'whatsapp':
      return `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`
    case 'telegram':
      return `https://t.me/share/url?url=${u}&text=${t}`
    case 'email':
      return `mailto:?subject=${t}&body=${u}`
  }
}
