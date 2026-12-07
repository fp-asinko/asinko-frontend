'use client'

import dynamic from 'next/dynamic'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * The notifications' preferences for a page (Settings, specs/profile-menu PM-11): deferred, as in
 * the bell's panel. They bring sonner, which never travels with what a page loads first (seo.md):
 * imported directly, Settings weighed 248 KB.
 */
export const NotificationSettingsLoader = dynamic(
  () => import('./notification-settings').then((module) => module.NotificationSettings),
  {
    ssr: false,
    loading: () => (
      <div aria-hidden className="flex flex-col gap-3 p-2">
        {[0, 1, 2, 3].map((each) => (
          <Skeleton key={each} className="h-10 rounded-lg" />
        ))}
      </div>
    ),
  },
)
