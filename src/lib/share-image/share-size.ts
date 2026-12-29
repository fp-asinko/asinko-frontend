/** The size every network reads well: 1.91:1 (specs/share-preview SP-01). */
export const SHARE_SIZE = { width: 1200, height: 630 } as const

export const SHARE_CONTENT_TYPE = 'image/png'

/**
 * How long a share image may be kept (specs/share-cards § 6): the apps ask for it more than once
 * and it changes little. An hour fresh, a day while it is drawn again.
 */
export const SHARE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
} as const
