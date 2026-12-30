import { describe, expect, it } from 'vitest'
import { linkLegalMentions } from './legal-links'

describe('linkLegalMentions (specs/launch-0104 LA-04)', () => {
  it('links each other page by its name', () => {
    expect(
      linkLegalMentions(
        'Read our Privacy Policy, our Community Rules, our Cookie Policy and our Risk Disclosure.',
        'terms',
      ),
    ).toBe(
      'Read our [Privacy Policy](/privacy), our [Community Rules](/rules), our [Cookie Policy](/cookies) and our [Risk Disclosure](/risk).',
    )
    expect(linkLegalMentions('See the Terms of Use.', 'privacy')).toBe(
      'See the [Terms of Use](/terms).',
    )
  })

  it('never links the page to itself', () => {
    expect(linkLegalMentions('These Terms of Use apply.', 'terms')).toBe(
      'These Terms of Use apply.',
    )
  })

  it('leaves headings and the links already there as they are', () => {
    const text = [
      '# Privacy Policy',
      '## How the Terms of Use apply',
      'Read the [Terms of Use](/terms) and write to [info](mailto:info@asinko.com) about the Terms of Use.',
    ].join('\n')
    expect(linkLegalMentions(text, 'privacy')).toBe(
      [
        '# Privacy Policy',
        '## How the Terms of Use apply',
        'Read the [Terms of Use](/terms) and write to [info](mailto:info@asinko.com) about the [Terms of Use](/terms).',
      ].join('\n'),
    )
  })

  it('only takes the whole name', () => {
    expect(linkLegalMentions('Privacy Policyholders', 'terms')).toBe('Privacy Policyholders')
  })
})
