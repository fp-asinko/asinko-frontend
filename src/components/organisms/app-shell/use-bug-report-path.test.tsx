import { renderHook } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useBugReportPath } from './use-bug-report-path'

function wrapper(locale: 'en' | 'es') {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider locale={locale} messages={{}}>
        {children}
      </NextIntlClientProvider>
    )
  }
}

afterEach(() => window.history.pushState({}, '', '/'))

describe('useBugReportPath (specs/beta BT-12)', () => {
  it('leads to the page in the locale, with the address bar path as from', () => {
    window.history.pushState({}, '', '/es/hub/defi')
    const { result } = renderHook(() => useBugReportPath(), { wrapper: wrapper('es') })
    expect(result.current).toBe('/reportar-bug?from=%2Fes%2Fhub%2Fdefi')
  })

  it('sends no from on the bug report page itself', () => {
    window.history.pushState({}, '', '/en/report-bug')
    const { result } = renderHook(() => useBugReportPath(), { wrapper: wrapper('en') })
    expect(result.current).toBe('/report-bug')
  })
})
