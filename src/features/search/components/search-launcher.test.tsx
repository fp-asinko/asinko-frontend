import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchLauncher } from './search-launcher'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
// next/dynamic resolves on its own schedule: the surface is stubbed to see what it receives.
vi.mock('next/dynamic', () => ({
  default: () =>
    function Surface({
      mode,
      open,
      initialText,
    }: {
      mode: string
      open: boolean
      initialText: string
    }) {
      return open ? <div role="dialog" aria-label={`${mode}:${initialText}`} /> : null
    },
}))

describe('SearchLauncher (specs/search SR-01, SR-05, SR-28)', () => {
  it('draws the pill with its text, named Search, and opens the panel', async () => {
    renderWithIntl(<SearchLauncher variant="bar" />)
    const pill = screen.getByRole('button', { name: 'Search' })
    expect(pill).toHaveTextContent('Search assets, groups, people or posts…')
    expect(pill).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(pill)
    expect(screen.getByRole('dialog', { name: 'panel:' })).toBeInTheDocument()
    expect(pill).toHaveAttribute('aria-expanded', 'true')
  })

  it('passes what is typed on the pill to the panel', async () => {
    renderWithIntl(<SearchLauncher variant="bar" />)
    screen.getByRole('button', { name: 'Search' }).focus()
    await userEvent.keyboard('b')
    expect(screen.getByRole('dialog', { name: 'panel:b' })).toBeInTheDocument()
  })

  it('loads nothing until it is touched', () => {
    renderWithIntl(<SearchLauncher variant="icon" />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the full screen from the magnifier and the bottom bar', async () => {
    const { unmount } = renderWithIntl(<SearchLauncher variant="icon" />)
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByRole('dialog', { name: 'dialog:' })).toBeInTheDocument()
    unmount()

    renderWithIntl(<SearchLauncher variant="nav" />)
    const item = screen.getByRole('button', { name: 'Search' })
    await userEvent.click(item)
    expect(screen.getByRole('dialog', { name: 'dialog:' })).toBeInTheDocument()
  })
})
