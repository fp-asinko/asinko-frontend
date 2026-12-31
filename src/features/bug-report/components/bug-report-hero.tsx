import { BugIcon } from 'lucide-react'

/**
 * The bug on the logo's blue circle, with a soft ring around it (specs/beta BT-23): whole, on the
 * card's right, as the badge of the page. Decorative.
 */
function BugMark() {
  return (
    <span
      aria-hidden
      className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-dot text-brand-dot-foreground ring-8 ring-brand-dot/15 md:size-18"
    >
      <BugIcon className="size-8 md:size-9" strokeWidth={1.75} />
    </span>
  )
}

/**
 * The page's heading card (specs/beta BT-23): the title, the intro and the bug's badge. Only
 * layout: the texts come translated.
 */
export function BugReportHero({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="flex items-center gap-5 rounded-2xl border bg-surface p-5 md:p-6">
      <div className="min-w-0 flex-1">
        <h1 className="type-page-title text-balance">{title}</h1>
        <p className="mt-1.5 type-post-body text-muted-foreground">{intro}</p>
      </div>
      <BugMark />
    </header>
  )
}
