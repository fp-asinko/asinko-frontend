import { fold } from '@/lib/text/fold'

export type LegalSection = { id: string; title: string }

export type LegalParts = {
  /** The document's title, the text's `#` line. */
  title: string
  /** "Effective date: …", the line after it, with the date already in place. */
  dateLine: string
  /** The rest of the text: an introduction, if it has one, and its sections. */
  body: string
}

const HEAD = /^# (.+)\n\n(Effective date: .+)\n(?:\n|$)/

/**
 * The text's first two lines as the page's header, and the rest (specs/legal-pages-polish DLP-2).
 * The five texts start so (legal-content.test.ts): one that does not is a bug of ours, and throws.
 */
export function splitLegal(markdown: string): LegalParts {
  const match = HEAD.exec(markdown)
  if (!match) throw new Error('A legal text must start with its title and its effective date')
  return { title: match[1]!, dateLine: match[2]!, body: markdown.slice(match[0].length) }
}

/**
 * A stable id from a section's title, for its anchor (LP-09): without its number, lower case,
 * without accents, and a dash for anything that is not a letter or a number.
 * "9. Your rights" → "your-rights".
 */
export function sectionId(title: string): string {
  return fold(title.replace(/^\d+\.\s*/, ''))
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

/** The `##` sections of a text, in order, for the index (LP-08). */
export function legalSections(body: string): LegalSection[] {
  return [...body.matchAll(/^## (.+)$/gm)].map(([, title]) => ({
    id: sectionId(title!),
    title: title!,
  }))
}
