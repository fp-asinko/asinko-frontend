// The onboarding's buttons, as the site's pills (design-system.md § Píldora gris): Continue and
// Finish are the black ones, Skip and Back the quiet ones. 44 px tall on a phone (WCAG 2.5.8 and
// the recommended size of a main action), 40 px from md.

const BASE =
  'inline-flex h-11 tap items-center justify-center gap-1.5 rounded-full px-5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50 aria-disabled:active:scale-100 md:h-10'

export const PRIMARY_PILL = `${BASE} bg-primary text-primary-foreground hover:bg-primary/85`

export const QUIET_PILL = `${BASE} text-muted-foreground hover:bg-muted hover:text-foreground`
