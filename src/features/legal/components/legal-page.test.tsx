import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'

const env = vi.hoisted(() => ({
  APP_ENV: 'production' as 'production' | 'preview' | 'development',
  LEGAL_PUBLISHED_ON: '2027-01-04' as string | undefined,
  NEXT_PUBLIC_SITE_URL: 'https://beta.asinko.com',
}))
vi.mock('@/env', () => ({ env }))
vi.mock('@/i18n/navigation', async () => ({
  ...(await import('@/test/navigation-mock')),
  getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}`,
}))
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
)
vi.mock('next/navigation', () => ({ notFound }))

const { LegalPage, legalMetadata } = await import('./legal-page')

describe('a legal page (specs/launch-0104 LA-01 to LA-08)', () => {
  beforeEach(() => {
    env.APP_ENV = 'production'
    env.LEGAL_PUBLISHED_ON = '2027-01-04'
  })

  it('shows its text in English, with the date and the other pages as links', () => {
    renderWithIntl(<LegalPage slug="terms" />, { locale: 'es' })
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveAttribute('lang', 'en')
    expect(screen.getByText(/January 4, 2027/)).toBeInTheDocument()
    expect(screen.queryByText(/\[date of publication\]/)).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Privacy Policy' })[0]).toHaveAttribute(
      'href',
      '/privacy',
    )
  })

  it('is a 404 in production until published, and a preview elsewhere (LA-06)', () => {
    env.LEGAL_PUBLISHED_ON = undefined
    expect(() => renderWithIntl(<LegalPage slug="privacy" />)).toThrow('NEXT_NOT_FOUND')
    env.APP_ENV = 'preview'
    renderWithIntl(<LegalPage slug="privacy" />)
    expect(screen.getByText(/Not published yet/)).toBeInTheDocument()
  })

  it('points every language’s canonical to English, indexing only it (LA-07)', () => {
    const en = legalMetadata('privacy', 'en')
    expect(en).toMatchObject({
      title: 'Privacy Policy',
      alternates: {
        canonical: 'https://beta.asinko.com/en/privacy',
        languages: {
          en: 'https://beta.asinko.com/en/privacy',
          es: 'https://beta.asinko.com/es/privacy',
          pt: 'https://beta.asinko.com/pt/privacy',
          'x-default': 'https://beta.asinko.com/en/privacy',
        },
      },
    })
    expect(en.robots).toBeUndefined()
    const es = legalMetadata('privacy', 'es')
    expect(es.alternates?.canonical).toBe('https://beta.asinko.com/en/privacy')
    expect(es.robots).toEqual({ index: false, follow: true })
  })

  it('is never indexed outside production', () => {
    env.APP_ENV = 'preview'
    expect(legalMetadata('terms', 'en').robots).toEqual({ index: false, follow: false })
  })
})
