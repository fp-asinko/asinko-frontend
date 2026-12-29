import type { Metadata } from 'next'
import { SHARE_COLORS } from './colors'
import { SHARE_CONTENT_TYPE, SHARE_SIZE } from './share-size'

/**
 * The share image of a page that sets its own openGraph (specs/share-preview SP-01, SP-04): Next
 * replaces the layout's openGraph whole, so an image from a parent segment would be lost. `path`
 * is the image route: /en/opengraph-image/brand, /en/post/{id}/opengraph-image/card.
 */
export function shareImage(
  path: string,
  alt: string,
): { openGraph: Pick<NonNullable<Metadata['openGraph']>, 'images'>; twitter: Metadata['twitter'] } {
  const image = { url: path, alt, type: SHARE_CONTENT_TYPE, ...SHARE_SIZE }
  return {
    openGraph: { images: [image] },
    twitter: { card: 'summary_large_image', images: [image] },
  }
}

/** The brand's image of a language (SP-04). */
export const brandImagePath = (locale: string) => `/${locale}/opengraph-image/brand`

/** A post's own image, without the locale (SP-01): what the share window shows (specs/share-menu). */
export const postImageRoute = (id: string) => `/post/${id}/opengraph-image/card`

/** A post's own image in a language (SP-01). */
export const postImagePath = (locale: string, id: string) => `/${locale}${postImageRoute(id)}`

/** A thesis's own image, without the locale (specs/thesis-detail TD-11): the share window's. */
export const thesisImageRoute = (id: string) => `/thesis/${id}/opengraph-image/card`

/** A thesis's own image in a language (specs/thesis-detail TD-11). */
export const thesisImagePath = (locale: string, id: string) => `/${locale}${thesisImageRoute(id)}`

/** A poll's own image, without the locale (specs/poll-create PL-20): the share window's. */
export const pollImageRoute = (id: string) => `/poll/${id}/opengraph-image/card`

/** A poll's own image in a language (specs/poll-create PL-20). */
export const pollImagePath = (locale: string, id: string) => `/${locale}${pollImageRoute(id)}`

/**
 * The image of a profile, group or asset page, without the locale (specs/share-cards SC-14, SC-17,
 * SC-18): its path as the page has it (/user/maria, /hub/macro, /asset/BRK.B).
 */
export const pageImageRoute = (path: string) => `${path}/opengraph-image/card`

/** A profile's, group's or asset's image in a language. */
export const pageImagePath = (locale: string, path: string) => `/${locale}${pageImageRoute(path)}`

/** The color Discord paints its card's edge with (specs/share-cards SC-07): the logo's dot. */
export const SHARE_THEME = SHARE_COLORS.brandDot

/** Discord's link-preview bot, by its user agent. */
export function isDiscordBot(userAgent: string | null): boolean {
  return !!userAgent && /\bDiscordbot\//i.test(userAgent)
}
