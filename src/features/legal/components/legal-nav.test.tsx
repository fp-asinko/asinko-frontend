import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { LegalNav } from './legal-nav'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('LegalNav (specs/legal-pages-polish LP-05, LP-06)', () => {
  it('links the five documents in the footer’s order, the current one marked', () => {
    renderWithIntl(<LegalNav current="privacy" />)
    const nav = screen.getByRole('navigation', { name: 'Legal documents' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Terms of Use', '/terms'],
      ['Privacy Policy', '/privacy'],
      ['Community Rules', '/rules'],
      ['Cookie Policy', '/cookies'],
      ['Risk Disclosure', '/risk'],
    ])
    expect(within(nav).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Terms of Use' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('names them in the URL’s language', () => {
    renderWithIntl(<LegalNav current="terms" />, { locale: 'es' })
    expect(screen.getByRole('navigation', { name: 'Documentos legales' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Términos de uso' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
