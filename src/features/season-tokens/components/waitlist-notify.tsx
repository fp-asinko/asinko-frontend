import { Skeleton } from '@/components/ui/skeleton'
import { getWaitlistStatus } from '../lib/waitlist-api'
import { NotifyLaunchButton } from './notify-launch-button'

/**
 * The banner's button with the viewer's place on the list (ST-08 to ST-12). The page wraps it in a
 * Suspense with `NotifyLaunchSkeleton`: a slow list never holds the right column back.
 */
export async function WaitlistNotify() {
  return <NotifyLaunchButton status={await getWaitlistStatus()} />
}

/** The button's place while the list answers, the same height (no layout shift). */
export function NotifyLaunchSkeleton() {
  return <Skeleton className="h-11 w-44 rounded-full bg-primary-foreground/10 dark:bg-muted" />
}
