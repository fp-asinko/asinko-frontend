import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotificationsLoadMore } from './notifications-load-more'

const action = vi.hoisted(() => ({ loadMoreNotifications: vi.fn() }))
vi.mock('../actions/load-more-notifications.action', () => action)

it('asks for the next page of the same filter (NC-05)', async () => {
  action.loadMoreNotifications.mockResolvedValue({
    ok: true,
    data: { items: <li>Next</li>, count: 1, nextCursor: null },
  })
  renderWithIntl(<NotificationsLoadMore filter="unread" cursor="c2" />)
  await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
  expect(await screen.findByText('Next')).toBeInTheDocument()
  expect(action.loadMoreNotifications).toHaveBeenCalledWith({
    filter: 'unread',
    cursor: 'c2',
    locale: 'en',
  })
  expect(screen.getByRole('status')).toHaveTextContent('1 more notification loaded')
})
