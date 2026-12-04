import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import { CommentComposer } from './comment-composer'
import { CommentThread } from './comment-thread'
import { PendingThreadComments } from './pending-thread-comments'

const actions = vi.hoisted(() => ({ createComment: vi.fn() }))
vi.mock('@/lib/mentions/search-mentions.action', () => ({ searchMentions: vi.fn() }))
vi.mock('@/components/molecules/mention-assist', () => ({ MentionField: () => null }))
vi.mock('../actions/create-comment.action', () => actions)

const POST = '00000000-0000-4000-8000-000000000999'

function renderThread(viewerName: string | null) {
  actions.createComment.mockReturnValue(new Promise(() => {}))
  return renderWithIntl(
    <AuthGateProvider signedIn viewerAvatar={<span>avatar</span>} viewerName={viewerName}>
      <CommentThread>
        <CommentComposer target={{ kind: 'post', id: POST }} />
        <ul>
          <PendingThreadComments
            parentId={null}
            itemClassName="thread-item"
            actions={<div>greyed actions</div>}
          />
          <PendingThreadComments parentId="other" actions={<div>other actions</div>} />
        </ul>
      </CommentThread>
    </AuthGateProvider>,
  )
}

async function sendComment(text: string) {
  await userEvent.type(screen.getByRole('textbox', { name: 'Join the conversation' }), text)
  await userEvent.click(screen.getByRole('button', { name: 'Comment' }))
}

describe('PendingThreadComments (PO 2026-12-04)', () => {
  it('shows a comment on its way with its final shape: who, Sending… and its actions', async () => {
    renderThread('maria')
    await sendComment('My take')

    const item = screen.getByText('My take').closest('li')!
    expect(item).toHaveAttribute('aria-busy', 'true')
    expect(item).toHaveClass('thread-item')
    for (const text of ['avatar', '@maria', 'Sending…', 'greyed actions']) {
      expect(within(item).getByText(text)).toBeVisible()
    }
    // Only under its own parent.
    expect(screen.queryByText('other actions')).not.toBeInTheDocument()
  })

  it('says You while the account has no username yet', async () => {
    renderThread(null)
    await sendComment('My take')
    expect(within(screen.getByText('My take').closest('li')!).getByText('You')).toBeVisible()
  })
})
