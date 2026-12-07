'use client'

import { useTransition } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

/**
 * The same page in another language, keeping its filters (H-27): the "⋯", the profile menu and
 * Settings (specs/profile-menu). A translated segment (/buscar) redirects to its word.
 */
export function useSwitchLocale() {
  const pathname = usePathname()
  const router = useRouter()
  const [, startTransition] = useTransition()
  return (next: Locale) =>
    startTransition(() => router.replace(`${pathname}${window.location.search}`, { locale: next }))
}
