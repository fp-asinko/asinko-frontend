// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { splitLinks } from './split-links'

describe('splitLinks (DM-16)', () => {
  it('keeps plain text as one segment', () => {
    expect(splitLinks('hello\nworld')).toEqual([{ kind: 'text', text: 'hello\nworld' }])
  })

  it('splits http(s) links with their real host, leaving the closing punctuation as text', () => {
    expect(splitLinks('See https://www.example.com/a?b=1. Ok')).toEqual([
      { kind: 'text', text: 'See ' },
      {
        kind: 'link',
        text: 'https://www.example.com/a?b=1',
        href: 'https://www.example.com/a?b=1',
        host: 'example.com',
      },
      { kind: 'text', text: '. Ok' },
    ])
    expect(splitLinks('(http://x.io)').map((each) => each.kind)).toEqual(['text', 'link', 'text'])
  })

  it('never links another scheme', () => {
    for (const body of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.com', 'www.x.com']) {
      expect(splitLinks(body)).toEqual([{ kind: 'text', text: body }])
    }
  })

  it('leaves a broken URL as text', () => {
    expect(splitLinks('go https://[bad')).toEqual([{ kind: 'text', text: 'go https://[bad' }])
  })

  it('handles several links in a row', () => {
    const segments = splitLinks('https://a.com https://b.com')
    expect(segments.map((each) => each.kind)).toEqual(['link', 'text', 'link'])
  })
})
