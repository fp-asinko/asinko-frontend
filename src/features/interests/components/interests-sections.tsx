import { JoinCard } from '@/components/organisms/auth-gate'
import { ColumnFit } from '@/components/molecules/column-fit'
import { HoverHint } from '@/components/molecules/hover-hint'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import type { Interests } from '../interests.types'
import { AssetList } from './asset-list'
import { GroupList } from './group-list'
import { PeopleList } from './people-list'
import { SidebarSection } from './sidebar-section'
import { SuggestedCommunities } from './suggested-communities'
import { CoinsIcon, HashIcon, PlusIcon, UsersIcon } from 'lucide-react'

const COLUMN_TITLE =
  'px-1 pt-1 pb-2 text-[0.6875rem] leading-[1.4] font-extrabold tracking-[0.08em] text-muted-foreground uppercase'

/**
 * The "Your interests" column as in the prototype (H-07). Pure render: data comes in. Without a
 * session the viewer sections would always be empty, so the column is the invitation to join
 * (specs/guest-sidebar) and the biggest communities (decided 2026-10-03).
 */
export function InterestsSections({ interests }: { interests: Interests }) {
  const t = useTranslations('interests')
  // An empty list hides Suggested; an error still shows (specs/sidebar-priority SP-01, SP-02).
  const hasSuggested = !interests.suggested.ok || interests.suggested.data.length > 0

  if (!interests.signedIn) {
    return (
      <>
        {/* The invitation to have an account, as Reddit (specs/guest-sidebar GS-01). */}
        <JoinCard />
        {/* Without suggestions, only the invitation (specs/sidebar-priority SP-02). */}
        {hasSuggested && (
          <>
            {/* A short, soft line: it separates without weighing (same as before Suggested). */}
            <hr className="mx-1 my-6 shrink-0 border-border/60" />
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
      {/* Groups, people, then assets (PO, 2026-10-21, specs/sidebar-fill SF-01). */}
      <SidebarSection
        title={t('groups')}
        result={interests.groups}
        empty={t('empty.groups')}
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
        title={t('people')}
        result={interests.people}
        empty={t('empty.people')}
        emptyIcon={<UsersIcon />}
        more
      >
        {(people, listId) => <PeopleList id={listId} people={people} />}
      </SidebarSection>
      <SidebarSection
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
            <hr className="mx-1 mb-6 shrink-0 border-border/60" />
            {/* At most the height left, whole items only (SF-02). */}
            <SidebarSection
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
      {/* Shares the height left among the lists, groups first (specs/sidebar-priority SP-03). */}
      <ColumnFit />
    </section>
  )
}
