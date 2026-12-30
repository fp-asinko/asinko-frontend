import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ResourceRows } from './resource-rows'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('ResourceRows (specs/sidebar-resources RS-09, RS-12)', () => {
  it('offers the company pages as coming soon until they exist', () => {
    renderWithIntl(<ResourceRows />)
    for (const name of ['About', 'Careers', 'Press']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('says "Coming soon" when one is activated', async () => {
    renderWithIntl(<ResourceRows />)
    await userEvent.click(screen.getByRole('button', { name: 'Careers' }))
    expect(
      screen.getAllByRole('status').some((status) => status.textContent === 'Coming soon'),
    ).toBe(true)
  })

  it('groups its rows as Reddit: the company, then what to discover, with a line (RS-09)', () => {
    const { container } = renderWithIntl(
      <ResourceRows
        discover={
          <ul>
            <li>Investor quiz</li>
          </ul>
        }
      />,
    )
    const lists = [...container.querySelectorAll('ul')].map((list) => list.textContent)
    expect(lists).toEqual(['AboutCareersPress', 'Investor quiz'])
    expect(container.querySelectorAll('hr')).toHaveLength(1)
  })

  it('has neither the legal links, the copyright nor the version: the right footer does (RS-12)', () => {
    const { container } = renderWithIntl(<ResourceRows />)
    expect(screen.queryByRole('button', { name: 'Privacy Policy' })).toBeNull()
    expect(screen.queryByText(/^Version /)).toBeNull()
    expect(screen.queryByText(/All rights reserved/)).toBeNull()
    expect(container.querySelectorAll('hr')).toHaveLength(0)
  })
})
