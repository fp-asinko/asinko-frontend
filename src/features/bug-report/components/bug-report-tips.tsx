import { LightbulbIcon } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

const TIPS = ['steps', 'saw', 'expected', 'device'] as const

/**
 * "How to write a good report" in the right column (specs/beta BT-25): what makes a report easy
 * to reproduce, and that each one reaches the team. Only text, from the server.
 */
export async function BugReportTips() {
  const t = await getTranslations('bugReport.tips')
  return (
    <section aria-labelledby="bug-report-tips-title" className="rounded-xl border px-3.5 py-3">
      <h2 id="bug-report-tips-title" className="flex items-center gap-1.5 type-action">
        <LightbulbIcon aria-hidden className="size-4 text-muted-foreground" />
        {t('title')}
      </h2>
      <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 type-small text-muted-foreground">
        {TIPS.map((tip) => (
          <li key={tip}>{t(tip)}</li>
        ))}
      </ol>
      <p className="mt-3 border-t pt-2.5 type-meta text-muted-foreground">{t('note')}</p>
    </section>
  )
}
