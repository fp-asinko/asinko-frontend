import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ShareButton } from './share-button'

function pointer(coarse: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({ matches: coarse && query === '(pointer: coarse)', addEventListener() {} }) as never,
  )
}

describe('ShareButton (specs/comment-threads CT-11, specs/share-menu SM-09)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const GROUP = { kind: 'group', text: '#macro' } as const

  it('opens the share window for anything, not only a post: a group, without an image', async () => {
    pointer(false)
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderWithIntl(
      <ShareButton href="/hub/macro" share={GROUP} aria-label="Share group">
        <svg data-testid="icon" />
      </ShareButton>,
    )
    const button = screen.getByRole('button', { name: 'Share group' })
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await user.click(button)
    const dialog = await screen.findByRole('dialog', { name: 'Share group' }, { timeout: 8000 })
    expect(within(dialog).queryByRole('img')).toBeNull()
    // Nothing copied on Share: the window is where to choose.
    expect(writeText).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Copy link' }))
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/en/hub/macro`)
    // The icon stays as it was.
    expect(within(button).getByTestId('icon')).toBeInTheDocument()
  })

  it("links a comment of this page by its fragment, without the page's query", async () => {
    pointer(false)
    window.history.replaceState(null, '', '/en/post/1/hello?sort=new')
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderWithIntl(
      <ShareButton href="#comment-7" share={{ kind: 'comment', text: 'Comment by @maria' }}>
        Share
      </ShareButton>,
    )
    await user.click(screen.getByRole('button', { name: 'Share' }))
    const dialog = await screen.findByRole('dialog', { name: 'Share comment' }, { timeout: 8000 })
    await user.click(within(dialog).getByRole('button', { name: 'Copy link' }))
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/en/post/1/hello#comment-7`)
  })

  it("opens the system's share sheet in a phone", async () => {
    pointer(true)
    const share = vi.fn().mockRejectedValue(new Error('closed'))
    vi.stubGlobal('navigator', { ...navigator, share })
    renderWithIntl(
      <ShareButton href="/hub/macro" share={GROUP}>
        Share
      </ShareButton>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(share).toHaveBeenCalledWith({ url: `${location.origin}/en/hub/macro` })
    // Closing the sheet opens nothing.
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ShareButton with a post (specs/share-menu SM-01 to SM-05)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const POST = {
    kind: 'post',
    text: 'The Fed cuts',
    preview: '/post/1/opengraph-image/card',
  } as const

  it('opens the share window with the image, Copy link focused, and the networks', async () => {
    pointer(false)
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderWithIntl(
      <ShareButton href="/post/1/hello" share={POST}>
        Share
      </ShareButton>,
    )
    const button = screen.getByRole('button', { name: 'Share' })
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await user.click(button)
    const dialog = await screen.findByRole('dialog', { name: 'Share post' }, { timeout: 8000 })
    // The image other apps will show, named by the post (SM-02).
    expect(within(dialog).getByRole('img', { name: 'The Fed cuts' })).toHaveAttribute(
      'src',
      expect.stringContaining('/en/post/1/opengraph-image/card'),
    )
    const copy = within(dialog).getByRole('button', { name: 'Copy link' })
    await vi.waitFor(() => expect(copy).toHaveFocus())
    // Nothing copied until asked: the window is where to choose.
    expect(writeText).not.toHaveBeenCalled()

    const link = `${location.origin}/en/post/1/hello`
    const x = within(dialog).getByRole('link', { name: 'X (opens in a new tab)' })
    expect(x).toHaveAttribute('href', expect.stringContaining(encodeURIComponent(link)))
    expect(x).toHaveAttribute('target', '_blank')
    expect(x).toHaveAttribute('rel', 'noopener noreferrer')
    expect(
      within(dialog).getByRole('link', { name: 'WhatsApp (opens in a new tab)' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('link', { name: 'Telegram (opens in a new tab)' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Email' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:/),
    )

    await user.click(copy)
    expect(writeText).toHaveBeenCalledWith(link)
    expect(within(dialog).getByRole('button', { name: 'Link copied' })).toBeInTheDocument()
    expect(within(dialog).getByRole('status')).toHaveTextContent('Link copied')
  })

  it('gives the focus back to Share on closing (SM-05)', async () => {
    pointer(false)
    const user = userEvent.setup()
    renderWithIntl(
      <ShareButton href="/post/1/hello" share={POST}>
        Share
      </ShareButton>,
    )
    const button = screen.getByRole('button', { name: 'Share' })
    await user.click(button)
    await screen.findByRole('dialog', { name: 'Share post' }, { timeout: 8000 })
    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(button).toHaveFocus())
  })

  it("still opens the system's sheet in a phone", async () => {
    pointer(true)
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, share })
    renderWithIntl(
      <ShareButton href="/post/1/hello" share={POST}>
        Share
      </ShareButton>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(share).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
