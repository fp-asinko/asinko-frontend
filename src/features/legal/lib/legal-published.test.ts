// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/env', () => ({ env: { APP_ENV: 'production', LEGAL_PUBLISHED_ON: '2027-01-04' } }))

const { legalPublication, legalPublicationFor, NOT_PUBLISHED, withDate } =
  await import('./legal-published')

describe('publishing the legal pages (specs/launch-0104 LA-05, LA-06, design.md § 1.5)', () => {
  it('with a date, publishes them everywhere and says the date in English', () => {
    for (const appEnv of ['production', 'preview', 'development']) {
      expect(legalPublicationFor(appEnv, '2027-01-04')).toEqual({
        published: true,
        visible: true,
        dateText: 'January 4, 2027',
      })
    }
    expect(legalPublication().dateText).toBe('January 4, 2027')
  })

  it('without one, a 404 in production and a preview elsewhere', () => {
    expect(legalPublicationFor('production', undefined)).toMatchObject({
      published: false,
      visible: false,
    })
    expect(legalPublicationFor('preview', undefined)).toEqual({
      published: false,
      visible: true,
      dateText: NOT_PUBLISHED,
    })
    expect(legalPublicationFor('development', undefined).visible).toBe(true)
  })

  it('puts the date in place of every placeholder', () => {
    expect(
      withDate('Updated [date of publication]. Since [date of publication].', 'May 1, 2027'),
    ).toBe('Updated May 1, 2027. Since May 1, 2027.')
  })
})
