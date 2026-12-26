import {
  CameraIcon,
  EyeIcon,
  HandshakeIcon,
  ImageIcon,
  LinkIcon,
  MapPinIcon,
  MessageCircleQuestionIcon,
  NotebookPenIcon,
  UserRoundPlusIcon,
  UsersIcon,
  PinIcon,
  SparklesIcon,
  TypeIcon,
  type LucideIcon,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { quizPath } from '@/i18n/quiz-path'
import type { Locale } from '@/i18n/routing'
import { HideableChecklist, HideChecklistButton } from './hideable-checklist'
import { GROUPS_GOAL, type ProfileStep } from '../lib/profile-steps'
import { EditProfilePrompt } from './edit-profile-button'
import { OnboardingPrompt } from './onboarding-prompt'

const ICONS: Record<ProfileStep['id'], LucideIcon> = {
  questions: MessageCircleQuestionIcon,
  groups: UsersIcon,
  people: UserRoundPlusIcon,
  quiz: SparklesIcon,
  avatar: CameraIcon,
  headline: TypeIcon,
  bio: NotebookPenIcon,
  location: MapPinIcon,
  links: LinkIcon,
  openTo: HandshakeIcon,
  banner: ImageIcon,
  featured: PinIcon,
}

/** How many suggestions show at once, as LinkedIn's "Suggested for you". */
const SHOWN = 2

const OUTLINE_PILL =
  'inline-flex h-11 tap items-center rounded-full border border-input px-4 type-action outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9'

/**
 * "Complete your profile", only for you (specs/profile-showcase PS-01 to PS-03), as LinkedIn's
 * "Suggested for you": how many of the ten steps are done, with a bar, and the next two as
 * cards, each with what to do. Groups and people open the onboarding in the account modal (specs/onboarding OB-13 rev. 2); a
 * field's step opens "Edit profile" there; featuring leads to your posts, where "⋯" does it. "Hide" closes it in this browser, leaving Undo in its place (PS-13).
 * All done, nothing.
 */
export function ProfileChecklist({
  steps,
  postsPath,
  groupCount,
}: {
  steps: ProfileStep[]
  postsPath: string
  /** The groups joined, for "Join groups (1 of 3)". */
  groupCount: number
}) {
  const t = useTranslations('communities.checklist')
  const locale = useLocale() as Locale
  const done = steps.filter((step) => step.done).length
  const next = steps.filter((step) => !step.done).slice(0, SHOWN)
  if (next.length === 0) return null

  return (
    <HideableChecklist hiddenText={t('hidden')} undoLabel={t('undo')}>
      <section aria-labelledby="checklist-title" className="border-b px-4 py-4 sm:px-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="checklist-title" className="type-post-title">
              {t('title')}
            </h2>
            <p className="mt-0.5 flex items-center gap-1 type-meta text-muted-foreground">
              <EyeIcon aria-hidden className="size-3.5" />
              {t('onlyYou')}
            </p>
          </div>
          <HideChecklistButton label={t('hide')} />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div
            role="progressbar"
            aria-label={t('progressLabel')}
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={done}
            aria-valuetext={t('progress', { done, total: steps.length })}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(done / steps.length) * 100}%` }}
            />
          </div>
          <span aria-hidden className="shrink-0 type-meta text-muted-foreground tabular-nums">
            {t('progress', { done, total: steps.length })}
          </span>
        </div>

        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {next.map((step) => {
            const Icon = ICONS[step.id]
            return (
              <li key={step.id} className="flex flex-col gap-3 rounded-lg border p-3.5">
                <div className="flex gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-4.5"
                  >
                    <Icon />
                  </span>
                  <div className="min-w-0">
                    <h3 className="type-small font-bold">{t(`steps.${step.id}.title`)}</h3>
                    <p className="mt-0.5 type-meta text-muted-foreground">
                      {step.quiz
                        ? t('steps.quiz.body', { total: step.quiz.total })
                        : t(`steps.${step.id}.body`)}
                    </p>
                  </div>
                </div>
                <div className="mt-auto">
                  {step.quiz ? (
                    <Link href={quizPath(locale)} className={OUTLINE_PILL}>
                      {step.quiz.answered > 0 ? t('steps.quiz.resume') : t('steps.quiz.action')}
                    </Link>
                  ) : step.onboarding ? (
                    <OnboardingPrompt step={step.onboarding} className={OUTLINE_PILL}>
                      {step.id === 'groups'
                        ? t('steps.groups.action', {
                            count: Math.min(groupCount, GROUPS_GOAL),
                            goal: GROUPS_GOAL,
                          })
                        : t(`steps.${step.id}.action`)}
                    </OnboardingPrompt>
                  ) : step.field ? (
                    <EditProfilePrompt field={step.field} variant="pill">
                      {t(`steps.${step.id}.action`)}
                    </EditProfilePrompt>
                  ) : (
                    <Link href={postsPath} className={OUTLINE_PILL}>
                      {t(`steps.${step.id}.action`)}
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </HideableChecklist>
  )
}
