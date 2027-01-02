import { ChevronDownIcon, ListIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { LegalSection } from '../lib/legal-sections'

/**
 * "On this page" (specs/legal-pages-polish LP-08, LP-10): a link to each section, closed on load
 * (Q1), in the gray box of the site's other drop-downs. The label in the URL's language; the
 * sections in English, as the text.
 */
export function LegalToc({ sections }: { sections: LegalSection[] }) {
  const t = useTranslations('legal')
  if (sections.length === 0) return null
  return (
    <Collapsible className="rounded-lg border bg-surface">
      <CollapsibleTrigger className="group flex min-h-10 w-full items-center gap-2 rounded-lg px-3.5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <ListIcon aria-hidden className="size-4" />
        <span className="flex-1 text-left">{t('onThisPage')}</span>
        <ChevronDownIcon
          aria-hidden
          className="size-4 text-muted-foreground transition-transform duration-200 ease-out group-data-panel-open:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-ending-style:duration-150 data-starting-style:h-0">
        <ol lang="en" className="flex flex-col px-3.5 pb-3">
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="inline-flex min-h-8 items-center rounded-sm type-small text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {title}
              </a>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}
