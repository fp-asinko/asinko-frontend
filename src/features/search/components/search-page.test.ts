// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { checkSearchSegment, parseSearchQuery, searchMetadata } from './search-page'

vi.mock('@/i18n/navigation', () => ({
  Link: () => null,
  permanentRedirect: ({ href, locale }: { href: string; locale: string }) => {
    throw new Error(`REDIRECT ${locale}${href}`)
  },
}))
vi.mock('next-intl/server', () => ({
  getTranslations: async () => (key: string, values?: { q?: string }) =>
    values?.q ? `${key}:${values.q}` : key,
}))
vi.mock('@/lib/session', () => ({ getViewer: vi.fn() }))
vi.mock('../lib/search-api', () => ({}))
vi.mock('./hits-load-more', () => ({ HitsLoadMore: () => null }))
vi.mock('./search-start', () => ({ SearchStart: () => null }))
vi.mock('./hit-list', () => ({ HitItems: () => null }))

describe('the results page: its URL (specs/search SR-17, SR-22, SR-23, Q7)', () => {
  it("lets the locale's word through and redirects the other ones, with the query", () => {
    expect(() => checkSearchSegment('buscar', 'es', {})).not.toThrow()
    expect(() => checkSearchSegment('search', 'es', { q: 'oro', type: 'posts' })).toThrow(
      'REDIRECT es/buscar?q=oro&type=posts',
    )
    expect(() => checkSearchSegment('busca', 'en', {})).toThrow('REDIRECT en/search')
  })

  it('reads the query, ignoring what is odd', () => {
    expect(parseSearchQuery({ q: ' btc ', type: 'nope', asset: ['a', 'b'] })).toEqual({ q: 'btc' })
  })

  it('is never indexed, with its URL in each locale', async () => {
    const metadata = await searchMetadata('es', { q: 'oro', type: 'groups' })
    expect(metadata.title).toBe('title:oro')
    expect(metadata.robots).toEqual({ index: false, follow: true })
    expect(metadata.alternates).toEqual({
      canonical: '/es/buscar?q=oro&type=groups',
      languages: {
        en: '/en/search?q=oro&type=groups',
        es: '/es/buscar?q=oro&type=groups',
        pt: '/pt/busca?q=oro&type=groups',
        'x-default': '/en/search?q=oro&type=groups',
      },
    })
  })
})
