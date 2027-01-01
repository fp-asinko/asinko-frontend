import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FeaturedMenuContext } from '@/components/organisms/featured'
import { renderWithIntl } from '@/test/render-with-intl'
import { pollItem } from '../feed-items.fixture'
import { PollCard } from './poll-card'
import { stubNavigator } from '@/test/stub-navigator'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const preview = vi.hoisted(() => ({ loadCommentsPreview: vi.fn() }))
vi.mock('../actions/load-comments-preview.action', () => preview)
vi.mock('../actions/vote-post.action', () => ({ votePost: vi.fn() }))
vi.mock('../actions/vote-comment.action', () => ({ voteComment: vi.fn() }))
vi.mock('../actions/vote-thesis.action', () => ({ voteThesis: vi.fn() }))
vi.mock('../actions/vote-poll.action', () => ({ votePoll: vi.fn() }))

describe('PollCard (H-13)', () => {
  it('says why Explore shows it before the header, and carries its id for the impressions (specs/explore-v1)', () => {
    const poll = pollItem({ reason: { type: 'country', countryCode: 'AR' } })
    renderWithIntl(<PollCard poll={poll} />)
    const line = screen.getByText('Popular in Argentina')
    const article = screen.getByRole('article')
    expect(article.firstElementChild).toContainElement(line)
    expect(article).toHaveAttribute('data-content-id', poll.id)
    expect(article).toHaveAttribute('data-content-path', `/poll/${poll.id}`)
  })

  it('opens its page from its question (specs/poll-create PL-18)', () => {
    const poll = pollItem()
    renderWithIntl(<PollCard poll={poll} />)
    expect(screen.getByRole('link', { name: poll.question })).toHaveAttribute(
      'href',
      `/poll/${poll.id}`,
    )
    // The whole card too, as a post's: the article has no link role, the title is the keyboard's way.
    expect(screen.getByRole('heading', { level: 2, name: poll.question })).toBeInTheDocument()
  })

  it('leads "See all comments" to its page, no longer coming soon (PL-18)', async () => {
    preview.loadCommentsPreview.mockResolvedValue({
      ok: true,
      data: { preview: <p>First comment</p>, empty: false },
    })
    const poll = pollItem()
    renderWithIntl(<PollCard poll={poll} />)
    await userEvent.click(screen.getByRole('button', { name: /comment/i }))
    expect(await screen.findByRole('link', { name: 'See all comments' })).toHaveAttribute(
      'href',
      `/poll/${poll.id}`,
    )
  })

  it('offers "⋯" to feature it only on your own profile (specs/backend-answer-1020 BA-04)', () => {
    const name = 'Options for the poll Where does $BTC close 2026?'
    const { unmount } = renderWithIntl(<PollCard poll={pollItem()} />)
    expect(screen.queryByRole('button', { name })).toBeNull()
    unmount()
    renderWithIntl(
      <FeaturedMenuContext
        value={{ isFeatured: () => false, full: false, max: 3, pending: false, set: vi.fn() }}
      >
        <PollCard poll={pollItem()} menu />
      </FeaturedMenuContext>,
    )
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-haspopup', 'menu')
  })

  it('puts Join first, a faint rule, and the gray POLL badge last (PO, 2026-10-29)', () => {
    renderWithIntl(
      <PollCard
        poll={pollItem({ community: { ...pollItem().community!, viewerIsMember: false } })}
      />,
    )
    const join = screen.getByRole('button', { name: /join/i })
    // The word sits in its own span, inside the badge.
    const badge = screen.getByText('Poll').parentElement!
    const rule = badge.parentElement!.querySelector('[data-separator]')!
    const follows = Node.DOCUMENT_POSITION_FOLLOWING
    expect(join.compareDocumentPosition(rule) & follows).toBeTruthy()
    expect(rule.compareDocumentPosition(badge) & follows).toBeTruthy()
    expect(badge).toHaveClass('text-muted-foreground')
  })

  it('shows the question, options with their share and the totals', () => {
    renderWithIntl(<PollCard poll={pollItem()} />)

    expect(screen.getByRole('article', { name: 'Where does $BTC close 2026?' })).toBeInTheDocument()
    expect(screen.getByText('Poll')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('Closes in 4 days')).toBeInTheDocument()
  })

  it('hides the results until voting (ON_VOTE)', () => {
    const hidden = pollItem({
      resultsVisible: false,
      totalVotes: null,
      options: [
        { id: 'a', label: 'Yes', votes: null, share: null },
        { id: 'b', label: 'No', votes: null, share: null },
      ],
    })
    renderWithIntl(<PollCard poll={hidden} />)
    expect(screen.queryByText(/%/)).toBeNull()
    expect(screen.getByText('Vote to see the results')).toBeInTheDocument()
    expect(screen.queryByText(/votes/)).toBeNull()
  })

  it('shows a closed poll with its final results', () => {
    renderWithIntl(<PollCard poll={pollItem({ isClosed: true })} />)
    expect(screen.getByText('100 votes')).toBeInTheDocument()
    expect(screen.getByText('Closed')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  it('marks the viewer vote as pressed while it can still change', () => {
    renderWithIntl(<PollCard poll={pollItem({ viewerOptionId: 'b' })} />)
    expect(screen.getByRole('button', { name: /Below 150K/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('marks the viewer vote as text when the poll is read-only', () => {
    renderWithIntl(<PollCard poll={pollItem({ viewerOptionId: 'b', isClosed: true })} />)
    expect(screen.queryByRole('button', { name: /Below 150K/ })).toBeNull()
    expect(screen.getByText('(Your vote)').closest('li')).toHaveTextContent('Below 150K')
  })

  it('shows the community logo next to the question, or none without a community (FC-02)', () => {
    const { unmount } = renderWithIntl(<PollCard poll={pollItem()} />)
    expect(screen.getAllByTestId('user-avatar').at(-1)).toHaveTextContent('BT')
    unmount()
    renderWithIntl(<PollCard poll={pollItem({ community: null })} />)
    expect(screen.getAllByTestId('user-avatar')).toHaveLength(1)
  })

  it('shows how many comments the poll has, like a post (BC-03)', () => {
    renderWithIntl(<PollCard poll={pollItem({ commentCount: 12_400 })} />)
    const button = screen.getByRole('button', { name: '12,400 comments' })
    expect(button).toHaveTextContent('12.4K')
  })

  describe('sharing', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it("shares the link to its page, as a post's (specs/poll-create PL-21)", async () => {
      // A phone: the system's sheet, which gets the link itself.
      vi.stubGlobal(
        'matchMedia',
        (query: string) =>
          ({ matches: query === '(pointer: coarse)', addEventListener() {} }) as never,
      )
      const share = vi.fn().mockResolvedValue(undefined)
      stubNavigator({ share })
      const poll = pollItem()
      renderWithIntl(<PollCard poll={poll} />)
      await userEvent.click(screen.getByRole('button', { name: 'Share' }))
      expect(share).toHaveBeenCalledWith({ url: `${location.origin}/en/poll/${poll.id}` })
    })
  })

  it('is its own page in detail: the question as h1, its back button first, the comments below (PL-17)', () => {
    const poll = pollItem({ reason: { type: 'country', countryCode: 'AR' } })
    renderWithIntl(
      <PollCard poll={poll} variant="detail" leading={<button type="button">Back</button>} />,
    )
    expect(screen.getByRole('heading', { level: 1, name: poll.question })).toBeInTheDocument()
    const article = screen.getByRole('article')
    expect(within(article).getAllByRole('button')[0]).toHaveAccessibleName('Back')
    // The comment count points to the section below; no panel opens.
    expect(screen.getByRole('link', { name: /comment/i })).toHaveAttribute('href', '#comments')
    expect(screen.queryByRole('button', { expanded: false, name: /comment/i })).toBeNull()
    // No Explore reason and no impression on its own page.
    expect(screen.queryByText('Popular in Argentina')).toBeNull()
    expect(article).not.toHaveAttribute('data-content-id')
  })

  it('keeps POLL for screen readers when only its icon shows, on its page (T16)', () => {
    const { unmount } = renderWithIntl(<PollCard poll={pollItem()} variant="detail" />)
    expect(screen.getByText('Poll')).toHaveClass('sr-only')
    unmount()
    renderWithIntl(<PollCard poll={pollItem()} />)
    expect(screen.getByText('Poll')).not.toHaveClass('sr-only')
  })

  describe('its description (specs/poll-create Q9, PL-13)', () => {
    const long = Array.from({ length: 10 }, (_, i) => `Line ${i + 1}`).join('\n\n')

    it('shows it under the question as Markdown, with its mentions as links', () => {
      renderWithIntl(
        <PollCard
          poll={pollItem({
            description: 'The **halving** is done. Ask [#macro](asinko:community/macro).',
          })}
        />,
      )
      const question = screen.getByRole('heading', { name: 'Where does $BTC close 2026?' })
      const strong = screen.getByText('halving')
      expect(strong.tagName).toBe('STRONG')
      expect(
        question.compareDocumentPosition(strong) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
      expect(screen.getByRole('link', { name: 'macro' })).toHaveAttribute('href', '/hub/macro')
      expect(screen.queryByText('See more')).toBeNull()
    })

    it('clamps a long one in a feed and opens it with See more, without JavaScript', async () => {
      renderWithIntl(<PollCard poll={pollItem({ description: long })} />)
      const toggle = screen.getByText('See more')
      expect(toggle.closest('details')).not.toHaveAttribute('open')
      await userEvent.click(toggle)
      expect(toggle.closest('details')).toHaveAttribute('open')
    })

    it('shows it whole on its page', () => {
      renderWithIntl(<PollCard poll={pollItem({ description: long })} variant="detail" />)
      expect(screen.getByText('Line 10')).toBeInTheDocument()
      expect(screen.queryByText('See more')).toBeNull()
    })

    it('adds nothing without one', () => {
      renderWithIntl(<PollCard poll={pollItem({ description: null })} />)
      expect(screen.queryByText('See more')).toBeNull()
      expect(document.querySelector('.group\\/body')).toBeNull()
    })
  })
})
