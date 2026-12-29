// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_USER } from './demo-user'
import { PROFILES } from './fixtures/users'
import {
  acceptRequest,
  blockUser,
  countMessagesUnread,
  declineRequest,
  listConversations,
  listMessages,
  listRequests,
  openConversation,
  readConversation,
  resetMockMessages,
  SEEDED,
  sendMessage,
} from './messages'
import type { MockContext } from './types'

const context = (patch: Partial<MockContext> = {}): MockContext => ({
  params: {},
  query: {},
  body: undefined,
  ...patch,
})
const idOf = (username: string) => PROFILES.find((each) => each.username === username)!.id
const send = (id: string, body = 'hi') =>
  sendMessage(context({ params: { id }, body: { userId: DEMO_USER.id, body } }))
type Page = { items: { id: string; requestState: string | null }[]; nextCursor: string | null }

describe('direct messages mock (DC-08)', () => {
  beforeEach(resetMockMessages)

  it('lists the inbox without the requests received, newest first', () => {
    const { body } = listConversations(context()) as { body: Page }
    expect(body.items.map((each) => each.id)).toEqual([
      SEEDED.federico,
      SEEDED.maria,
      SEEDED.jeppe,
      SEEDED.deleted,
    ])
    const requests = listRequests(context()).body as Page
    expect(requests.items.map((each) => each.requestState)).toEqual(['RECEIVED'])
  })

  it('counts unread conversations, messages and requests', () => {
    expect(countMessagesUnread(context()).body).toEqual({
      conversations: 1,
      messages: 2,
      requests: 1,
    })
    readConversation(context({ params: { id: SEEDED.federico } }))
    expect(countMessagesUnread(context()).body).toMatchObject({ conversations: 0, messages: 0 })
  })

  it('pages the messages 50 at a time, newest first', () => {
    const first = listMessages(context({ params: { id: SEEDED.federico } })).body as {
      items: { body: string }[]
      nextCursor: string
    }
    expect(first.items).toHaveLength(50)
    expect(first.items[0]!.body).toBe('It broke the range 🚀')
    const second = listMessages(
      context({ params: { id: SEEDED.federico }, query: { cursor: first.nextCursor } }),
    ).body as { items: unknown[]; nextCursor: string | null }
    expect(second.items).toHaveLength(11)
    expect(second.nextCursor).toBeNull()
  })

  it('opens a request to whom does not follow back, with a single message', () => {
    const opened = openConversation(
      context({ body: { userId: DEMO_USER.id, targetUserId: idOf('esmev') } }),
    )
    expect(opened.status).toBe(201)
    const { id, requestState } = opened.body as { id: string; requestState: string }
    expect(requestState).toBe('SENT')
    expect(send(id).status).toBe(201)
    expect(send(id).body).toMatchObject({ error: { code: 'REQUEST_PENDING' } })
  })

  it('returns the existing conversation, and refuses whom the caller does not follow', () => {
    expect(
      openConversation(context({ body: { userId: DEMO_USER.id, targetUserId: idOf('maria') } })),
    ).toMatchObject({ status: 200, body: { id: SEEDED.maria, requestState: null } })
    expect(
      openConversation(
        context({ body: { userId: DEMO_USER.id, targetUserId: idOf('macropilar') } }),
      ),
    ).toMatchObject({ status: 403, body: { error: { code: 'NOT_FOLLOWING' } } })
    expect(
      openConversation(context({ body: { userId: idOf('maria'), targetUserId: idOf('maria') } })),
    ).toMatchObject({ status: 403 })
  })

  it('refuses a deleted account, an empty body and the 31st message in a minute', () => {
    expect(send(SEEDED.deleted).body).toMatchObject({ error: { code: 'RECIPIENT_UNAVAILABLE' } })
    expect(send(SEEDED.maria, '   ').status).toBe(422)
    expect(send(SEEDED.maria, 'x'.repeat(2001)).status).toBe(422)
    for (let i = 0; i < 30; i++) expect(send(SEEDED.maria).status).toBe(201)
    expect(send(SEEDED.maria).status).toBe(429)
  })

  it('accepting follows back; declining removes the request', () => {
    const accepted = acceptRequest(context({ params: { id: SEEDED.quantsimula } }))
    expect(accepted.body).toMatchObject({ requestState: null, isMutualFollow: true })
    expect(send(SEEDED.quantsimula).status).toBe(201)
    resetMockMessages()
    expect(declineRequest(context({ params: { id: SEEDED.quantsimula } })).status).toBe(204)
    expect((listRequests(context()).body as Page).items).toEqual([])
    expect(declineRequest(context({ params: { id: SEEDED.quantsimula } })).status).toBe(404)
  })

  it('a block hides the conversation and stops new ones', () => {
    const federico = idOf('federico')
    blockUser(context({ params: { userId: DEMO_USER.id, targetUserId: federico } }))
    const { body } = listConversations(context()) as { body: Page }
    expect(body.items.map((each) => each.id)).not.toContain(SEEDED.federico)
    expect(
      openConversation(context({ body: { userId: DEMO_USER.id, targetUserId: federico } })),
    ).toMatchObject({ status: 403, body: { error: { code: 'BLOCKED' } } })
  })

  it('keeps each account apart', () => {
    send(SEEDED.maria, 'only mine')
    const other = `mock-access.${idOf('maria')}.test`
    const theirs = listMessages(context({ params: { id: SEEDED.maria }, accessToken: other }))
      .body as { items: { body: string }[] }
    expect(theirs.items.map((each) => each.body)).not.toContain('only mine')
  })
})
