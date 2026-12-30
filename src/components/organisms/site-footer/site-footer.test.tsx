import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import pkg from '../../../../package.json'
import { SiteFooter } from './site-footer'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('SiteFooter (RC-03, specs/sidebar-resources)', () => {
  const legal = [
    ['Terms of Use', '/terms'],
    ['Privacy Policy', '/privacy'],
    ['Community Rules', '/rules'],
    ['Cookie Policy', '/cookies'],
    ['Risk Disclosure', '/risk'],
  ] as const
  const names = [...legal.map(([name]) => name), 'Accessibility', 'About', 'Careers', 'Press']

  it('offers every link as coming soon until the pages exist', () => {
    renderWithIntl(<SiteFooter />)
    for (const name of names) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('links the five legal pages once published (specs/launch-0104 LA-12, LA-13)', () => {
    renderWithIntl(<SiteFooter legalPublished />)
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

  it('groups its rows as Reddit: the company, what to discover, then the legal ones (RS-09)', () => {
    const { container } = renderWithIntl(
      <SiteFooter
        discover={
          <ul>
            <li>Investor quiz</li>
          </ul>
        }
      />,
    )
    const lists = [...container.querySelectorAll('ul')].map((list) => list.textContent)
    expect(lists).toEqual([
      'AboutCareersPress',
      'Investor quiz',
      'Terms of UsePrivacy PolicyCommunity RulesCookie PolicyRisk DisclosureAccessibility',
    ])
    // A line between each block.
    expect(container.querySelectorAll('hr')).toHaveLength(2)
  })

  it('without anything to discover, has two blocks and one line', () => {
    const { container } = renderWithIntl(<SiteFooter />)
    expect(container.querySelectorAll('ul')).toHaveLength(2)
    expect(container.querySelectorAll('hr')).toHaveLength(1)
  })
})
