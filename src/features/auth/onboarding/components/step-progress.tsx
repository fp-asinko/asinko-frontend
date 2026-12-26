import { useTranslations } from 'next-intl'
import { StepProgress as Bar } from '@/components/molecules/step-progress'

/**
 * "Step N of 4" with its bar (specs/onboarding OB-02, OB3-09), the same on the page and in the
 * modal (R2-3): "Complete your profile" is the first. The bar is the site's molecule
 * (specs/investor-quiz D-02), with the onboarding's words.
 */
export function StepProgress({ current, total }: { current: number; total: number }) {
  const t = useTranslations('onboarding')
  return (
    <Bar
      current={current}
      total={total}
      label={t('progressLabel')}
      valueText={t('progress', { current, total })}
    />
  )
}
