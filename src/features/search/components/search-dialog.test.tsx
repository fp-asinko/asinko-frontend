import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchDialog } from './search-dialog'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/preview-search.action', () => ({
  previewSearchAction: vi.fn().mockResolvedValue({
    ok: true,
    data: { assets: [], groups: [], users: [] },
  }),
}))

function renderDialog() {
  const onClose = vi.fn()
  const trigger = { current: document.createElement('button') }
  renderWithIntl(<SearchDialog initialText="" onClose={onClose} returnFocusTo={trigger} />)
  return { onClose }
}

beforeEach(() => {
  vi.spyOn(window.history, 'pushState')
  vi.spyOn(window.history, 'back').mockImplementation(() => {
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('SearchDialog (specs/search SR-05)', () => {
  it('fills the screen with Back and the focused field, on a history entry of its own', () => {
    renderDialog()
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Search' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()
    expect(window.history.pushState).toHaveBeenCalledTimes(1)
  })

  it('closes with the arrow, going back over its entry', async () => {
    const { onClose } = renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(window.history.back).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("closes with the system's Back", () => {
    const { onClose } = renderDialog()
    window.dispatchEvent(new PopStateEvent('popstate'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('replaces its entry with the page a search opens', async () => {
    const { onClose } = renderDialog()
    await userEvent.type(screen.getByRole('combobox', { name: 'Search' }), 'oro{Enter}')
    expect(router.replace).toHaveBeenCalledWith('/search?q=oro')
    expect(router.push).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
    expect(window.history.back).not.toHaveBeenCalled()
  })
})
