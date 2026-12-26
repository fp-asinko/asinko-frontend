import { useFormatter, useTranslations } from 'next-intl'
import type { FeedTeaser } from '../onboarding.types'

/**
 * A post in "Your feed, a preview" (specs/onboarding OB3-17, R3-6): its group and author, its
 * title (only its type without one) and its short figure. Text, not a link: the onboarding takes
 * no one out of the modal. Drawn for the dark panel.
 */
export function FeedTeaserCard({ teaser, now }: { teaser: FeedTeaser; now: Date }) {
  const t = useTranslations('onboarding.aside')
  const format = useFormatter()
  const meta: string[] = []
  if (teaser.type === 'POST') {
    if (teaser.score !== null) meta.push(t('votes', { count: teaser.score }))
    if (teaser.commentCount !== null) meta.push(t('comments', { count: teaser.commentCount }))
  } else if (teaser.type === 'THESIS') {
    if (teaser.conviction !== null) meta.push(t('conviction', { level: String(teaser.conviction) }))
    if (teaser.deadline !== null) {
      // In days, as the spec says it ("ends in 30 days"), not "in 4 weeks".
      const when = format.relativeTime(new Date(teaser.deadline), { now, unit: 'day' })
      meta.push(t('ends', { when }))
    }
  } else if (teaser.voteCount !== null) {
    meta.push(t('votes', { count: teaser.voteCount }))
  }

  return (
    <li className="flex flex-col gap-1.5 rounded-xl bg-muted p-3 motion-safe:animate-pop-in">
      {(teaser.communityHandle || teaser.authorHandle) && (
        <p className="flex min-w-0 items-center gap-1.5 type-meta text-muted-foreground">
          {teaser.communityHandle && (
            <span className="min-w-0 truncate font-bold text-foreground">
              {teaser.communityHandle}
            </span>
          )}
          {teaser.authorHandle && (
            <span className="min-w-0 truncate">
              {teaser.communityHandle ? `· ${teaser.authorHandle}` : teaser.authorHandle}
            </span>
          )}
        </p>
      )}
      {teaser.title && (
        <p className="line-clamp-2 type-small font-semibold break-words">{teaser.title}</p>
      )}
      <p className="flex flex-wrap items-center gap-2 type-caption text-muted-foreground">
        <span className="inline-flex h-4.5 items-center rounded-full bg-border-strong px-2 font-semibold text-foreground">
          {t(`type.${teaser.type}`)}
        </span>
        {meta.join(' · ')}
      </p>
    </li>
  )
}
