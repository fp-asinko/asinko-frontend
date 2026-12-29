import 'server-only'
import { getViewer } from '@/lib/session'
import { getMessagesUnread } from './messages-api'

const HEADERS = { 'Cache-Control': 'private, no-store' }

/**
 * GET /api/messages/unread (DM-02, DM-03): the icon's number (conversations with something unread
 * plus the requests received), the unread messages, which tell an open conversation that
 * something arrived, and the requests, for the inbox's entry to them (DM-10). Zeros without a session; a 503 if the backend fails, and the icon keeps what
 * it had.
 */
export async function answerMessagesUnread(): Promise<Response> {
  if (!(await getViewer())) {
    return Response.json({ count: 0, messages: 0, requests: 0 }, { headers: HEADERS })
  }
  const result = await getMessagesUnread()
  if (!result.ok) return new Response(null, { status: 503, headers: HEADERS })
  const { conversations, messages, requests } = result.data
  return Response.json(
    { count: conversations + requests, messages, requests },
    { headers: HEADERS },
  )
}
