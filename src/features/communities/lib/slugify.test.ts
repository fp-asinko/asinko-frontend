// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { GROUP_SLUG } from '../schemas/create-group.schema'
import { slugAlternatives, slugify } from './slugify'

describe('slugify (specs/backend-answer-1223 Q2)', () => {
  it('drops accents and joins the words in CamelCase, keeping what was typed', () => {
    expect(slugify('Dividendos LatAm!')).toBe('DividendosLatAm')
    expect(slugify('Acciones de São Paulo')).toBe('AccionesDeSaoPaulo')
    expect(slugify('  AI  &  options -- flow ')).toBe('AIOptionsFlow')
    expect(slugify('Año 2026')).toBe('Ano2026')
    expect(slugify('group one')).toBe('GroupOne')
  })

  it('moves leading digits to the end, since a handle starts with a letter', () => {
    expect(slugify('2024 picks')).toBe('Picks2024')
    expect(slugify('3x leveraged ETFs')).toBe('LeveragedETFs3x')
  })

  it('cuts at 30', () => {
    expect(slugify('a'.repeat(40))).toBe('A' + 'a'.repeat(29))
    expect(slugify(`${'a'.repeat(28)} bcd`)).toBe('A' + 'a'.repeat(27) + 'Bc')
  })

  it('is empty without a letter, to type it by hand', () => {
    expect(slugify('')).toBe('')
    expect(slugify('¡¿!?')).toBe('')
    expect(slugify('2024')).toBe('')
  })
})

describe('slugAlternatives (specs/backend-answer-1223 Q3)', () => {
  it('offers three endings stuck on, that still fit 30 characters', () => {
    const year = new Date().getFullYear()
    expect(slugAlternatives('GroupOne')).toEqual(['GroupOne2', `GroupOne${year}`, 'GroupOneHub'])
    for (const each of slugAlternatives('A' + 'b'.repeat(29))) {
      expect(each.length).toBeLessThanOrEqual(30)
      expect(each).toMatch(GROUP_SLUG)
    }
  })
})
