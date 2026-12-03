import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { UnreadCount } from './unread-count'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const api = vi.hoisted(() => ({ getUnreadCount: vi.fn() }))
vi.mock('../lib/notifications-api', () => api)

describe('UnreadCount (NC-02)', () => {
  it('draws the server’s number, or nothing when it fails', async () => {
    api.getUnreadCount.mockResolvedValueOnce({ ok: true, data: 4 })
    const { unmount } = renderWithIntl(await UnreadCount())
    expect(screen.getByText('4')).toBeInTheDocument()
    unmount()
    api.getUnreadCount.mockResolvedValueOnce({ ok: false })
    const { container } = renderWithIntl(await UnreadCount())
    expect(container).toBeEmptyDOMElement()
  })
})
