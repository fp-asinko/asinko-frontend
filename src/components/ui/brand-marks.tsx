import type { SVGProps } from 'react'

/*
 * Brand marks for the social logins of the account modal (specs/guest-experience G-13): Google
 * (Reddit left with specs/backend-answer-1223 BA-15), from Simple Icons (CC0), one color (currentColor) like the rest of the UI. The marks
 * belong to their companies: used only to say "continue with". Decorative: the button says it.
 * This module ships on every page with the account modal, whole (seo.md): any other mark lives apart
 * (social-marks.tsx, share-marks.tsx, link-marks.tsx).
 */
export type BrandProps = Omit<SVGProps<SVGSVGElement>, 'children'>

export function Brand({ d, ...props }: BrandProps & { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false" {...props}>
      <path d={d} />
    </svg>
  )
}

/** "Continue with Google" (specs/auth AU-10), one color like the others. */
export function GoogleMark(props: BrandProps) {
  return (
    <Brand
      d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
      {...props}
    />
  )
}
