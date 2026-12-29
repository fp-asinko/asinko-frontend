// A message as text and links (specs/direct-messages DM-16, security.md § 1): never HTML. Only
// http(s) links are links, with their real host; anything else stays text.

export type MessageSegment =
  { kind: 'text'; text: string } | { kind: 'link'; text: string; href: string; host: string }

const URL_LIKE = /https?:\/\/[^\s<>"]+/gi
/** What usually closes a sentence, not a URL: "see https://x.com/a." */
const TRAILING = /[.,;:!?'")\]}]+$/

function linkOf(candidate: string): MessageSegment | null {
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return {
      kind: 'link',
      text: candidate,
      href: url.href,
      host: url.hostname.replace(/^www\./, ''),
    }
  } catch {
    return null
  }
}

export function splitLinks(body: string): MessageSegment[] {
  const segments: MessageSegment[] = []
  let text = ''
  let last = 0
  for (const match of body.matchAll(URL_LIKE)) {
    const start = match.index
    const raw = match[0]
    const trimmed = raw.replace(TRAILING, '')
    const link = trimmed ? linkOf(trimmed) : null
    text += body.slice(last, start)
    if (link) {
      if (text) segments.push({ kind: 'text', text })
      segments.push(link)
      text = raw.slice(trimmed.length)
    } else {
      text += raw
    }
    last = start + raw.length
  }
  text += body.slice(last)
  if (text) segments.push({ kind: 'text', text })
  return segments
}
