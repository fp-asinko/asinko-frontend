import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { LegalStrip } from './legal-strip'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('LegalStrip (specs/launch-0104 LA-10, LA-13, LA-15)', () => {
  it('says it is not financial advice, and links the five pages once published', () => {
    renderWithIntl(<LegalStrip published />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Not financial advice. Investing involves risk of loss.',
    )
    const nav = screen.getByRole('navigation', { name: 'Legal' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getAllByRole('link')).toHaveLength(5)
  })

  it('keeps only the phrase until they are published: never a link to a 404', () => {
    renderWithIntl(<LegalStrip published={false} />)
    expect(screen.getByText('Not financial advice. Investing involves risk of loss.')).toBeVisible()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('says the phrase in English in every language until it is translated (LA-18)', () => {
    renderWithIntl(<LegalStrip published />, { locale: 'es' })
    const phrase = screen.getByText('Not financial advice. Investing involves risk of loss.')
    expect(phrase).toBeVisible()
    // Marked English, so a screen reader uses an English voice (WCAG 3.1.2).
    expect(phrase).toHaveAttribute('lang', 'en')
    expect(screen.getByRole('link', { name: 'Términos de uso' })).toBeInTheDocument()
  })
})
