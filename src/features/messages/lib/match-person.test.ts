// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { cleanQuery, matchesPerson } from './match-person'

const maria = { username: 'maria_g', displayName: 'María Gómez' }

describe('cleanQuery (DNM-3)', () => {
  it('drops the spaces at the edges and an @ in front', () => {
    expect(cleanQuery('  @maria ')).toBe('maria')
    expect(cleanQuery('@@ maria')).toBe('maria')
  })

  it('keeps an @ that is not in front', () => {
    expect(cleanQuery('a@b')).toBe('a@b')
  })

  it('cuts at 100 characters', () => {
    expect(cleanQuery('x'.repeat(150))).toHaveLength(100)
  })
})

describe('matchesPerson (NM-07)', () => {
  it('finds by the name without accents nor case', () => {
    expect(matchesPerson(maria, 'GOMEZ')).toBe(true)
    expect(matchesPerson(maria, 'maría g')).toBe(true)
  })

  it('finds by the username, with or without the @', () => {
    expect(matchesPerson(maria, 'ria_')).toBe(true)
    expect(matchesPerson(maria, '@maria_g')).toBe(true)
  })

  it('does not find what neither contains', () => {
    expect(matchesPerson(maria, 'pedro')).toBe(false)
  })

  it('works without a name', () => {
    const quant = { username: 'quantsimula', displayName: null }
    expect(matchesPerson(quant, 'quant')).toBe(true)
    expect(matchesPerson(quant, 'maria')).toBe(false)
  })

  it('matches everyone with an empty query', () => {
    expect(matchesPerson(maria, '  @ ')).toBe(true)
  })
})
