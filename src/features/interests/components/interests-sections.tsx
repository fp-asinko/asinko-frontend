import { JoinCard } from '@/components/organisms/auth-gate'
import { RESOURCE_ROW, ResourceIcon, ResourceRows } from '@/components/organisms/site-footer'
import { ColumnFit } from '@/components/molecules/column-fit'
import { HoverHint } from '@/components/molecules/hover-hint'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import type { RecentPlace } from '@/lib/recent-places'
import type { Interests } from '../interests.types'
import { AssetList } from './asset-list'
import { CommunityLink } from './community-link'
import { GroupList } from './group-list'
import { PeopleList } from './people-list'
import { RecentList } from './recent-list'
import { RecentLive } from './recent-live'
import { SidebarSection } from './sidebar-section'
import { SuggestedCommunities } from './suggested-communities'
import { CoinsIcon, HashIcon, PlusIcon, SparklesIcon, UsersIcon } from 'lucide-react'

const COLUMN_TITLE =
  'px-1 pt-1 pb-2 text-[0.6875rem] leading-[1.4] font-extrabold tracking-[0.08em] text-muted-foreground uppercase'

/**
 * The "Your interests" column as in the prototype (H-07). Pure render: data comes in. Without a
 * session the viewer sections would always be empty, so the column is the invitation to join
 * (specs/guest-sidebar) and the biggest communities (decided 2026-10-03).
 */
export function InterestsSections({
  interests,
  remembered = [],
  recent = [],
  owner = null,
  legalPublished = false,
}: {
  /** The legal pages are published (specs/launch-0104 LA-12): their links, not "Coming soon". */
  legalPublished?: boolean
  interests: Interests
  /** The sections this device left unlike they start (specs/sidebar-sections SS-08). */
  remembered?: string[]
  /** The groups and assets visited last, from this device's cookie (SS-01). */
  recent?: RecentPlace[]
  /** The viewer's id: "Recent" is theirs (SS-04). */
  owner?: string | null
}) {
  const t = useTranslations('interests')
  const links = useTranslations('siteFooter.links')
  // Its key, how it starts, and whether it arrives open: unlike it starts if this device says so.
  const section = (name: string, initialOpen = true) => ({
    name,
    initialOpen,
    defaultOpen: initialOpen !== remembered.includes(name),
  })
  // The company and what to discover, at the end of the column on every size, folded until opened
  // (specs/sidebar-resources RS-01 to RS-03, RS-12): the legal links, copyright and version are
  // the right column's footer (RS-13). Not a list: no "more", out of the sharing.
  const resources = (className?: string) => (
    <SidebarSection
      {...section('resources', false)}
      title={t('resources')}
      result={{ ok: true, data: [] }}
      className={className}
    >
      {() => (
        <ResourceRows
          // What to discover, as Reddit's "Best of": the only page that already exists, and that
          // only the Home's right column and the profile reached (RS-10).
          discover={
            <ul className="flex flex-col">
              <li className="flex">
                <CommunityLink href="/quiz" className={RESOURCE_ROW}>
                  <ResourceIcon icon={SparklesIcon} />
                  {links('quiz')}
                </CommunityLink>
              </li>
            </ul>
          }
        />
      )}
    </SidebarSection>
  )
  // An empty list hides Suggested; an error still shows (specs/sidebar-priority SP-01, SP-02).
  // The ones you moderate go to their own section (specs/sidebar-sections SS-06).
  const moderated = interests.groups.ok ? interests.groups.data.filter((g) => g.isModerator) : []
  const groups = interests.groups.ok
    ? { ok: true as const, data: interests.groups.data.filter((g) => !g.isModerator) }
    : interests.groups
  const hasSuggested = !interests.suggested.ok || interests.suggested.data.length > 0

  if (!interests.signedIn) {
    return (
      <>
        {/* The invitation to have an account, as Reddit (specs/guest-sidebar GS-01). */}
        <JoinCard legalPublished={legalPublished} />
        {/* Without suggestions, only the invitation (specs/sidebar-priority SP-02). */}
        {hasSuggested && (
          <>
            {/* A short, soft line: it separates without weighing (same as before Suggested). */}
            <hr className="mx-1 my-4 shrink-0 border-border/60" />
            <section aria-label={t('guestTitle')} className="flex flex-col">
              <p aria-hidden className={COLUMN_TITLE}>
                {t('guestTitle')}
              </p>
              {interests.suggested.ok ? (
                <SuggestedCommunities suggestions={interests.suggested.data} />
              ) : (
                <p className="px-1 type-meta text-muted-foreground">{t('error')}</p>
              )}
            </section>
          </>
        )}
        <hr className="mx-1 my-4 shrink-0 border-border/60" />
        {resources('mb-0')}
      </>
    )
  }

  return (
    // A size container (specs/sidebar-fill): its lists ask for the height there is.
    <section
      aria-label={t('title')}
      // Only the desktop column: the phone's panel keeps its natural height (out of scope).
      className="flex flex-col md:[container-type:size] md:h-full md:[container-name:column]"
    >
      <p aria-hidden className={COLUMN_TITLE}>
        {t('title')}
      </p>
      {/* The groups you moderate, above the others and not repeated in them (specs/sidebar-sections
          SS-06). Only if there is one. */}
      {moderated.length > 0 && (
        <SidebarSection
          {...section('moderation')}
          title={t('moderation')}
          result={{ ok: true, data: moderated }}
          more
        >
          {(groups, listId) => <GroupList id={listId} groups={groups} variant="moderation" />}
        </SidebarSection>
      )}
      {/* Groups, people, then assets (PO, 2026-10-21, specs/sidebar-fill SF-01). */}
      <SidebarSection
        {...section('groups')}
        title={t('groups')}
        result={groups}
        // "Not in any group yet" would be false for who moderates them all: then, only its header.
        empty={moderated.length > 0 ? undefined : t('empty.groups')}
        emptyIcon={<HashIcon />}
        more
        // In the header, right after the title (chevrons stay aligned), to save the column's
        // height (PO, 2026-11-12; specs/community-create CG-01). Shown even without groups.
        // The bubble is centered: the control sits near the column's left, so "end" would clip.
        action={
          <HoverHint label={t('createGroup')}>
            <Link
              href="/create-group"
              aria-label={t('createGroup')}
              className="flex size-6 tap items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PlusIcon aria-hidden className="size-3.5" strokeWidth={2} />
            </Link>
          </HoverHint>
        }
      >
        {(groups, listId) => <GroupList id={listId} groups={groups} />}
      </SidebarSection>
      <SidebarSection
        {...section('people')}
        title={t('people')}
        result={interests.people}
        empty={t('empty.people')}
        emptyIcon={<UsersIcon />}
        more
      >
        {(people, listId) => <PeopleList id={listId} people={people} />}
      </SidebarSection>
      <SidebarSection
        {...section('assets')}
        title={t('assets')}
        result={interests.assets}
        empty={t('empty.assets')}
        emptyIcon={<CoinsIcon />}
        more
      >
        {(assets, listId) => <AssetList id={listId} assets={assets} />}
      </SidebarSection>
      {/* At the bottom of the column (PO, 2026-11-10), after a short, soft line (as without a
          session): the space left goes above it. At least the line, its title and one whole
          item: below that, the column scrolls (SF-04). */}
      {/* Without suggestions it stays, empty: the space left, which the lists can take (SP-01). */}
      <div
        data-fit-room
        className={cn('flex flex-col md:flex-1 md:justify-end', hasSuggested && 'md:min-h-30.25')}
      >
        {hasSuggested && (
          <>
            <hr className="mx-1 mb-4 shrink-0 border-border/60" />
            {/* At most the height left, whole items only (SF-02). */}
            <SidebarSection
              {...section('suggested')}
              title={t('suggested')}
              result={interests.suggested}
              fill
              className="mb-0"
            >
              {(suggestions) => <SuggestedCommunities suggestions={suggestions} />}
            </SidebarSection>
          </>
        )}
      </div>
      {/* After the space left (RS-04): opened, it takes from there, and the lists give rows. The
          line above Suggested separates both; without Suggested, its own. */}
      {!hasSuggested && <hr className="mx-1 mb-4 shrink-0 border-border/60" />}
      {/* What was visited last, at the end before Resources (specs/sidebar-sections SS-01, SS-15).
          Hidden while it has nothing: the listener stays, so the first visit shows it without a
          reload (SS-03). */}
      {owner && (
        <SidebarSection
          {...section('recent')}
          keepMounted
          title={t('recent')}
          result={{ ok: true, data: recent }}
          more
          className={cn('hidden has-[[data-fit-list]>li]:block', hasSuggested && 'mt-3')}
        >
          {(items, listId) => (
            <RecentLive owner={owner} id={listId}>
              <RecentList id={listId} items={items} />
            </RecentLive>
          )}
        </SidebarSection>
      )}
      {/* Right after a shown Recent, its own margin is the air (SS-15). */}
      {resources(cn('mb-0', hasSuggested && 'mt-3', '[section:has([data-fit-list]>li)+&]:mt-0'))}
      {/* Shares the height left among the lists, groups first (specs/sidebar-priority SP-03). */}
      <ColumnFit />
    </section>
  )
}
