import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { CardCommunity } from '../feed.types'
import { MARIA } from '../feed-items.fixture'
import { CardByline } from './card-byline'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))

const hourAgo = () => new Date(Date.now() - 3600_000).toISOString()

const defi = (overrides: Partial<CardCommunity> = {}): CardCommunity => ({
  slug: 'defi',
  path: '/hub/defi',
  kind: 'group',
  name: 'DeFi',
  handle: '#defi',
  avatarUrl: null,
  personal: false,
  viewerIsMember: false,
  ...overrides,
})

describe('CardByline (specs/community-first)', () => {
  it("keeps an asset's $, in gray (specs/byline-handles Q1)", () => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={defi({ slug: 'BTC', handle: '$BTC', kind: 'asset', path: '/asset/BTC' })}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    const asset = screen.getByRole('link', { name: '$BTC' })
    expect(asset.querySelector('span span')).toHaveTextContent('$')
    expect(asset.querySelector('span span')).toHaveClass('text-muted-foreground')
  })

  it('says a thesis author’s accuracy in words, without a link (specs/thesis-identity TI-08, TI-10)', () => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={null}
        publishedAt={hourAgo()}
        titleId="t"
        accuracy="words"
      />,
    )
    expect(screen.getByText('74% accuracy rate')).toBeInTheDocument()
    // Not a link of its own: the author’s name already leads to their track record (TI-10).
    expect(screen.getByText('74% accuracy rate').closest('a')).toBeNull()
    // The tier still for screen readers (FC-03).
    expect(screen.getByText('74% accuracy, high')).toBeInTheDocument()
  })

  it('says a thesis author has too few resolved theses, and a post’s nothing (BB-06)', () => {
    const author = { ...MARIA, accuracyRate: null }
    const byline = (accuracy?: 'words') =>
      renderWithIntl(
        <CardByline
          author={author}
          community={null}
          publishedAt={hourAgo()}
          titleId="t"
          accuracy={accuracy}
        />,
      )
    const { unmount } = byline('words')
    expect(screen.getByText('New analyst')).not.toHaveAttribute('data-tier')
    unmount()
    byline()
    expect(screen.queryByText(/accuracy|analyst/i)).toBeNull()
  })

  it('puts the group first and the author second, without a photo (CF-01, CF-02)', () => {
    renderWithIntl(
      <CardByline author={MARIA} community={defi()} publishedAt={hourAgo()} titleId="t" />,
    )
    // By their names alone, without # or @ (specs/byline-handles BH-01).
    const group = screen.getByRole('link', { name: 'defi' })
    expect(group).toHaveAttribute('href', '/hub/defi')
    expect(group).not.toHaveTextContent('#')
    const author = screen.getByRole('link', { name: 'maria' })
    expect(author).toHaveAttribute('href', '/user/maria')
    // The group comes before the author in reading order.
    expect(group.compareDocumentPosition(author) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('74% accuracy, high')).toBeInTheDocument()
    expect(screen.getByText('1 hour ago').tagName).toBe('TIME')
    // One avatar, the group's: the author has no photo (CF-02).
    const avatars = screen.getAllByTestId('user-avatar')
    expect(avatars).toHaveLength(1)
    expect(avatars[0]).toHaveTextContent('DE')
  })

  it('shows the group avatar image when there is one (CF-04)', () => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={defi({ avatarUrl: '/mocks/defi.png' })}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    expect(screen.getByTestId('user-avatar').querySelector('img')).not.toBeNull()
  })

  it.each([
    ['not a member', false, true],
    ['without a session', null, true],
    ['a member', true, false],
  ] as const)('shows the join button when %s (CF-05)', (_, viewerIsMember, shown) => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={defi({ viewerIsMember })}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    expect(screen.queryByRole('button', { name: 'Join #defi' }) !== null).toBe(shown)
  })

  it('has no join button on a deleted card (CF-05)', () => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={defi()}
        publishedAt={hourAgo()}
        titleId="t"
        canJoin={false}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Join #defi' })).toBeNull()
  })

  it('shows a personal channel post in one line, with the author photo and no join (CF-03)', () => {
    renderWithIntl(
      <CardByline
        author={MARIA}
        community={defi({ slug: 'maria', handle: '#maria', personal: true })}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    // The only link is the author, to the profile (CP-21): no group, no join.
    expect(screen.getByRole('link', { name: 'maria' })).toHaveAttribute('href', '/user/maria')
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByTestId('user-avatar')).toHaveTextContent('MA')
  })

  it('shows a system item as Asinko and marks edits', () => {
    renderWithIntl(
      <CardByline author={null} community={defi()} publishedAt={hourAgo()} titleId="t" edited />,
    )
    expect(screen.getByText('Asinko')).toBeInTheDocument()
    expect(screen.getByText('edited')).toBeInTheDocument()
  })

  it('shows a deleted account as "Deleted account", without photo, link or accuracy (BR-02)', () => {
    renderWithIntl(
      <CardByline
        author={{ deleted: true }}
        community={defi()}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    expect(screen.getByText('Deleted account')).toBeInTheDocument()
    // The only link is the group's: none to a profile, no del_… anywhere.
    expect(screen.getAllByRole('link').map((each) => each.getAttribute('href'))).toEqual([
      '/hub/defi',
    ])
    expect(document.body).not.toHaveTextContent(/del_/)
    expect(screen.queryByText(/%/)).toBeNull()
  })

  it('shows a deleted account in its personal channel with a gray circle, no initials (BR-02)', () => {
    renderWithIntl(
      <CardByline
        author={{ deleted: true }}
        community={defi({ slug: 'del_7f3a2c91', handle: '#del_7f3a2c91', personal: true })}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    expect(screen.getByText('Deleted account')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByTestId('user-avatar')).toHaveTextContent('')
  })

  it.each([
    ['es', /hace 1 hora/, /74\s%\sde precisión, alta/, 'Unirse a #defi'],
    ['pt', /há 1 hora/, /74%\sde precisão, alta/, 'Participar de #defi'],
  ] as const)('formats time, accuracy and join in %s (H-22)', (locale, time, accuracy, join) => {
    renderWithIntl(
      <CardByline author={MARIA} community={defi()} publishedAt={hourAgo()} titleId="t" />,
      { locale },
    )
    expect(screen.getByText(time).tagName).toBe('TIME')
    expect(screen.getByText(accuracy)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: join })).toBeInTheDocument()
  })

  it.each([
    [0.74, 'high'],
    [0.55, 'medium'],
    [0.31, 'low'],
  ] as const)('names the accuracy tier of %s for screen readers (FC-03)', (accuracyRate, tier) => {
    renderWithIntl(
      <CardByline
        author={{ ...MARIA, accuracyRate }}
        community={defi()}
        publishedAt={hourAgo()}
        titleId="t"
      />,
    )
    expect(screen.getByText(new RegExp(`accuracy, ${tier}$`))).toBeInTheDocument()
  })
})
