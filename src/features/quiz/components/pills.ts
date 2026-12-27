// The quiz's buttons, as the onboarding's (design-system.md § Píldora gris): the black one for the
// main action, the quiet one for Back and "Continue later". 44 px tall on a phone (WCAG 2.5.8), 40
// px from md. A copy of the onboarding's: features do not import each other (rule of three: the
// second).
const BASE =
  'inline-flex h-11 tap items-center justify-center gap-1.5 rounded-full px-5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50 aria-disabled:active:scale-100 md:h-10'

export const PRIMARY_PILL = `${BASE} bg-primary text-primary-foreground hover:bg-primary/85`

export const QUIET_PILL = `${BASE} text-muted-foreground hover:bg-muted hover:text-foreground`

/** The title of each screen, focused by code when it changes (tabIndex -1): no ring. */
export const SCREEN_TITLE = 'type-step-title outline-none'

/** The small uppercase line over a title: the cover's, the question's number and the result's. */
export const EYEBROW = 'type-meta font-semibold tracking-[0.06em] text-muted-foreground uppercase'

/** A white card of the right column under the banner (QZ-22): compact, so the column fits. */
export const ASIDE_CARD =
  'mx-3.5 mb-3.5 flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-4'
