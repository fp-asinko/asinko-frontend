import 'server-only'
import { getViewer } from '@/lib/session'
import { getUnreadCount } from './notifications-api'

const HEADERS = { 'Cache-Control': 'private, no-store' }

/**
 * GET /api/notifications/unread: the viewer's own number, 0 without a session. If the backend
 * fails, a 503 and the bell keeps what it had.
 */
export async function answerUnread(): Promise<Response> {
  if (!(await getViewer())) return Response.json({ count: 0 }, { headers: HEADERS })
  const result = await getUnreadCount()
  return result.ok
    ? Response.json({ count: result.data }, { headers: HEADERS })
    : new Response(null, { status: 503, headers: HEADERS })
}
