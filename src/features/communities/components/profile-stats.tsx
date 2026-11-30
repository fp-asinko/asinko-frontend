import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { ProfileDetails } from '../communities.types'
import { Strong } from './community-stats'
import { FollowCounts } from './follow-counts'

// Its own file: community-stats also serves a group's header, which needs no FollowCounts (JS
// budget, seo.md).

/**
 * Under a person's name: followers and following, which open their lists (specs/follow-lists
 * FL-01). The rest of the numbers are in the profile's card (specs/profile-aside PA-02).
 */
export function ProfileStats({
  profile,
  className,
}: {
  profile: Pick<ProfileDetails, 'id' | 'username' | 'isSelf' | 'followerCount' | 'followingCount'>
  className?: string
}) {
  const t = useTranslations('communities.profile')
  const b = (chunks: ReactNode) => <Strong>{chunks}</Strong>

  return (
    <p className={cn('flex flex-wrap gap-x-5 gap-y-1 type-meta text-muted-foreground', className)}>
      <FollowCounts
        userId={profile.id}
        handle={`@${profile.username}`}
        isSelf={profile.isSelf}
        followers={t.rich('followers', { count: profile.followerCount, b })}
        following={t.rich('following', { count: profile.followingCount, b })}
      />
    </p>
  )
}
