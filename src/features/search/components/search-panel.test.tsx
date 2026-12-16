import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { RECENTS_OWNER_KEY, readRecents, saveRecent } from '../lib/recents'
import type { AssetHit, GroupHit, SearchHits, UserHit } from '../search.types'
import { SearchPanel } from './search-panel'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const action = vi.hoisted(() => ({ previewSearchAction: vi.fn() }))
vi.mock('../actions/preview-search.action', () => action)

const BTC: AssetHit = {
  kind: 'asset',
  symbol: 'BTC',
  exchange: null,
  name: 'Bitcoin',
  logoUrl: null,
  price: 97000,
  priceChangePct: 2.1,
  href: '/asset/BTC',
}
const BITCOIN: GroupHit = {
  kind: 'group',
  slug: 'bitcoin',
  name: 'Bitcoin',
  avatarUrl: null,
  memberCount: 1200,
  description: null,
  colorKey: 'bitcoin',
  href: '/hub/bitcoin',
  // A member: the panel's tests are about the lists, not Join.
  viewerMembership: 'MEMBER',
}
const ANA: UserHit = {
  kind: 'user',
  username: 'btcana',
  displayName: 'Ana Pérez',
  avatarUrl: null,
  accuracyRate: 0.71,
  href: '/user/btcana',
}
const HITS: SearchHits = { assets: [BTC], groups: [BITCOIN], users: [ANA] }

function renderPanel(props: Partial<Parameters<typeof SearchPanel>[0]> = {}) {
  const onDone = vi.fn()
  const onEscape = vi.fn()
  renderWithIntl(<SearchPanel onDone={onDone} onEscape={onEscape} {...props} />)
  return { onDone, onEscape, field: screen.getByRole('combobox', { name: 'Search' }) }
}

beforeEach(() => {
  action.previewSearchAction.mockReset().mockResolvedValue({ ok: true, data: HITS })
})
afterEach(() => {
  window.localStorage.clear()
  vi.clearAllMocks()
})

describe('SearchPanel (specs/search)', () => {
  it('says what can be searched while empty and without recents (SR-02)', () => {
    const { field } = renderPanel()
    expect(field).toHaveFocus()
    expect(screen.getByText('Search assets ($), groups (#), people (@) and posts')).toBeVisible()
  })

  it('previews assets, groups and people, and "in posts" last (SR-06, SR-07)', async () => {
    const { field } = renderPanel()
    await userEvent.type(field, 'btc')
    expect(await screen.findByRole('option', { name: /\$BTC Bitcoin/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /#bitcoin/ })).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: /Ana Pérez @btcana · 71% accuracy/ }),
    ).toBeInTheDocument()
    const options = screen.getAllByRole('option')
    expect(options.at(-1)).toHaveTextContent('Search “btc” in posts')
    // The debounce sent one question, not three.
    expect(action.previewSearchAction).toHaveBeenCalledTimes(1)
    expect(action.previewSearchAction).toHaveBeenCalledWith('btc')
  })

  it('drops an answer older than the last question (SR-08)', async () => {
    let first: (value: unknown) => void = () => {}
    action.previewSearchAction
      .mockImplementationOnce(() => new Promise((resolve) => (first = resolve)))
      .mockResolvedValueOnce({ ok: true, data: { assets: [], groups: [BITCOIN], users: [] } })
    const { field } = renderPanel()
    await userEvent.type(field, 'bt')
    await waitFor(() => expect(action.previewSearchAction).toHaveBeenCalledTimes(1))
    await userEvent.type(field, 'c')
    expect(await screen.findByRole('option', { name: /#bitcoin/ })).toBeInTheDocument()
    first({ ok: true, data: HITS })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByRole('option', { name: /\$BTC/ })).toBeNull()
  })

  it('says what a prefix alone searches, without asking (SR-09)', async () => {
    const { field } = renderPanel()
    await userEvent.type(field, '$')
    expect(screen.getByText('Search an asset by its symbol or name')).toBeVisible()
    await new Promise((resolve) => setTimeout(resolve, 250))
    expect(action.previewSearchAction).not.toHaveBeenCalled()
  })

  it('opens the results on Enter, and an exact $symbol on its own results (SR-10)', async () => {
    const { field, onDone } = renderPanel()
    await userEvent.type(field, 'oro{Enter}')
    expect(router.push).toHaveBeenLastCalledWith('/search?q=oro')
    expect(onDone).toHaveBeenCalled()

    await userEvent.clear(field)
    await userEvent.type(field, '$btc')
    await screen.findByRole('option', { name: /\$BTC/ })
    await userEvent.keyboard('{Enter}')
    expect(router.push).toHaveBeenLastCalledWith('/search?asset=BTC')
  })

  it('opens the highlighted row with the arrows and Enter, and keeps it as recent (SR-10, SR-14)', async () => {
    const { field } = renderPanel()
    await userEvent.type(field, 'btc')
    await screen.findByRole('option', { name: /\$BTC/ })
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(router.push).toHaveBeenLastCalledWith('/asset/BTC')
    expect(readRecents()[0]).toMatchObject({ kind: 'asset', label: '$BTC', href: '/asset/BTC' })
  })

  it('opens a row on click, as a real link (SR-06, SR-13)', async () => {
    const { field, onDone } = renderPanel()
    await userEvent.type(field, 'btc')
    const row = await screen.findByRole('option', { name: /#bitcoin/ })
    expect(row).toHaveAttribute('href', '/en/hub/bitcoin')
    await userEvent.click(row)
    expect(router.push).toHaveBeenLastCalledWith('/hub/bitcoin')
    expect(onDone).toHaveBeenCalled()
  })

  it('says when the search fails and still offers "in posts" (SR-11)', async () => {
    action.previewSearchAction.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    const { field } = renderPanel()
    await userEvent.type(field, 'btc')
    // Said once, by the status (no alert as well).
    expect(
      await screen.findByText('Search isn’t responding. Try again in a moment.', { selector: 'p' }),
    ).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('option', { name: /in posts/ })).toBeInTheDocument()
  })

  it('lists the recents while empty, removes one with Delete and clears them (SR-14, SR-15)', async () => {
    saveRecent({ kind: 'query', label: 'oro' })
    saveRecent({ kind: 'group', label: '#bitcoin', href: '/hub/bitcoin', colorKey: 'bitcoin' })
    const { field } = renderPanel()
    expect(screen.getByText('Recent')).toBeVisible()
    expect(screen.getAllByRole('option').map((each) => each.textContent)).toEqual([
      expect.stringContaining('#bitcoin'),
      expect.stringContaining('oro'),
    ])
    await userEvent.type(field, '{ArrowDown}{Delete}')
    expect(readRecents().map((each) => each.label)).toEqual(['oro'])
    await userEvent.click(screen.getByRole('button', { name: 'Clear history' }))
    expect(readRecents()).toEqual([])
    expect(screen.getByText('Search assets ($), groups (#), people (@) and posts')).toBeVisible()
  })

  it("never shows another account's recents (2026-12-09)", () => {
    window.localStorage.setItem(RECENTS_OWNER_KEY, '@someone')
    saveRecent({ kind: 'query', label: 'oro' })
    renderWithIntl(
      <AuthGateProvider signedIn={false}>
        <SearchPanel onDone={vi.fn()} />
      </AuthGateProvider>,
    )
    expect(screen.queryByText('Recent')).toBeNull()
    expect(readRecents()).toEqual([])
    expect(window.localStorage.getItem(RECENTS_OWNER_KEY)).toBe('guest')
  })

  it('clears the text with its ×, keeping the focus (SR-03)', async () => {
    const { field } = renderPanel({ initialText: 'btc' })
    expect(field).toHaveValue('btc')
    await userEvent.click(screen.getByRole('button', { name: 'Clear the search' }))
    expect(field).toHaveValue('')
    expect(field).toHaveFocus()
  })

  it('hides the list on Esc, and gives the focus back on a second Esc (SR-04)', async () => {
    const { field, onEscape } = renderPanel()
    await userEvent.type(field, 'btc')
    await screen.findByRole('option', { name: /\$BTC/ })
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('option', { name: /\$BTC/ })).toBeNull()
    expect(onEscape).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(onEscape).toHaveBeenCalled()
  })
})
