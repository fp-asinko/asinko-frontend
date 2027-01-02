// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { LEGAL_CONTENT } from '../content/legal-content'
import { LEGAL_SLUGS, LEGAL_TITLES } from './legal-pages'
import { legalSections, sectionId, splitLegal } from './legal-sections'

describe('splitLegal (specs/legal-pages-polish DLP-2)', () => {
  it.each(LEGAL_SLUGS)('splits %s into its title, its date line and the rest', (slug) => {
    const { title, dateLine, body } = splitLegal(LEGAL_CONTENT[slug])
    expect(title).toBe(LEGAL_TITLES[slug])
    expect(dateLine).toBe('Effective date: [date of publication]')
    // An introduction may come before the first section (the cookie policy, the risk disclosure).
    expect(body).toMatch(/^## /m)
    expect(body).not.toMatch(/^# /m)
  })

  it('keeps the date already put in place (LP-04)', () => {
    const { dateLine } = splitLegal('# Terms\n\nEffective date: January 4, 2027\n\n## 1. One\n')
    expect(dateLine).toBe('Effective date: January 4, 2027')
  })

  it('throws on a text without its header: a bug of ours', () => {
    expect(() => splitLegal('## 1. One\n\nText')).toThrow()
    expect(() => splitLegal('# Terms\n\n## 1. One\n')).toThrow()
  })
})

describe('sectionId (LP-09)', () => {
  it('drops the number and dashes the rest', () => {
    expect(sectionId('9. Your rights')).toBe('your-rights')
    expect(sectionId('14. Disclaimers and liability')).toBe('disclaimers-and-liability')
    expect(sectionId('What these rules are for')).toBe('what-these-rules-are-for')
  })

  it('drops accents and punctuation at the edges', () => {
    expect(sectionId('3. Términos, y “más”!')).toBe('terminos-y-mas')
  })
})

describe('legalSections (LP-08)', () => {
  it('lists the ## sections in order, not the ### ones', () => {
    expect(legalSections('## 1. One\n\nText\n\n### A sub\n\n## 2. Two words\n')).toEqual([
      { id: 'one', title: '1. One' },
      { id: 'two-words', title: '2. Two words' },
    ])
  })

  it('lists the 14 sections of the privacy policy', () => {
    const sections = legalSections(splitLegal(LEGAL_CONTENT.privacy).body)
    expect(sections).toHaveLength(14)
    expect(sections[8]).toEqual({ id: 'your-rights', title: '9. Your rights' })
  })
})
