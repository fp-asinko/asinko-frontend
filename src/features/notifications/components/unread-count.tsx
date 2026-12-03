// By its path: the shell's index would bring it all along (seo.md).
import { UnreadBadge } from '@/components/organisms/app-shell/unread-badge'
import { getUnreadCount } from '../lib/notifications-api'

/** A bell's number, from the server (NC-02). If it fails, none until the next request. */
export async function UnreadCount() {
  const result = await getUnreadCount()
  return <UnreadBadge initial={result.ok ? result.data : 0} />
}
