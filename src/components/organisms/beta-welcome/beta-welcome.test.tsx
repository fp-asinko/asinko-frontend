import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { BETA_WELCOME_COOKIE } from '@/lib/beta-welcome'
import { BetaWelcome } from './beta-welcome'
import { BetaWelcomeDialog } from './beta-welcome-dialog'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const texts = {
  title: 'Welcome to the Asinko beta',
  what: 'Asinko is a social network for investors.',
  beta: 'This is a beta, so some things may break or change.',
  report: 'Found a bug? Open the menu and choose Report a bug.',
  ok: 'Got it',
  reportBug: 'Report a bug',
  close: 'Close',
}

afterEach(() => {
  document.cookie = `${BETA_WELCOME_COOKIE}=; max-age=0; path=/`
  setPathname('/')
})

describe('BetaWelcomeDialog (specs/beta BT-07, BT-08, BT-10)', () => {
  it('explains the beta, starts on Got it and remembers it when closed', async () => {
    renderWithIntl(<BetaWelcomeDialog version="0.4.0" texts={texts} />)
    const dialog = await screen.findByRole('dialog', { name: 'Welcome to the Asinko beta' })
    expect(dialog).toHaveTextContent('This is a beta')
    expect(dialog).toHaveTextContent('Found a bug?')
    const ok = screen.getByRole('button', { name: 'Got it' })
    await waitFor(() => expect(ok).toHaveFocus())

    await userEvent.click(ok)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.cookie).toContain(`${BETA_WELCOME_COOKIE}=1`)
  })

  it('closes with Escape too, remembering it', async () => {
    renderWithIntl(<BetaWelcomeDialog version="0.4.0" texts={texts} />)
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.cookie).toContain(`${BETA_WELCOME_COOKIE}=1`)
  })

  it('offers the bug report email', async () => {
    renderWithIntl(<BetaWelcomeDialog version="0.4.0" texts={texts} />)
    const link = await screen.findByRole('link', { name: 'Report a bug' })
    expect(link.getAttribute('href')).toMatch(/^mailto:dev@asinko\.com\?subject=/)
  })
})

describe('BetaWelcome (specs/beta BT-06, BT-09)', () => {
  it('opens a moment after the page', async () => {
    renderWithIntl(<BetaWelcome version="0.4.0" texts={texts} />)
    expect(
      await screen.findByRole('dialog', { name: texts.title }, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('waits on /onboarding', async () => {
    setPathname('/onboarding')
    renderWithIntl(<BetaWelcome version="0.4.0" texts={texts} />)
    await new Promise((resolve) => setTimeout(resolve, 800))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('never opens over another window', async () => {
    renderWithIntl(
      <>
        <div role="dialog" aria-label="Account" />
        <BetaWelcome version="0.4.0" texts={texts} />
      </>,
    )
    await new Promise((resolve) => setTimeout(resolve, 800))
    expect(screen.queryByRole('dialog', { name: texts.title })).toBeNull()
    expect(document.cookie).not.toContain(BETA_WELCOME_COOKIE)
  })
})
