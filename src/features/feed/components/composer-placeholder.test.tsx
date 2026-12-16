import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import { ComposerPlaceholder } from './composer-placeholder'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('ComposerPlaceholder (H-09; specs/submit-page SU-02, Q1)', () => {
  it('goes to the page to create a post: the prompt and Publish on Text, the icons on theirs', () => {
    renderWithIntl(<ComposerPlaceholder viewerName="demo" />)
    expect(screen.getByRole('link', { name: 'What are you thinking?' })).toHaveAttribute(
      'href',
      '/submit',
    )
    // Publish is the prompt's twin: out of the reading order, the same place.
    const publish = screen.getByText('Publish').closest('a')
    expect(publish).toHaveAttribute('href', '/submit')
    expect(publish).toHaveAttribute('aria-hidden', 'true')
    expect(publish).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('link', { name: 'Link' })).toHaveAttribute('href', '/submit?type=link')
    expect(screen.getByRole('link', { name: 'Image' })).toHaveAttribute(
      'href',
      '/submit?type=image',
    )
  })

  it('shows your own photo, or your initials without one (specs/auth design.md § 14)', () => {
    const { container, unmount } = renderWithIntl(
      <ComposerPlaceholder viewerName="demo" viewerAvatarUrl="/me.webp" />,
    )
    expect(container.querySelector('[data-testid="user-avatar"] img')).toHaveAttribute(
      'src',
      expect.stringContaining('me.webp'),
    )
    unmount()
    renderWithIntl(<ComposerPlaceholder viewerName="demo" />)
    expect(screen.getByTestId('user-avatar')).toHaveTextContent('DE')
  })

  it('says where the post goes on a community, and the page arrives with it chosen', () => {
    renderWithIntl(
      <ComposerPlaceholder viewerName="demo" communityHandle="#defi" communitySlug="defi" />,
    )
    expect(screen.getByRole('link', { name: 'Post in #defi' })).toHaveAttribute(
      'href',
      '/submit?community=defi',
    )
  })

  it('opens the thesis form from its icon (PO, 2026-11-05)', () => {
    renderWithIntl(<ComposerPlaceholder viewerName="demo" />)
    expect(screen.getByRole('link', { name: 'Thesis' })).toHaveAttribute(
      'href',
      '/submit?type=thesis',
    )
  })

  it('opens the poll form from its icon, after the thesis (specs/poll-create PL-14b)', () => {
    renderWithIntl(<ComposerPlaceholder viewerName="demo" communitySlug="defi" />)
    const poll = screen.getByRole('link', { name: 'Poll' })
    expect(poll).toHaveAttribute('href', '/submit?community=defi&type=poll')
    const formats = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('aria-label'))
      .filter(Boolean)
    expect(formats.slice(3, 5)).toEqual(['Thesis', 'Poll'])
  })

  it('keeps Live, Duel and Portfolio as coming soon, in that order (CR-05)', () => {
    renderWithIntl(<ComposerPlaceholder viewerName="demo" />)
    const soon = ['Live', 'Duel', 'Portfolio']
    for (const name of soon) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true')
    }
    const order = screen
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent)
      .filter((name) => soon.includes(name ?? ''))
    expect(order).toEqual(soon)
  })

  it('creates a thought from its quotes, on the Thought tab (specs/thoughts TH-04)', () => {
    renderWithIntl(<ComposerPlaceholder viewerName="demo" />)
    // The first format, as on the page to create a post (PO, 2026-10-27).
    const formats = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('aria-label'))
      .filter(Boolean)
    expect(formats.slice(0, 3)).toEqual(['Thought', 'Link', 'Image'])
    const thought = screen.getByRole('link', { name: 'Thought' })
    expect(thought).toHaveAttribute('href', expect.stringMatching(/type=thought/))
    expect(thought).not.toHaveAttribute('aria-disabled')
  })

  it('opens the account modal from Duel without a session (G-04)', async () => {
    renderWithIntl(
      <AuthGateProvider signedIn={false}>
        <ComposerPlaceholder viewerName={null} />
      </AuthGateProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Duel' }))
    expect(await screen.findByRole('dialog', { name: 'Join Asinko to post' })).toBeInTheDocument()
  })
})
