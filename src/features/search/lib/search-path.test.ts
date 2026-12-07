// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { SEARCH_SEGMENT, searchPath } from './search-path'

describe('searchPath (specs/search SR-17, Q7)', () => {
  it('uses the segment of each locale', () => {
    expect(SEARCH_SEGMENT).toEqual({ en: 'search', es: 'buscar', pt: 'busca' })
    expect(searchPath('es', { q: 'btc' })).toBe('/buscar?q=btc')
    expect(searchPath('pt')).toBe('/busca')
  })

  it('carries the text, the tab and an asset, the parameters in English', () => {
    expect(searchPath('en', { q: '  oro y plata ', type: 'posts' })).toBe(
      '/search?q=oro+y+plata&type=posts',
    )
    expect(searchPath('en', { asset: 'BRK.B', exchange: 'XNYS' })).toBe(
      '/search?asset=BRK.B&exchange=XNYS',
    )
  })

  it('leaves out what is empty, and a market without an asset', () => {
    expect(searchPath('en', { q: ' ', type: null, exchange: 'XNYS' })).toBe('/search')
  })

  it('encodes what could change the URL', () => {
    expect(searchPath('en', { q: 'a&type=x#y' })).toBe('/search?q=a%26type%3Dx%23y')
  })
})
