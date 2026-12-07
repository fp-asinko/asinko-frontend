import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchTabs } from './search-tabs'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('SearchTabs (specs/search SR-17)', () => {
  it('links the five tabs, keeping the text, and marks the current one', () => {
    renderWithIntl(<SearchTabs locale="en" q="btc" active="groups" />)
    const nav = screen.getByRole('navigation', { name: 'Result types' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((each) => each.textContent)).toEqual([
      'All',
      'Assets',
      'Groups',
      'People',
      'Posts',
    ])
    expect(links[0]).toHaveAttribute('href', '/search?q=btc')
    expect(links[2]).toHaveAttribute('href', '/search?q=btc&type=groups')
    expect(links[2]).toHaveAttribute('aria-current', 'page')
    expect(links[0]).not.toHaveAttribute('aria-current')
  })

  it("uses the locale's word", () => {
    renderWithIntl(<SearchTabs locale="es" q="oro" active={null} />, { locale: 'es' })
    expect(screen.getByRole('link', { name: 'Todo' })).toHaveAttribute('href', '/buscar?q=oro')
    expect(screen.getByRole('link', { name: 'Todo' })).toHaveAttribute('aria-current', 'page')
  })
})
