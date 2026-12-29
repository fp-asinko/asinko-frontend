// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { loadShareImage, SHARE_IMAGE_MAX_BYTES, sniffImage } from './remote-image'

const HOST = 'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/avatars/a.png'
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])
const GIF = new TextEncoder().encode('GIF89a....')
const WEBP = new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ')
const AVIF = new TextEncoder().encode('\0\0\0\x1cftypavif')
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')

const ok = (body: BodyInit) => vi.fn(async () => new Response(body))

describe('sniffImage (specs/share-cards SC-04)', () => {
  it('tells the formats a card can draw by their first bytes', () => {
    expect(sniffImage(PNG, false)).toBe('image/png')
    expect(sniffImage(JPEG, false)).toBe('image/jpeg')
    expect(sniffImage(GIF, false)).toBe('image/gif')
    expect(sniffImage(WEBP, false)).toBe('image/webp')
  })

  it('rejects AVIF, anything else, and an SVG that is not the site’s own', () => {
    expect(sniffImage(AVIF, false)).toBeNull()
    expect(sniffImage(new TextEncoder().encode('<html>'), false)).toBeNull()
    expect(sniffImage(SVG, false)).toBeNull()
    expect(sniffImage(SVG, true)).toBe('image/svg+xml')
  })
})

describe('loadShareImage (specs/share-cards SC-04)', () => {
  it('returns an allowed image as a data: URI', async () => {
    const fetcher = ok(PNG)
    const src = await loadShareImage(HOST, fetcher)
    expect(src).toBe(`data:image/png;base64,${Buffer.from(PNG).toString('base64')}`)
    expect(fetcher).toHaveBeenCalledWith(HOST, expect.objectContaining({ redirect: 'error' }))
  })

  it('never asks a host that is not allowed, nor without a URL', async () => {
    const fetcher = ok(PNG)
    expect(await loadShareImage('https://evil.example/a.png', fetcher)).toBeNull()
    expect(await loadShareImage('http://hqarefesoovfmibncivu.supabase.co/x', fetcher)).toBeNull()
    expect(await loadShareImage(null, fetcher)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('gives up on an error, a timeout, a format it cannot draw or a file too big', async () => {
    expect(
      await loadShareImage(
        HOST,
        vi.fn(async () => new Response('', { status: 404 })),
      ),
    ).toBe(null)
    expect(
      await loadShareImage(
        HOST,
        vi.fn(async () => {
          throw new DOMException('The operation timed out.', 'TimeoutError')
        }),
      ),
    ).toBeNull()
    expect(await loadShareImage(HOST, ok(AVIF))).toBeNull()
    expect(await loadShareImage(HOST, ok(SVG))).toBeNull()
    expect(await loadShareImage(HOST, ok(new Uint8Array(SHARE_IMAGE_MAX_BYTES + 1)))).toBeNull()
  })

  it('gives up on a response without a body', async () => {
    const empty = vi.fn(async () => ({ ok: true, body: null }) as unknown as Response)
    expect(await loadShareImage(HOST, empty)).toBeNull()
  })

  it('reads the site’s own files from public/, and nothing outside it', async () => {
    const fetcher = ok(PNG)
    expect(await loadShareImage('/mocks/chart-btc.svg', fetcher)).toMatch(
      /^data:image\/svg\+xml;base64,/,
    )
    expect(await loadShareImage('/mocks/missing.png', fetcher)).toBeNull()
    expect(await loadShareImage('/%2e%2e/package.json', fetcher)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })
})
