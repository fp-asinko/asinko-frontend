import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { Interests } from '../interests.types'
import { InterestsSections } from './interests-sections'

// Its stars call a Server Action, which needs the env: not here (testing.md § Mocks).
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const interests: Interests = {
  signedIn: true,
  assets: {
    ok: true,
    data: [
      {
        handle: '$BTC',
        symbol: 'BTC',
        name: 'Bitcoin',
        changePct: 2.4,
        price: 64000,
        stale: false,
        priceUpdatedAt: null,
        logoUrl: null,
        assetClass: 'CRYPTO',
        communitySlug: 'BTC',
        favorite: false,
        canFavorite: true,
        path: '/asset/BTC',
      },
      {
        handle: '$AVAX',
        symbol: 'AVAX',
        name: 'Avalanche',
        changePct: -1.2,
        price: 30,
        stale: true,
        priceUpdatedAt: null,
        logoUrl: null,
        assetClass: 'CRYPTO',
        communitySlug: 'avax',
        favorite: false,
        canFavorite: true,
        path: '/asset/AVAX',
      },
    ],
  },
  people: {
    ok: true,
    data: [
      {
        handle: '@maria',
        path: '/user/maria',
        id: '1',
        username: 'maria',
        avatarUrl: null,
        accuracyRate: 0.74,
        channelSlug: 'maria',
        favorite: false,
      },
    ],
  },
  groups: {
    ok: true,
    data: [
      {
        handle: '#trading',
        slug: 'trading',
        path: '/hub/trading',
        name: 'Trading',
        description: 'On-chain',
        topPostTitle: null,
        memberCount: 3,
        avatarUrl: null,
        isModerator: true,
        favorite: false,
      },
      {
        handle: '#defi',
        slug: 'defi',
        path: '/hub/defi',
        name: 'DeFi',
        description: null,
        topPostTitle: null,
        memberCount: 9,
        avatarUrl: null,
        isModerator: false,
        favorite: false,
      },
    ],
  },
  suggested: {
    ok: true,
    data: [
      {
        handle: '#nft',
        slug: 'nft',
        path: '/hub/nft',
        name: 'NFT',
        memberCount: 1200,
        description: null,
        topPostTitle: null,
        avatarUrl: null,
      },
    ],
  },
}

describe('InterestsSections', () => {
  it('renders its collapsible sections, open by default', () => {
    renderWithIntl(<InterestsSections interests={interests} />)
    const region = screen.getByRole('region', { name: 'Your interests' })

    // Groups, people, then assets (PO, 2026-10-21, specs/sidebar-fill SF-01); the one the viewer
    // moderates above them (specs/sidebar-sections SS-06).
    expect(
      within(region)
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(['Moderation', 'Groups', 'People', 'Assets', 'Suggested', 'Resources'])
    for (const name of ['Moderation', 'Groups', 'Assets', 'People', 'Suggested']) {
      const heading = within(region).getByRole('heading', { name })
      expect(within(heading.closest('section')!).getByRole('button', { name })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    }
  })

  it('links assets and groups to their pages (specs/community-pages CP-14)', () => {
    renderWithIntl(<InterestsSections interests={interests} />)

    expect(screen.getByRole('link', { name: /^Bitcoin BTC/ })).toHaveAttribute('href', '/asset/BTC')
    expect(screen.getByRole('link', { name: 'trading MOD' })).toHaveAttribute(
      'href',
      '/hub/trading',
    )
  })

  it('shows every entity by its name alone, without its symbol (H-07, PO 2026-10-26)', () => {
    renderWithIntl(<InterestsSections interests={interests} />)

    for (const handle of ['BTC', 'AVAX', 'maria', 'trading', 'nft']) {
      expect(screen.getByText(handle)).toBeInTheDocument()
    }
  })

  it('announces the change direction, stale prices and accuracy', () => {
    renderWithIntl(<InterestsSections interests={interests} />)

    // Once for screen readers, once in the sighted hint bubble.
    expect(screen.getAllByText('Outdated price')).toHaveLength(2)
    expect(screen.getByText('74% accuracy')).toBeInTheDocument()
    expect(screen.getByText('MOD')).toBeInTheDocument()
    expect(screen.getByText('1,200 members')).toBeInTheDocument()
  })

  it('gives the lists of groups, people and assets an id for their "more" (specs/sidebar-more)', () => {
    renderWithIntl(<InterestsSections interests={interests} />)
    for (const name of ['Groups', 'People', 'Assets']) {
      const list = screen.getByRole('region', { name }).querySelector('ul')
      expect(list?.id).toMatch(/.+/)
    }
    // Each "more" waits, hidden, until ColumnFit leaves an item out (specs/sidebar-priority).
    for (const more of screen.getAllByRole('button', { name: /^more:/ })) {
      expect(more.parentElement).toHaveClass('hidden')
    }
  })

  it('joins for real, and Create group goes to its page (specs/community-create CG-01)', () => {
    renderWithIntl(<InterestsSections interests={interests} />)

    expect(screen.getByRole('button', { name: 'Join #nft' })).not.toHaveAttribute('aria-disabled')
    expect(screen.getByRole('link', { name: 'Create group' })).toHaveAttribute(
      'href',
      '/create-group',
    )
  })

  it('puts Create group once, in the Groups header and not below its list (PO, 2026-11-12)', () => {
    renderWithIntl(<InterestsSections interests={interests} />)

    expect(screen.getAllByRole('link', { name: 'Create group' })).toHaveLength(1)
    const groups = screen.getByRole('region', { name: 'Groups' })
    const link = within(groups).getByRole('link', { name: 'Create group' })
    // Right after the title, not in the list and not a sibling of the section.
    expect(groups.querySelector('ul')).not.toContainElement(link)
    const toggle = within(groups).getByRole('button', { name: 'Groups' })
    expect(toggle).not.toContainElement(link)
    const title = within(groups).getByText('Groups', { selector: 'span[aria-hidden]' })
    expect(title.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(
      link.compareDocumentPosition([...toggle.parentElement!.querySelectorAll('svg')].at(-1)!),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    // No dashed link under the list any more.
    expect(link.className).not.toContain('border-dashed')
    expect(groups.nextElementSibling).not.toContainElement(link)
    // The other sections have no action.
    for (const name of ['People', 'Assets']) {
      expect(
        within(screen.getByRole('region', { name })).queryByRole('link', { name: 'Create group' }),
      ).toBeNull()
    }
  })

  it('shows an error per failed section without hiding the others (H-19)', () => {
    renderWithIntl(<InterestsSections interests={{ ...interests, people: { ok: false } }} />)

    expect(screen.getAllByText('Could not load this section.')).toHaveLength(1)
    expect(screen.getByRole('link', { name: /^Bitcoin BTC/ })).toBeInTheDocument()
  })

  it('draws no section without items, title included (specs/sidebar-sections SS-16)', () => {
    renderWithIntl(
      <InterestsSections
        interests={{
          signedIn: true,
          assets: { ok: true, data: [] },
          people: { ok: true, data: [] },
          groups: { ok: true, data: [] },
          suggested: { ok: true, data: [] },
        }}
      />,
    )

    for (const name of ['People', 'Assets', 'Suggested']) {
      expect(screen.queryByRole('region', { name })).toBeNull()
    }
    // Groups stays, empty, for its "+" (SS-16).
    const groups = screen.getByRole('region', { name: 'Groups' })
    expect(within(groups).getByRole('link', { name: 'Create group' })).toBeInTheDocument()
    expect(within(groups).queryByRole('list')).toBeNull()
    // Resources stays: it is not a list.
    expect(screen.getByRole('region', { name: 'Resources' })).toBeInTheDocument()
  })

  it('arrives with the sections this device left folded (specs/sidebar-sections SS-08)', () => {
    renderWithIntl(<InterestsSections interests={interests} remembered={['groups', 'assets']} />)
    const toggle = (name: string) =>
      within(screen.getByRole('region', { name })).getByRole('button', { name })
    expect(toggle('Groups')).toHaveAttribute('aria-expanded', 'false')
    expect(toggle('Assets')).toHaveAttribute('aria-expanded', 'false')
    expect(toggle('People')).toHaveAttribute('aria-expanded', 'true')
  })

  describe('Recent (specs/sidebar-sections SS-01, SS-05)', () => {
    const macro = {
      kind: 'group' as const,
      key: 'macro',
      slug: 'macro',
      handle: '#macro',
      name: 'Macro',
      avatarUrl: null,
    }

    it('comes last before Resources, with what was visited last (SS-15)', () => {
      renderWithIntl(<InterestsSections interests={interests} recent={[macro]} owner="u1" />)
      const region = screen.getByRole('region', { name: 'Your interests' })
      expect(
        within(region)
          .getAllByRole('heading')
          .slice(-3)
          .map((h) => h.textContent),
      ).toEqual(['Suggested', 'Recent', 'Resources'])
      const recent = screen.getByRole('region', { name: 'Recent' })
      expect(within(recent).getByRole('link', { name: /^macro Macro/ })).toHaveAttribute(
        'href',
        '/hub/macro',
      )
    })

    it('waits hidden while nothing was visited, so the first visit can show it', () => {
      renderWithIntl(<InterestsSections interests={interests} owner="u1" />)
      const recent = screen.getByRole('heading', { name: 'Recent' }).closest('section')!
      expect(recent).toHaveClass('hidden', 'has-[[data-fit-list]>li]:block')
    })

    it('folded, keeps its header so it can open again (ui-reviewer, 2026-12-28)', () => {
      renderWithIntl(
        <InterestsSections
          interests={interests}
          recent={[macro]}
          owner="u1"
          remembered={['recent']}
        />,
      )
      const recent = screen.getByRole('heading', { name: 'Recent' }).closest('section')!
      // Its list stays in the page, hidden: the section's "has a row" rule still holds.
      expect(recent.querySelector('[data-fit-list] > li')).not.toBeNull()
      expect(recent.querySelector('[data-fit-list] > li')).not.toBeVisible()
      expect(within(recent as HTMLElement).getByRole('button', { name: 'Recent' })).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    it('is not there without a session', () => {
      renderWithIntl(
        <InterestsSections interests={{ ...interests, signedIn: false }} recent={[macro]} />,
      )
      expect(screen.queryByRole('heading', { name: 'Recent' })).toBeNull()
    })
  })

  describe('Moderation (specs/sidebar-sections SS-06, SS-07)', () => {
    const member = {
      ...(interests.groups.ok ? interests.groups.data[0]! : ({} as never)),
      handle: '#macro',
      slug: 'macro',
      path: '/hub/macro',
      name: 'Macro',
      isModerator: false,
    }

    it('puts the groups you moderate above Groups, and not again in Groups', () => {
      const groups = interests.groups.ok ? interests.groups.data : []
      renderWithIntl(
        <InterestsSections
          interests={{ ...interests, groups: { ok: true, data: [...groups, member] } }}
        />,
      )
      const region = screen.getByRole('region', { name: 'Your interests' })
      expect(
        within(region)
          .getAllByRole('heading')
          .map((heading) => heading.textContent),
      ).toEqual(['Moderation', 'Groups', 'People', 'Assets', 'Suggested', 'Resources'])
      const moderation = screen.getByRole('region', { name: 'Moderation' })
      expect(within(moderation).getByRole('link', { name: /^trading MOD/ })).toBeInTheDocument()
      const inGroups = screen.getByRole('region', { name: 'Groups' })
      expect(within(inGroups).queryByRole('link', { name: /^trading/ })).toBeNull()
      expect(within(inGroups).getByRole('link', { name: /^macro/ })).toBeInTheDocument()
    })

    it('is not there without a group you moderate', () => {
      renderWithIntl(
        <InterestsSections interests={{ ...interests, groups: { ok: true, data: [member] } }} />,
      )
      expect(screen.queryByRole('region', { name: 'Moderation' })).toBeNull()
    })

    it('keeps Groups, empty, with its "+", when you moderate them all (SS-16)', () => {
      const groups = interests.groups.ok ? interests.groups.data : []
      renderWithIntl(
        <InterestsSections
          interests={{ ...interests, groups: { ok: true, data: groups.slice(0, 1) } }}
        />,
      )
      expect(screen.getByRole('region', { name: 'Moderation' })).toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Groups' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Create group' })).toBeInTheDocument()
    })
  })

  describe('Suggested (specs/sidebar-priority SP-01, SP-02)', () => {
    const empty = { ok: true as const, data: [] }

    it('is not drawn when it comes back empty, line included', () => {
      const { container } = renderWithIntl(
        <InterestsSections interests={{ ...interests, suggested: empty }} />,
      )
      expect(screen.queryByRole('region', { name: 'Suggested' })).toBeNull()
      // Its line goes with it: the one left is Resources' (specs/sidebar-resources).
      expect(container.querySelectorAll('hr')).toHaveLength(1)
      // The room it leaves stays, for the lists (design § 1).
      expect(container.querySelector('[data-fit-room]')).toBeEmptyDOMElement()
    })

    it('still shows its error when it fails', () => {
      renderWithIntl(<InterestsSections interests={{ ...interests, suggested: { ok: false } }} />)
      const suggested = screen.getByRole('region', { name: 'Suggested' })
      expect(within(suggested).getByText('Could not load this section.')).toBeInTheDocument()
    })

    it('without a session, leaves only the invitation and Resources', () => {
      const { container } = renderWithIntl(
        <InterestsSections interests={{ ...interests, signedIn: false, suggested: empty }} />,
      )
      expect(screen.getByRole('region', { name: 'New to Asinko?' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Communities' })).toBeNull()
      // Only Resources' line (specs/sidebar-resources RS-01).
      expect(container.querySelectorAll('hr')).toHaveLength(1)
    })
  })

  describe('without a session (decided 2026-10-03)', () => {
    const guest: Interests = { ...interests, signedIn: false }

    it('shows only communities: no assets, people, groups or create group', () => {
      renderWithIntl(<InterestsSections interests={guest} />)
      expect(screen.getByRole('region', { name: 'Communities' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /nft/ })).toBeInTheDocument()
      for (const name of ['Assets', 'People', 'Groups']) {
        expect(screen.queryByRole('heading', { name })).toBeNull()
      }
      expect(screen.queryByRole('button', { name: 'Create group' })).toBeNull()
    })

    it('starts with the invitation to join, above the communities (specs/guest-sidebar GS-01)', () => {
      renderWithIntl(<InterestsSections interests={guest} />)
      const join = screen.getByRole('region', { name: 'New to Asinko?' })
      const communities = screen.getByRole('region', { name: 'Communities' })
      expect(
        join.compareDocumentPosition(communities) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })

    it('has no invitation with a session', () => {
      renderWithIntl(<InterestsSections interests={interests} />)
      expect(screen.queryByRole('region', { name: 'New to Asinko?' })).toBeNull()
    })

    it('says when the communities could not be loaded', () => {
      renderWithIntl(<InterestsSections interests={{ ...guest, suggested: { ok: false } }} />)
      expect(screen.getByText('Could not load this section.')).toBeInTheDocument()
    })
  })

  describe('Resources (specs/sidebar-resources)', () => {
    const toggle = () => screen.getByRole('button', { name: 'Resources' })

    it('is the last section, folded until this device opened it (RS-01, RS-03)', () => {
      renderWithIntl(<InterestsSections interests={interests} />)
      const region = screen.getByRole('region', { name: 'Your interests' })
      expect(within(region).getAllByRole('heading').at(-1)).toHaveTextContent('Resources')
      expect(toggle()).toHaveAttribute('aria-expanded', 'false')
    })

    it('arrives open when this device left it open, with the company and the quiz (RS-12)', () => {
      renderWithIntl(<InterestsSections interests={interests} remembered={['resources']} />)
      expect(toggle()).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('button', { name: 'About' })).toHaveAttribute('aria-disabled', 'true')
      // The legal links, copyright and version are the right column's footer (RS-13).
      expect(screen.queryByRole('button', { name: 'Privacy Policy' })).toBeNull()
      expect(screen.queryByText(/v\d+\.\d/)).toBeNull()
      // The only real one: the investor quiz (RS-10).
      expect(screen.getByRole('link', { name: 'Investor quiz' })).toHaveAttribute('href', '/quiz')
    })

    it('is there without a session too, after the communities (RS-01)', () => {
      renderWithIntl(<InterestsSections interests={{ ...interests, signedIn: false }} />)
      const communities = screen.getByRole('region', { name: 'Communities' })
      expect(
        communities.compareDocumentPosition(toggle()) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })

    it('has its own line when there is no Suggested', () => {
      const { container } = renderWithIntl(
        <InterestsSections interests={{ ...interests, suggested: { ok: true, data: [] } }} />,
      )
      expect(container.querySelectorAll('hr')).toHaveLength(1)
    })
  })
})
