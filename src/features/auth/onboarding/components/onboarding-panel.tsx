import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { AsinkoLogo } from '@/components/ui/asinko-logo'

/**
 * The dark panel beside the account modal's steps, from lg (specs/onboarding R3-6, R3-12): the
 * "asinko." wordmark on top and what the step shows below, as in the simulation. Dark in both
 * themes: the `dark` class gives it the dark theme's tokens, so what is inside uses the usual ones
 * (`text-muted-foreground`, `bg-muted`, `border-border`) and keeps its contrast.
 */
export function OnboardingPanel({ label, children }: { label: string; children: ReactNode }) {
  const t = useTranslations('authGate')
  return (
    <aside
      aria-label={label}
      className="dark hidden w-85 shrink-0 flex-col gap-7 overflow-y-auto bg-background px-7 py-8 text-foreground lg:flex"
    >
      {/* Decorative: the modal's title says what it is about. */}
      <div aria-hidden>
        <AsinkoLogo label={t('brand')} className="h-6.5 w-auto text-foreground" />
      </div>
      {children}
    </aside>
  )
}
