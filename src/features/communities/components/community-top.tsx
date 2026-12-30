import { useTranslations } from 'next-intl'
import type { CommunityPage, ProfileDetails } from '../communities.types'
import { toEditableProfile } from '../lib/editable-profile'
import { CommunityDetails } from './community-details'
import { CommunityHeader } from './community-header'
import { EditProfileButton, EditProfileProvider } from './edit-profile-button'
import { FounderMark } from './founder-mark'
import { MessageButton } from './message-button'
import { OpenToCard } from './open-to-card'
import { ProfileIntro } from './profile-intro'
import { ProfileStats } from './profile-stats'

// The top of an asset's page and a profile's. Its own file: a group's page imports the header and
// community-route-page, never the profile's client parts (editing it, following counts), which only
// travel with the profile's page (JS budget, seo.md).

/** The top of a community's page: header and details (specs/community-pages). */
export function CommunityTop({ page, profile }: { page: CommunityPage; profile?: ProfileDetails }) {
  return (
    <>
      {profile ? <ProfileHeader page={page} profile={profile} /> : <CommunityHeader page={page} />}
      <CommunityDetails page={page} profile={profile} />
    </>
  )
}

/**
 * A profile's header (specs/community-pages § 12): the community header with the profile's parts,
 * and on your own, editing it (specs/profile-edit PE-01).
 */
export function ProfileHeader({ page, profile }: { page: CommunityPage; profile: ProfileDetails }) {
  const t = useTranslations('communities.profile')
  const header = (
    <CommunityHeader
      page={page}
      profile={profile}
      profileParts={{
        edit: <EditProfileButton />,
        intro: <ProfileIntro profile={profile} />,
        stats: <ProfileStats profile={profile} className="mt-3" />,
        openTo: <OpenToCard values={profile.openTo} isSelf={profile.isSelf} />,
        founder: profile.founder ? <FounderMark label={t('founder')} /> : undefined,
        message: profile.isSelf ? undefined : (
          <MessageButton
            slug={page.slug}
            following={page.viewerMembership !== null}
            target={{
              userId: profile.id,
              username: profile.username,
              displayName: profile.displayName,
              avatarUrl: profile.avatarUrl,
            }}
          />
        ),
      }}
    />
  )
  if (!profile.isSelf) return header
  return <EditProfileProvider profile={toEditableProfile(profile)}>{header}</EditProfileProvider>
}
