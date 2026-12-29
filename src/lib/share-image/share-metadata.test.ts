// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  brandImagePath,
  isDiscordBot,
  pageImagePath,
  pageImageRoute,
  postImagePath,
  SHARE_THEME,
  shareImage,
} from './share-metadata'

describe('shareImage (specs/share-preview SP-01, SP-04, SP-05)', () => {
  it('names the image for Open Graph and the large card on X, with its size and alt', () => {
    const image = shareImage(postImagePath('es', 'p1'), 'The Fed cuts')
    const expected = {
      url: '/es/post/p1/opengraph-image/card',
      alt: 'The Fed cuts',
      type: 'image/png',
      width: 1200,
      height: 630,
    }
    expect(image.openGraph.images).toEqual([expected])
    expect(image.twitter).toEqual({ card: 'summary_large_image', images: [expected] })
  })

  it("points to the brand's image of a language", () => {
    expect(brandImagePath('pt')).toBe('/pt/opengraph-image/brand')
  })
})

describe('page images (specs/share-cards SC-14, SC-17, SC-18)', () => {
  it('hang from the page’s own path', () => {
    expect(pageImageRoute('/user/maria')).toBe('/user/maria/opengraph-image/card')
    expect(pageImagePath('es', '/hub/macro')).toBe('/es/hub/macro/opengraph-image/card')
  })
})

describe('isDiscordBot (specs/share-cards SC-07)', () => {
  it('tells Discord’s bot, and nobody else, so a browser never tints its bars', () => {
    expect(isDiscordBot('Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)')).toBe(
      true,
    )
    expect(isDiscordBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1')).toBe(false)
    expect(isDiscordBot('WhatsApp/2.23.20.0')).toBe(false)
    expect(isDiscordBot(null)).toBe(false)
    expect(SHARE_THEME).toMatch(/^#[0-9a-f]{6}$/)
  })
})
