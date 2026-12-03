// By its path, not a feature's index (seo.md).
import {
  NotificationsPage,
  notificationsMetadata,
} from '@/features/notifications/components/notifications-page'
import { parseNotificationFilter } from '@/features/notifications/schemas/notifications-query.schema'
import { safeLocale } from '@/i18n/safe-locale'

// The notifications (specs/notifications-center): the same word in every locale. Outside (main) and
// without loading.tsx: it redirects without a session, before sending anything.
export const generateMetadata = notificationsMetadata

export default async function NotificationsRoute({
  params,
  searchParams,
}: PageProps<'/[locale]/notifications'>) {
  const [{ locale }, query] = await Promise.all([params, searchParams])
  return (
    <NotificationsPage locale={safeLocale(locale)} filter={parseNotificationFilter(query.filter)} />
  )
}
