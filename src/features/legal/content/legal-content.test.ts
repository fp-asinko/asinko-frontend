// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LEGAL_SLUGS } from '../lib/legal-pages'
import { legalSections, splitLegal } from '../lib/legal-sections'
import { LEGAL_CONTENT } from './legal-content'

describe('the legal texts (specs/launch-0104 design.md § 1.2)', () => {
  it.each(LEGAL_SLUGS)(
    '%s is the same as its .md: run pnpm legal:import after changing one',
    (slug) => {
      const file = readFileSync(join(__dirname, `${slug}.md`), 'utf8')
      expect(LEGAL_CONTENT[slug]).toBe(file)
    },
  )

  it.each(LEGAL_SLUGS)(
    '%s starts with its title, the page’s only H1, without skipping levels',
    (slug) => {
      const headings = LEGAL_CONTENT[slug]
        .split('\n')
        .filter((line) => /^#{1,6} /.test(line))
        .map((line) => line.indexOf(' '))
      expect(headings[0]).toBe(1)
      expect(headings.filter((level) => level === 1)).toHaveLength(1)
      for (let i = 1; i < headings.length; i++) {
        expect(headings[i]! - headings[i - 1]!).toBeLessThanOrEqual(1)
      }
    },
  )

  it.each(LEGAL_SLUGS)(
    '%s starts with its title and date, and its sections have different anchors (specs/legal-pages-polish DLP-2)',
    (slug) => {
      const ids = legalSections(splitLegal(LEGAL_CONTENT[slug]).body).map(({ id }) => id)
      expect(ids.length).toBeGreaterThan(0)
      expect(new Set(ids).size).toBe(ids.length)
    },
  )
})
