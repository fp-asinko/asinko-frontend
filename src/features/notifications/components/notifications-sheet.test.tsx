import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotificationsSheet } from './notifications-sheet'

// Each view's content has its own tests: here, only how the panel moves between them.
vi.mock('./notifications-panel', () => ({ NotificationsPanel: () => <p>the list</p> }))
vi.mock('./notification-settings', () => ({
  NotificationSettings: () => <p>the preferences</p>,
}))

const sheet = (open = true) => (
  <NotificationsSheet open={open} onOpenChange={vi.fn()} returnFocusTo={createRef()} />
)

beforeEach(() => vi.resetAllMocks())

describe('NotificationsSheet: the list and the preferences (specs/notification-settings NS-01)', () => {
  it('goes from the gear to the preferences and back, the focus on each title', async () => {
    renderWithIntl(sheet())
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.getByText('the list')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Notification preferences' }))
    expect(screen.getByRole('dialog', { name: 'Notification preferences' })).toBeInTheDocument()
    expect(screen.getByText('the preferences')).toBeInTheDocument()
    expect(screen.queryByText('the list')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Notification preferences' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Back to notifications' }))
    expect(screen.getByText('the list')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Notification preferences' })).toHaveFocus()
  })

  it('starts with the list when it opens again', async () => {
    const { rerender } = renderWithIntl(sheet())
    await userEvent.click(screen.getByRole('button', { name: 'Notification preferences' }))
    rerender(sheet(false))
    rerender(sheet(true))
    expect(await screen.findByText('the list')).toBeInTheDocument()
    expect(screen.queryByText('the preferences')).toBeNull()
  })
})
