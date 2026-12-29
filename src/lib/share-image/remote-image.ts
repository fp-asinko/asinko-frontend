import 'server-only'
import { readFile } from 'node:fs/promises'
import { join, normalize, sep } from 'node:path'
import { allowedImageUrl } from '@/lib/images'

/** How long and how big a user's image may be for a share card (specs/share-cards SC-04). */
export const SHARE_IMAGE_TIMEOUT_MS = 3000
export const SHARE_IMAGE_MAX_BYTES = 5 * 1024 * 1024

const PUBLIC_DIR = join(process.cwd(), 'public')

type Sniffed = 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp' | 'image/svg+xml'

/**
 * What the bytes are, by their first ones: never by the server's Content-Type. The formats
 * ImageResponse draws (it rejects AVIF); SVG only from the site's own folder (security.md § 6).
 */
export function sniffImage(bytes: Uint8Array, ownFile: boolean): Sniffed | null {
  const at = (i: number) => bytes[i] ?? -1
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (at(0) === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg'
  if (ascii(0, 4) === 'GIF8') return 'image/gif'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (ownFile && /^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(ascii(0, 256))) return 'image/svg+xml'
  return null
}

const toDataUri = (type: Sniffed, bytes: Uint8Array) =>
  `data:${type};base64,${Buffer.from(bytes).toString('base64')}`

/** A file of public/ by its site path (the mocks' images), never outside that folder. */
async function readOwnFile(path: string): Promise<Uint8Array | null> {
  const file = normalize(join(PUBLIC_DIR, decodeURIComponent(path.split(/[?#]/)[0]!)))
  if (!file.startsWith(PUBLIC_DIR + sep)) return null
  const bytes = await readFile(file).catch(() => null)
  return bytes && bytes.byteLength <= SHARE_IMAGE_MAX_BYTES ? new Uint8Array(bytes) : null
}

/** The body, read in parts, or null past the limit: a lying Content-Length does not matter. */
async function readCapped(response: Response): Promise<Uint8Array | null> {
  if (!response.body) return null
  const reader = response.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > SHARE_IMAGE_MAX_BYTES) {
      await reader.cancel()
      return null
    }
    parts.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.byteLength
  }
  return bytes
}

/**
 * A user's image (a photo, a banner, a post's image, an asset's logo) as a data: URI for a share
 * card, or null (specs/share-cards SC-04). Only the allowed hosts and the site's own files, within
 * a time and a size, and only a format the card can draw. Never throws: without it, the card draws
 * the initials or the identity gradient, as the app does.
 */
export async function loadShareImage(
  url: string | null,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const allowed = allowedImageUrl(url)
  if (!allowed) return null
  try {
    if (allowed.startsWith('/')) {
      const bytes = await readOwnFile(allowed)
      const type = bytes && sniffImage(bytes, true)
      return bytes && type ? toDataUri(type, bytes) : null
    }
    const response = await fetcher(allowed, {
      signal: AbortSignal.timeout(SHARE_IMAGE_TIMEOUT_MS),
      redirect: 'error',
    })
    if (!response.ok) return null
    const bytes = await readCapped(response)
    const type = bytes && sniffImage(bytes, false)
    return bytes && type ? toDataUri(type, bytes) : null
  } catch {
    // A slow or unreachable storage only costs the card its picture: nothing to report per image.
    return null
  }
}
