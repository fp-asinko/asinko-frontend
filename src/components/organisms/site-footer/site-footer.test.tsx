import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import pkg from '../../../../package.json'
import { SiteFooter } from './site-footer'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('SiteFooter (specs/sidebar-resources RS-13, RS-14)', () => {
  const legal = [
    ['Terms of Use', '/terms'],
    ['Privacy Policy', '/privacy'],
    ['Community Rules', '/rules'],
    ['Cookie Policy', '/cookies'],
    ['Risk Disclosure', '/risk'],
  ] as const

  it('is a footer with the legal links and Accessibility in one wrapping list, in order', () => {
    const { container } = renderWithIntl(<SiteFooter />)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    const items = [...container.querySelectorAll('ul > li')].map((item) => item.textContent)
    expect(items).toEqual([...legal.map(([name]) => name), 'Accessibility'])
    expect(container.querySelectorAll('ul')).toHaveLength(1)
  })

  it('offers every link as coming soon until the pages are published (LA-13)', () => {
    renderWithIntl(<SiteFooter />)
    for (const name of [...legal.map(([name]) => name), 'Accessibility']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('links the five legal pages once published (specs/launch-0104 LA-12)', () => {
    renderWithIntl(<SiteFooter published />)
    for (const [name, href] of legal) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
    }
    expect(screen.getByRole('button', { name: 'Accessibility' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('says "Coming soon" when one is activated', async () => {
    renderWithIntl(<SiteFooter />)
    await userEvent.click(screen.getByRole('button', { name: 'Privacy Policy' }))
    expect(
      screen.getAllByRole('status').some((status) => status.textContent === 'Coming soon'),
    ).toBe(true)
  })

  it('says which version is running (PO, 2026-10-21)', () => {
    renderWithIntl(<SiteFooter />)
    expect(screen.getByText(`Version ${pkg.version}`)).toBeInTheDocument()
  })

  it('shows the legal name and the current year (Q3, decided 2026-10-05)', () => {
    renderWithIntl(<SiteFooter />)
    expect(
      screen.getByText(`Asinko Oy © ${new Date().getUTCFullYear()}. All rights reserved.`),
    ).toBeInTheDocument()
  })
})
