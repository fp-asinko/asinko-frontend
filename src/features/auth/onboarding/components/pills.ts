// The onboarding's buttons, as the site's pills (design-system.md § Píldora gris): Continue and
// Finish are the black ones, Skip and Back the quiet ones. 44 px tall on a phone (WCAG 2.5.8 and
// the recommended size of a main action), 40 px from md.

const BASE =
  'inline-flex h-11 tap items-center justify-center gap-1.5 rounded-full px-5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50 aria-disabled:active:scale-100 md:h-10'

export const PRIMARY_PILL = `${BASE} bg-primary text-primary-foreground hover:bg-primary/85`

export const QUIET_PILL = `${BASE} text-muted-foreground hover:bg-muted hover:text-foreground`

// Loose classes, not type-step-title: cn does not merge it with DialogTitle's text-base
// (design-system.md). Focused only by code (tabIndex -1, never by Tab): no ring. Shared with
// "Complete your profile", the first step (R3-12).
export const STEP_TITLE = 'text-[1.75rem] leading-[1.15] font-bold tracking-[-0.02em] outline-none'

// The middle of a step in the modal, from lg: it takes the height left and scrolls by itself, with
// room on the sides for the rows' focus ring (R3-12). Nothing below lg, nor on the page.
export const SCROLL =
  'flex flex-col gap-4 lg:-mx-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-3 lg:py-0.5'
