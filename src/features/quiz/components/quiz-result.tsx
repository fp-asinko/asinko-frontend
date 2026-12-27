import dynamic from 'next/dynamic'
import { useFormatter, useTranslations } from 'next-intl'
import { useState, type Ref } from 'react'
import { Link } from '@/i18n/navigation'
import { compareDimensions } from '../lib/quiz-progress'
import type { QuizDimension, QuizResult as Result } from '../quiz.types'
import { DimensionCompare } from './dimension-compare'
import { InvestorPortrait } from './investor-portrait'
import { EYEBROW, PRIMARY_PILL, QUIET_PILL, SCREEN_TITLE } from './pills'
import { SimilarityRanking } from './similarity-ranking'

// The confirmation, with its first use: Base UI's dialog would weigh on the page (seo.md).
const RedoDialog = dynamic(() => import('./redo-dialog').then((mod) => mod.RedoDialog), {
  ssr: false,
})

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
  const format = useFormatter()
  const [confirming, setConfirming] = useState(false)
  // Mounted from the first tap on Redo, and kept: closing animates.
  const [asked, setAsked] = useState(false)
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
    <section className="flex stagger flex-col gap-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <InvestorPortrait
          photoUrl={investor.photoUrl}
          alt={investor.name}
          size={120}
          className="motion-safe:animate-emblem-in"
        />
        {investor.photoUrl && investor.photoLicense && (
          <p className="type-caption wrap-anywhere text-muted-foreground">
            {t('photoLicense', { license: investor.photoLicense })}
          </p>
        )}
        <p className={EYEBROW}>{t('label')}</p>
        <h1 ref={titleRef} tabIndex={-1} className={SCREEN_TITLE}>
          {investor.name}
        </h1>
        <p className="type-post-title">
          {t('match', { pct: format.number(result.pct / 100, { style: 'percent' }) })}
        </p>
        <p className="type-post-body text-muted-foreground">{investor.description}</p>
      </div>
      <DimensionCompare
        dimensions={compareDimensions(dimensions, result)}
        investorName={investor.name}
      />
      {/* From lg it is in the right column (quiz-aside.tsx). */}
      <div className="lg:hidden">
        <SimilarityRanking ranking={result.ranking} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={profilePath} className={PRIMARY_PILL}>
          {t('profile')}
        </Link>
        <button
          type="button"
          onClick={() => {
            setAsked(true)
            setConfirming(true)
          }}
          className={QUIET_PILL}
        >
          {t('redo')}
        </button>
      </div>
      {asked && (
        <RedoDialog
          open={confirming}
          onOpenChange={(open) => {
            if (redoing) return
            setConfirming(open)
            if (!open) setFailed(false)
          }}
          onConfirm={redo}
          redoing={redoing}
          failed={failed}
        />
      )}
    </section>
  )
}
