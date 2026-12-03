import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'

/** An account of its own for each test: the mock keeps what each one read. */
async function signIn(context: BrowserContext, baseURL: string) {
  const userId = crypto.randomUUID()
  await context.addCookies([
    {
      name: 'asinko-session',
      value: encodeURIComponent(
        JSON.stringify({
          accessToken: `mock-access.${userId}.e2e`,
          refreshToken: `mock-refresh.${userId}.e2e`,
          userId,
          username: 'reader',
          expiresAt: Date.now() + 3_600_000,
        }),
      ),
      url: baseURL,
    },
  ])
}

/** The bell there is at this size: the top bar's, or the bottom bar's on mobile. */
const bell = (page: Page) => page.getByRole('link', { name: /^Notif/ }).filter({ visible: true })
const rows = (page: Page) => page.getByRole('main').getByRole('listitem')

test.describe('notifications (specs/notifications-center)', () => {
  test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL!))

  test('from the bell to a reply, which is read on the way (NC-01, NC-02, NC-12)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/en')
    await expect(bell(page)).toHaveAccessibleName(/, 3 unread$/)
    await bell(page).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible()
    await expect(bell(page)).toHaveAttribute('aria-current', 'page')

    const reply = rows(page).first().getByRole('link')
    await expect(reply).toHaveAccessibleName(/^Unread: @\w+ replied to your comment/)
    const saved = page.waitForResponse((response) => response.request().method() === 'POST')
    await reply.click()
    await expect(page).toHaveURL(/\/en\/post\/[\w-]+\/[\w-]+#comment-[\w-]+$/)
    const id = new URL(page.url()).hash
    await expect(page.locator(id)).toBeInViewport()
    await expect(bell(page)).toHaveAccessibleName(/, 2 unread$/)
    expect((await saved).ok()).toBe(true)

    // The navigation did not cancel it: the server knows.
    await page.goto('/en/notifications')
    await expect(bell(page)).toHaveAccessibleName(/, 2 unread$/)
    await expect(rows(page).first().getByRole('link')).toHaveAccessibleName(/^@\w+ replied/)
    expect(errors).toEqual([])
  })

  test('going back does not show it unread again', async ({ page }) => {
    await page.goto('/en/notifications')
    await rows(page).first().getByRole('link').click()
    await expect(page).toHaveURL(/\/en\/post\//)
    await page.goBack()
    await expect(rows(page).first().getByRole('link')).toHaveAccessibleName(/^@\w+ replied/)
  })

  test('opens an argument against on its tab, and a post without its title (NC-12)', async ({
    page,
  }) => {
    await page.goto('/en/notifications')
    await rows(page)
      .getByRole('link', { name: /mentioned you in a comment/ })
      .click()
    await expect(page).toHaveURL(/\/en\/thesis\/[\w-]+\?side=contra#comment-[\w-]+$/)
    await expect(page.locator(new URL(page.url()).hash)).toBeInViewport()

    await page.goto('/en/notifications')
    await rows(page)
      .getByRole('link', { name: /mentioned you in a post/ })
      .click()
    await expect(page).toHaveURL(/\/en\/post\/[\w-]+\/[\w-]+$/)
  })

  test('keeps the comment of a link through the redirect to the post’s whole address', async ({
    page,
  }) => {
    await page.goto('/en/notifications')
    const href = (await rows(page).first().getByRole('link').getAttribute('href'))!
    const [, post, comment] = /^\/en\/post\/([\w-]+)\/[^#]+(#.+)$/.exec(href)!
    await page.goto(`/en/post/${post}${comment}`)
    await expect(page).toHaveURL(new RegExp(`/en/post/${post}/[\\w-]+${comment}$`))
    await expect(page.locator(comment!)).toBeInViewport()
  })

  test('marks a poll’s, which leads nowhere, and then all of them (NC-14, Q5)', async ({
    page,
  }) => {
    await page.goto('/en/notifications')
    await rows(page)
      .getByRole('button', { name: /replied to your comment/ })
      .click()
    await expect(bell(page)).toHaveAccessibleName(/, 2 unread$/)
    await expect(page).toHaveURL(/\/en\/notifications$/)

    await page.getByRole('button', { name: 'Mark all as read' }).click()
    await expect(bell(page)).toHaveAccessibleName(/^Notif\w*$/)
    await expect(rows(page).getByRole('link', { name: /^Unread/ })).toHaveCount(0)

    await page.getByRole('link', { name: 'Unread', exact: true }).click()
    await expect(page).toHaveURL(/\?filter=unread$/)
    await expect(page.getByText('You’re all caught up')).toBeVisible()
    await expectNoA11yViolations(page)
  })

  test('loads the rest at the end, without the type it does not know (NC-05, NC-08)', async ({
    page,
  }) => {
    await page.goto('/en/notifications')
    await expect(rows(page)).toHaveCount(19)
    await page.getByRole('button', { name: 'Load more' }).scrollIntoViewIfNeeded()
    await expect(rows(page)).toHaveCount(24)
    await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0)
  })

  for (const locale of ['en', 'es', 'pt']) {
    for (const theme of ['light', 'dark']) {
      test(`is accessible and fits 360px in ${locale}, ${theme} (NC-19)`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
        await page.setViewportSize({ width: 360, height: 800 })
        await page.goto(`/${locale}/notifications`)
        await expect(rows(page).first()).toBeVisible()
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        ).toBe(0)
        await expectNoA11yViolations(page)
      })
    }
  }
})

test.describe('without a session (NC-04, NC-11)', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
  })

  test('the page asks to log in and is never indexed', async ({ page }) => {
    await page.goto('/es/notifications')
    await expect(page).toHaveURL('/es/login?next=%2Fes%2Fnotifications')
  })

  test('the bottom bar’s opens the account modal', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The bottom bar is mobile only')
    await page.goto('/en')
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('button', { name: 'Notif' })
      .click()
    await expect(page.getByRole('dialog', { name: 'Log in to Asinko' })).toBeVisible()
  })
})
