import { LEGAL_SLUGS, LEGAL_TITLES, legalPath, type LegalSlug } from './legal-pages'

/** A Markdown link, kept whole so a name inside it is not linked twice. */
const LINK = /\[[^\]]*\]\([^)]*\)/g

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Each other page's name in the text, as a link to it (specs/launch-0104 LA-04, design.md § 1.4):
 * "our Privacy Policy" goes to /privacy. Never in a heading nor inside an existing link, and never
 * the page to itself. The path has no locale: the page's Markdown adds the URL's.
 */
export function linkLegalMentions(markdown: string, current: LegalSlug): string {
  const others = LEGAL_SLUGS.filter((slug) => slug !== current)
  const names = new RegExp(
    `\\b(${others.map((slug) => escape(LEGAL_TITLES[slug])).join('|')})\\b`,
    'g',
  )
  const slugOf = new Map(others.map((slug) => [LEGAL_TITLES[slug], slug]))

  const linkIn = (text: string) =>
    text.replace(names, (name) => `[${name}](${legalPath(slugOf.get(name)!)})`)

  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s{0,3}#/.test(line)) return line
      // Outside the links already there: the text between them only.
      let out = ''
      let last = 0
      for (const match of line.matchAll(LINK)) {
        out += linkIn(line.slice(last, match.index)) + match[0]
        last = match.index + match[0].length
      }
      return out + linkIn(line.slice(last))
    })
    .join('\n')
}
