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
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl')
  const messages = {
    en: (await import('../../../../messages/en.json')).default,
    es: (await import('../../../../messages/es.json')).default,
    pt: (await import('../../../../messages/pt.json')).default,
  }
  return {
    getTranslations: async ({
      locale,
      namespace,
    }: {
      locale: 'en' | 'es' | 'pt'
      namespace: string
    }) => createTranslator({ locale, messages: messages[locale], namespace: namespace as never }),
  }
})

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

  it('puts the header, the five documents and the index over the text (specs/legal-pages-polish)', () => {
    renderWithIntl(<LegalPage slug="privacy" />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('Effective date: January 4, 2027')).toHaveClass('type-meta')
    expect(screen.getByRole('navigation', { name: 'Legal documents' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'On this page' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '9. Your rights' })).toHaveAttribute(
      'id',
      'your-rights',
    )
    expect(screen.queryByText(/only available in English/)).toBeNull()
  })

  it.each([
    ['es', 'Este documento está disponible solo en inglés.'],
    ['pt', 'Este documento está disponível apenas em inglês.'],
  ] as const)('says in %s that the text is in English (LP-07)', (locale, notice) => {
    renderWithIntl(<LegalPage slug="terms" />, { locale })
    const line = screen.getByText(notice)
    expect(line.closest('[lang]')).toHaveAttribute('lang', locale)
  })

  it('is a 404 in production until published, and a preview elsewhere (LA-06)', () => {
    env.LEGAL_PUBLISHED_ON = undefined
    expect(() => renderWithIntl(<LegalPage slug="privacy" />)).toThrow('NEXT_NOT_FOUND')
    env.APP_ENV = 'preview'
    renderWithIntl(<LegalPage slug="privacy" />)
    expect(screen.getByText(/Not published yet/)).toBeInTheDocument()
  })

  it('points every language’s canonical to English, indexing only it (LA-07)', async () => {
    const en = await legalMetadata('privacy', 'en')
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
    const es = await legalMetadata('privacy', 'es')
    expect(es.title).toBe('Política de privacidad')
    expect(es.alternates?.canonical).toBe('https://beta.asinko.com/en/privacy')
    expect(es.robots).toEqual({ index: false, follow: true })
  })

  it('titles the tab in the URL’s language, the text staying in English (LA-03)', async () => {
    expect((await legalMetadata('terms', 'en')).title).toBe('Terms of Use')
    expect((await legalMetadata('terms', 'es')).title).toBe('Términos de uso')
    expect((await legalMetadata('risk', 'pt')).title).toBe('Aviso de riscos')
    expect((await legalMetadata('terms', 'es')).description).toBe(
      'The terms that apply to everyone who uses ASINKO.',
    )
  })

  it('is never indexed outside production', async () => {
    env.APP_ENV = 'preview'
    expect((await legalMetadata('terms', 'en')).robots).toEqual({ index: false, follow: false })
  })
})
