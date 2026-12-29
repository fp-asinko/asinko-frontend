import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NavLink } from '@/components/molecules/nav-link'
import { setUnread } from '@/lib/notifications/unread-store'
import { setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { UnreadBadge, UnreadBadgeView } from './unread-badge'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const bell = (initial: number) => (
  <NavLink
    href="/notifications"
    label="Notifications"
    icon={<svg />}
    variant="icon"
    badge={<UnreadBadge initial={initial} />}
  />
)

describe('UnreadBadge (NC-02, NC-03)', () => {
  beforeEach(() => setPathname('/'))
  afterEach(() => vi.unstubAllGlobals())

  it('is read after the link’s name', () => {
    renderWithIntl(bell(3))
    expect(screen.getByRole('link', { name: 'Notifications, 3 unread' })).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('shows 9+ over nine, and nothing with none', () => {
    const { unmount } = renderWithIntl(bell(12))
    expect(screen.getByText('9+')).toBeInTheDocument()
    unmount()
    renderWithIntl(bell(0))
    expect(screen.getByRole('link', { name: 'Notifications' })).toBeInTheDocument()
  })

  it('follows what happens in the page, on both bells', () => {
    renderWithIntl(
      <>
        {bell(3)}
        {bell(3)}
      </>,
    )
    act(() => setUnread(1))
    expect(screen.getAllByRole('link', { name: 'Notifications, 1 unread' })).toHaveLength(2)
  })

  it('asks again, once, when the person comes back to the tab after a while', async () => {
    const fetched = vi.fn(async () => Response.json({ count: 7 }))
    vi.stubGlobal('fetch', fetched)
    renderWithIntl(
      <>
        {bell(3)}
        {bell(3)}
      </>,
    )
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
    now.mockRestore()
    expect(await screen.findAllByText('7')).toHaveLength(2)
    expect(fetched).toHaveBeenCalledExactlyOnceWith('/api/notifications/unread')
  })
})

describe('UnreadBadgeView (specs/direct-messages DM-02)', () => {
  it('draws nothing at 0 and 9+ from 10, read after the name', () => {
    const { container, rerender } = renderWithIntl(<UnreadBadgeView count={0} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<UnreadBadgeView count={12} />)
    expect(screen.getByText('9+')).toBeInTheDocument()
    expect(screen.getByText(', 12 unread')).toBeInTheDocument()
  })
})
