// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { fold } from './fold'

describe('fold', () => {
  it('drops accents and case', () => {
    expect(fold('Árbol Ñandú ÇÃO')).toBe('arbol nandu cao')
  })

  it('keeps what is not a letter with an accent', () => {
    expect(fold('@maria_92 $BTC')).toBe('@maria_92 $btc')
  })

  it('leaves an empty text empty', () => {
    expect(fold('')).toBe('')
  })
})
