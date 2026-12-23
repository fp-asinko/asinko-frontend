'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { AsideCard } from '@/components/molecules/aside-card'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { cn } from '@/lib/utils'
import type { CommunityPage } from '../../../communities.types'
import { draftToWidget, type PreviewWidget, type WidgetDraft } from '../../../lib/widget-drafts'
import { EditWidgetsContext } from '../../moderation-context'
import { ButtonsWidgetBody } from '../buttons-widget'
import { CalendarWidgetBody } from '../calendar-widget'
import { CommunityAbout } from '../community-about'
import { ImagesWidgetBody } from '../images-widget'
import { RulesWidgetBody } from '../rules-widget'
import { TextWidgetBody } from '../text-widget'

/** What "Community details" shows: the group's page has it. */
export type PreviewAbout = Pick<
  CommunityPage,
  'slug' | 'handle' | 'subtitle' | 'description' | 'rules' | 'mainUrl' | 'createdAt' | 'memberCount'
>

function Body({ widget }: { widget: PreviewWidget }) {
  switch (widget.type) {
    case 'TEXT':
      // Plain, with its line breaks: the Markdown is drawn on the server (Q3).
      return <TextWidgetBody markdown={<p className="whitespace-pre-line">{widget.body}</p>} />
    case 'RULES':
      return <RulesWidgetBody widget={widget} />
    case 'BUTTONS':
      return <ButtonsWidgetBody widget={widget} />
    case 'IMAGES':
      return <ImagesWidgetBody widget={widget} />
    case 'CALENDAR':
      return <CalendarWidgetBody widget={widget} />
  }
}

/**
 * The group's right column as it will look, in the panel of "Edit widgets" (specs/edit-widgets-
 * style EW-07 to EW-09): "Community details" and each draft in its order, with what is being
 * written. Nothing in it can be touched or focused (inert) and the screen reader hears only its
 * name: the window already says it all. The widget being edited is outlined and brought into view.
 */
export function WidgetsPreview({
  about,
  drafts,
  editing,
  label,
  className,
}: {
  about: PreviewAbout
  drafts: WidgetDraft[]
  /** The key of the draft being edited. */
  editing?: string
  /** Its name; without it, whoever holds it names it (the window's panel does). */
  label?: string
  className?: string
}) {
  const t = useTranslations('communities.widgets')
  const ids = 'widgets-preview'
  const marked = useRef<HTMLDivElement>(null)
  useEffect(() => {
    marked.current?.scrollIntoView?.({ block: 'nearest' })
  }, [editing])
  // A Rules widget says them better: the details card does not repeat them (CW-05).
  const hasRules = drafts.some((draft) => draft.type === 'RULES')
  const Wrapper = label ? 'section' : 'div'

  return (
    <Wrapper aria-label={label} className={className}>
      <div aria-hidden inert className="flex flex-col gap-3 text-foreground">
        {/* No "Turn into a widget" here: the window is already open. */}
        <EditWidgetsContext value={null}>
          <CommunityAbout
            page={hasRules ? { ...about, rules: null } : about}
            idPrefix={`${ids}-about`}
            showDescription={false}
          />
        </EditWidgetsContext>
        {drafts.map((draft) => {
          const widget = draftToWidget(draft)
          return (
            <div
              key={draft.key}
              ref={draft.key === editing ? marked : undefined}
              data-editing={draft.key === editing || undefined}
              className="rounded-xl data-editing:ring-2 data-editing:ring-primary-foreground/70 dark:data-editing:ring-foreground/50"
            >
              <AsideCard id={`${ids}-${draft.key}`} title={draft.title || t(`types.${draft.type}`)}>
                {widget ? (
                  <Body widget={widget} />
                ) : draft.type === 'COMMUNITIES' ? (
                  <ul className="flex flex-col gap-1">
                    {draft.communities.map((community) => (
                      <li key={community.id} className="flex min-h-11 items-center gap-2.5 px-1">
                        <UserAvatar
                          name={community.handle}
                          colorKey={community.slug}
                          imageUrl={community.avatarUrl}
                          size="md"
                          className={cn(!community.handle.startsWith('@') && 'rounded-md')}
                        />
                        <span className="min-w-0 truncate type-small font-bold">
                          {community.handle}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </AsideCard>
            </div>
          )
        })}
      </div>
    </Wrapper>
  )
}
