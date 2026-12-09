import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { FavoriteStar } from './favorite-star'
import { STAR_WIDTH } from './star-box'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const action = vi.hoisted(() => ({ setFavorite: vi.fn() }))
vi.mock('@/lib/communities/set-favorite.action', () => action)

describe('FavoriteStar (specs/favorites)', () => {
  beforeEach(() => action.setFavorite.mockReset())

  it('marks a favorite at once, by the community slug (FV-02, FV-05)', async () => {
    action.setFavorite.mockResolvedValue({ ok: true, data: { favorite: true } })
    renderWithIntl(<FavoriteStar slug="maria" handle="@maria" initial={false} />)
    const star = screen.getByRole('button', { name: 'Add @maria to favorites' })
    expect(star).toHaveAttribute('aria-pressed', 'false')
    // Empty: only on the row's hover or focus.
    expect(star).toHaveClass('opacity-0', 'group-hover/row:opacity-100')
    await userEvent.click(star)
    expect(action.setFavorite).toHaveBeenCalledWith({ slug: 'maria', favorite: true })
    expect(
      await screen.findByRole('button', { name: 'Remove @maria from favorites' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('a favorite is always there, black (FV-01)', () => {
    renderWithIntl(<FavoriteStar slug="macro" handle="#macro" initial />)
    const star = screen.getByRole('button', { name: 'Remove #macro from favorites' })
    expect(star).not.toHaveClass('opacity-0')
    expect(star.querySelector('svg')).toHaveClass('fill-current')
  })

  it('goes back and says so when it fails (FV-04)', async () => {
    action.setFavorite.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderWithIntl(<FavoriteStar slug="macro" handle="#macro" initial={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add #macro to favorites' }))
    const alert = await screen.findByRole('alert')
    expect(alert).not.toBeEmptyDOMElement()
    // Seen, not only heard: before, the star seemed to uncheck itself (2026-12-08).
    expect(alert).not.toHaveClass('sr-only')
    expect(screen.getByRole('button', { name: 'Add #macro to favorites' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it("takes the server's value when it changes, as one marked elsewhere (2026-12-08)", () => {
    // The group's header star marked it: the refresh brings the column's star true.
    const { rerender } = renderWithIntl(
      <FavoriteStar slug="macro" handle="#macro" initial={false} />,
    )
    rerender(<FavoriteStar slug="macro" handle="#macro" initial />)
    expect(screen.getByRole('button', { name: 'Remove #macro from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('keeps its tap while the server still says the old value', async () => {
    action.setFavorite.mockResolvedValue({ ok: true, data: { favorite: true } })
    const { rerender } = renderWithIntl(
      <FavoriteStar slug="macro" handle="#macro" initial={false} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Add #macro to favorites' }))
    rerender(<FavoriteStar slug="macro" handle="#macro" initial={false} />)
    expect(screen.getByRole('button', { name: 'Remove #macro from favorites' })).toBeInTheDocument()
  })

  it('uses the shared star width, the box the section chevrons center on (PO, 2026-11-12)', () => {
    renderWithIntl(<FavoriteStar slug="macro" handle="#macro" initial />)
    expect(STAR_WIDTH).toBe('w-7')
    expect(screen.getByRole('button')).toHaveClass(STAR_WIDTH, 'h-7')
  })
})
