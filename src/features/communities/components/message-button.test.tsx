import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JoinedProvider, useJoined } from '@/components/organisms/join'
import { closeMessages, getMessagesState } from '@/lib/messages/messages-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { MessageButton } from './message-button'

const target = {
  userId: '00000000-0000-4000-8000-000000000001',
  username: 'federico',
  displayName: null,
  avatarUrl: null,
}

/** Follows and unfollows through the shared state, as Follow does. */
function Toggle({ slug }: { slug: string }) {
  const joined = useJoined()
  return (
    <>
      <button type="button" onClick={() => joined.mark(slug)}>
        follow
      </button>
      <button type="button" onClick={() => joined.markLeft(slug)}>
        unfollow
      </button>
    </>
  )
}

function renderButton(following: boolean) {
  renderWithIntl(
    <JoinedProvider>
      <Toggle slug="u-federico" />
      <MessageButton slug="u-federico" following={following} target={target} />
    </JoinedProvider>,
  )
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
})
afterEach(() => {
  closeMessages()
  vi.unstubAllGlobals()
})

describe('MessageButton (specs/direct-messages DM-26, DM-27)', () => {
  it('opens the window toward the person you follow', async () => {
    renderButton(true)
    await userEvent.click(screen.getByRole('button', { name: 'Message @federico' }))
    expect(getMessagesState()).toMatchObject({ open: true, target })
  })

  it('goes away when you unfollow, and comes back when you follow', async () => {
    renderButton(true)
    await userEvent.click(screen.getByRole('button', { name: 'unfollow' }))
    expect(screen.queryByRole('button', { name: 'Message @federico' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'follow' }))
    expect(screen.getByRole('button', { name: 'Message @federico' })).toBeInTheDocument()
  })

  it('is not there for someone you do not follow', () => {
    renderButton(false)
    expect(screen.queryByRole('button', { name: 'Message @federico' })).not.toBeInTheDocument()
  })
})
