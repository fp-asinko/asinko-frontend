import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { NavLink } from './nav-link'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('NavLink', () => {
  beforeEach(() => setPathname('/'))

  it('links to its destination with a visible label', () => {
    renderWithIntl(<NavLink href="/" label="Home" icon={<svg />} variant="bar" />)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
  })

  it('is read by its label as a round icon, then the badge', () => {
    renderWithIntl(
      <NavLink
        href="/x"
        label="Inbox"
        icon={<svg />}
        variant="icon"
        badge={<span>, 3 new</span>}
      />,
    )
    expect(screen.getByRole('link', { name: 'Inbox, 3 new' })).toBeInTheDocument()
  })

  it('is read by its whole name when the label is short for it', () => {
    renderWithIntl(
      <NavLink href="/x" label="Notif" name="Notifications" icon={<svg />} variant="bar" />,
    )
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveTextContent('Notif')
  })

  it('marks the current page with aria-current', () => {
    renderWithIntl(<NavLink href="/" label="Home" icon={<svg />} variant="list" />)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('does not mark other pages as current', () => {
    setPathname('/communities')
    renderWithIntl(<NavLink href="/" label="Home" icon={<svg />} variant="list" />)
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })
})
