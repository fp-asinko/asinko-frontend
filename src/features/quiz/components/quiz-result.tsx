import { useTranslations } from 'next-intl'
import { useState, type Ref } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Link } from '@/i18n/navigation'
import { compareDimensions } from '../lib/quiz-progress'
import type { QuizDimension, QuizResult as Result } from '../quiz.types'
import { DimensionCompare } from './dimension-compare'
import { InvestorPortrait } from './investor-portrait'
import { PRIMARY_PILL, QUIET_PILL, SCREEN_TITLE } from './pills'
import { SimilarityRanking } from './similarity-ranking'

/**
 * The result (QZ-11 to QZ-13): the investor with the sharp photo and its license (or the "?"), how
 * alike, your dimensions beside theirs and the 5 closest. "Redo the quiz" asks first; failing, the
 * error stays in the confirmation. "See my profile" goes to your own.
 */
export function QuizResult({
  result,
  dimensions,
  profilePath,
  onRedo,
  titleRef,
}: {
  result: Result
  dimensions: readonly QuizDimension[]
  profilePath: string
  /** Deletes the answers; false when it fails. */
  onRedo: () => Promise<boolean>
  titleRef?: Ref<HTMLHeadingElement>
}) {
  const t = useTranslations('quiz.result')
  const te = useTranslations('quiz.errors')
  const [confirming, setConfirming] = useState(false)
  const [redoing, setRedoing] = useState(false)
  const [failed, setFailed] = useState(false)
  const { investor } = result

  async function redo() {
    if (redoing) return
    setRedoing(true)
    setFailed(false)
    const done = await onRedo()
    setRedoing(false)
    if (!done) setFailed(true)
  }

  return (
    <section className="flex stagger flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <InvestorPortrait
          photoUrl={investor.photoUrl}
          alt={investor.name}
          size={168}
          className="motion-safe:animate-emblem-in"
        />
        {investor.photoUrl && investor.photoLicense && (
          <p className="type-caption text-muted-foreground">
            {t('photoLicense', { license: investor.photoLicense })}
          </p>
        )}
        <p className="type-meta font-semibold tracking-[0.06em] text-muted-foreground uppercase">
          {t('label')}
        </p>
        <h1 ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
          {investor.name}
        </h1>
        <p className="type-post-title">{t('match', { pct: result.pct })}</p>
        <p className="type-post-body text-muted-foreground">{investor.description}</p>
      </div>
      <DimensionCompare
        dimensions={compareDimensions(dimensions, result)}
        investorName={investor.name}
      />
      <SimilarityRanking ranking={result.ranking} />
      <div className="flex flex-wrap gap-2">
        <Link href={profilePath} className={PRIMARY_PILL}>
          {t('profile')}
        </Link>
        <button type="button" onClick={() => setConfirming(true)} className={QUIET_PILL}>
          {t('redo')}
        </button>
      </div>
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          if (redoing) return
          setConfirming(open)
          if (!open) setFailed(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirm.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirm.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          {failed && (
            <p role="alert" className="type-ui text-destructive">
              {te('restart')}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>{t('confirm.cancel')}</AlertDialogCancel>
            <button
              type="button"
              onClick={redo}
              aria-disabled={redoing || undefined}
              className={PRIMARY_PILL}
            >
              {t('confirm.confirm')}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
