import { act, renderHook, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import en from '../../../../messages/en.json'
import { useFavorite } from './use-favorite'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const setFavorite = vi.hoisted(() => vi.fn())
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite }))

function wrapper(signedIn: boolean) {
  return function Wrapper({ children }: { children: ReactNode }) {
    // The account modal speaks: it opens when the session ended meanwhile.
    return (
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <AuthGateProvider signedIn={signedIn}>{children}</AuthGateProvider>
      </NextIntlClientProvider>
    )
  }
}

describe('useFavorite (specs/header-actions HA-02)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('marks it at once and refreshes the page once saved', async () => {
    setFavorite.mockResolvedValue({ ok: true, data: { favorite: true } })
    const { result } = renderHook(() => useFavorite('macro', false), { wrapper: wrapper(true) })
    act(() => result.current.toggle())
    expect(result.current.favorite).toBe(true)
    expect(setFavorite).toHaveBeenCalledWith({ slug: 'macro', favorite: true })
    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
    expect(result.current.error).toBe(false)
  })

  it('goes back and says so when saving fails', async () => {
    setFavorite.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    const { result } = renderHook(() => useFavorite('macro', true), { wrapper: wrapper(true) })
    act(() => result.current.toggle())
    await waitFor(() => expect(result.current.error).toBe(true))
    expect(result.current.favorite).toBe(true)
  })

  it("takes the server's value when it changes", () => {
    const { result, rerender } = renderHook(({ initial }) => useFavorite('macro', initial), {
      wrapper: wrapper(true),
      initialProps: { initial: false },
    })
    rerender({ initial: true })
    expect(result.current.favorite).toBe(true)
  })

  it('asks for an account without a session, and saves nothing', () => {
    function Probe() {
      const { toggle } = useFavorite('macro', false)
      return (
        <button type="button" onClick={toggle}>
          star
        </button>
      )
    }
    const { getByRole } = renderWithIntl(
      <AuthGateProvider signedIn={false}>
        <Probe />
      </AuthGateProvider>,
    )
    act(() => getByRole('button').click())
    expect(setFavorite).not.toHaveBeenCalled()
  })

  it('opens the account modal when the session ended meanwhile', async () => {
    setFavorite.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    const { result } = renderHook(() => useFavorite('macro', false), { wrapper: wrapper(true) })
    act(() => result.current.toggle())
    await waitFor(() => expect(result.current.favorite).toBe(false))
    expect(result.current.error).toBe(false)
  })
})
