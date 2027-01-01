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
const bell = (page: Page) =>
  page.getByRole('button', { name: /^Notifications/ }).filter({ visible: true })
const panel = (page: Page) => page.getByRole('dialog', { name: 'Notifications' })
const rows = (page: Page) => panel(page).getByRole('listitem')

async function openPanel(page: Page, path = '/en') {
  await page.goto(path)
  await bell(page).click()
  await expect(rows(page).first()).toBeVisible()
}

test.describe('notifications (specs/notifications-center)', () => {
  test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL!))

  test('from the bell to a reply, which is read on the way (NC-01, NC-02, NC-12)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/en')
    await expect(bell(page)).toHaveAccessibleName(/, 6 unread$/)
    await bell(page).click()
    await expect(panel(page)).toBeVisible()

    const reply = rows(page).first().getByRole('link')
    // Grouped (A2): five replies to the same comment (specs/backend-answer-1210 BN-06).
    await expect(reply).toHaveAccessibleName(
      /^Unread: 5 replies to your comment, the latest from @\w+/,
    )
    const saved = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().includes('/en'),
    )
    await reply.click()
    await expect(panel(page)).toBeHidden()
    await expect(page).toHaveURL(/\/en\/post\/[\w-]+\/[\w-]+#comment-[\w-]+$/)
    await expect(page.locator(new URL(page.url()).hash)).toBeInViewport()
    // The panel does not take focus back to the bell: the comment keeps it.
    await expect(page.locator(new URL(page.url()).hash)).toBeFocused()
    await expect(bell(page)).toHaveAccessibleName(/, 5 unread$/)
    expect((await saved).ok()).toBe(true)

    // The navigation did not cancel it: the server knows.
    await page.reload()
    await expect(bell(page)).toHaveAccessibleName(/, 5 unread$/)
    await bell(page).click()
    await expect(rows(page).first().getByRole('link')).toHaveAccessibleName(/^5 replies/)
    expect(errors).toEqual([])
  })

  test('opens an argument against on its tab, and a post without its title (NC-12)', async ({
    page,
  }) => {
    await openPanel(page)
    await rows(page)
      .getByRole('link', { name: /mentioned you in a comment/ })
      .click()
    await expect(page).toHaveURL(/\/en\/thesis\/[\w-]+\?side=contra#comment-[\w-]+$/)
    await expect(page.locator(new URL(page.url()).hash)).toBeInViewport()
    await expect(page.locator(new URL(page.url()).hash)).toBeFocused()

    await bell(page).click()
    await rows(page)
      .getByRole('link', { name: /mentioned you in a post/ })
      .click()
    await expect(page).toHaveURL(/\/en\/post\/[\w-]+\/[\w-]+$/)
  })

  test('keeps the comment of a link through the redirect to the post’s whole address', async ({
    page,
  }) => {
    await openPanel(page)
    const href = (await rows(page).first().getByRole('link').getAttribute('href'))!
    const [, post, comment] = /^\/en\/post\/([\w-]+)\/[^#]+(#.+)$/.exec(href)!
    await page.goto(`/en/post/${post}${comment}`)
    await expect(page).toHaveURL(new RegExp(`/en/post/${post}/[\\w-]+${comment}$`))
    await expect(page.locator(comment!)).toBeInViewport()
  })

  test('marks a poll’s, which leads nowhere, and then all of them (NC-14, Q5)', async ({
    page,
  }) => {
    await openPanel(page)
    await rows(page)
      .getByRole('button', { name: /replied to your comment/ })
      .click()
    await expect(panel(page)).toBeVisible()
    // The rest of the page is out of reach while the panel is open: the bell is read after it.
    await page.keyboard.press('Escape')
    await expect(bell(page)).toHaveAccessibleName(/, 5 unread$/)

    await bell(page).click()
    await panel(page).getByRole('button', { name: 'Mark all as read' }).click()
    await expect(rows(page).getByRole('link', { name: /^Unread/ })).toHaveCount(0)
    await expect(panel(page).getByRole('button', { name: 'Mark all as read' })).toHaveCount(0)

    await panel(page).getByRole('button', { name: 'Unread', exact: true }).click()
    await expect(panel(page).getByText('You’re all caught up')).toBeVisible()
    await expectNoA11yViolations(page)
    await page.keyboard.press('Escape')
    await expect(bell(page)).toHaveAccessibleName(/^Notifications$/)
  })

  test('loads the rest at the end, without the type it does not know (NC-05, NC-08)', async ({
    page,
  }) => {
    await openPanel(page)
    await expect(rows(page)).toHaveCount(19)
    await panel(page).getByRole('button', { name: 'Load more' }).scrollIntoViewIfNeeded()
    // Two fewer since the backend took away two types (specs/backend-answer-1215 BA-07), and two
    // more with a thesis's votes (specs/backend-answer-1217 TV-08).
    // Three more with a deleted account and a group handed to you (specs/backend-answer-1230).
    await expect(rows(page)).toHaveCount(32)
    await expect(panel(page).getByRole('button', { name: 'Load more' })).toHaveCount(0)
  })

  test('says the new types and leads each to its place (specs/backend-answer-1210 BN-08, BN-09)', async ({
    page,
  }) => {
    await openPanel(page)
    await expect(
      rows(page).getByRole('link', { name: /@\w+ and @\w+ started following you/ }),
    ).toHaveAttribute('href', /^\/en\/user\/\w+$/)
    await expect(
      rows(page).getByRole('link', { name: /Your post reached 10 upvotes/ }),
    ).toHaveAttribute('href', /^\/en\/post\/[\w-]+\/[\w-]+$/)
    await expect(
      rows(page).getByRole('link', { name: /Your comment reached 5 upvotes/ }),
    ).toHaveAttribute('href', /^\/en\/thesis\/[\w-]+\?side=contra#comment-[\w-]+$/)
    // Its thesis is gone: the row says it, without a link (BN-03).
    const gone = rows(page).filter({ hasText: /mentioned you in a thesis/ })
    await expect(gone).toBeVisible()
    await expect(gone.getByRole('link')).toHaveCount(0)
  })

  test('says a thesis’s votes, with or without its asset, and leads to it (specs/backend-answer-1217 TV-02, TV-03)', async ({
    page,
  }) => {
    await openPanel(page)
    const withAsset = rows(page).getByRole('link', { name: /Your \$\w+ thesis reached 5 votes/ })
    await expect(withAsset).toHaveAccessibleName(/^Unread: /)
    await expect(withAsset).toHaveAttribute('href', /^\/en\/thesis\/[\w-]+$/)
    await expect(
      rows(page).getByRole('link', { name: /Your thesis reached 1 vote\b/ }),
    ).toHaveAttribute('href', /^\/en\/thesis\/[\w-]+$/)
    await expectNoA11yViolations(page)
  })

  test('turns the votes on your theses off, and they stay off (specs/backend-answer-1217 TV-05)', async ({
    page,
  }) => {
    await openPanel(page)
    await panel(page).getByRole('button', { name: 'Notification preferences' }).click()
    const settings = page.getByRole('dialog', { name: 'Notification preferences' })
    const theses = settings.getByRole('region', { name: 'Theses' })
    await expect(theses.getByRole('switch')).toHaveCount(2)
    const votes = theses.getByRole('switch', { name: 'Votes on your theses' })
    await expect(votes).toBeChecked()
    await theses.getByText('Votes on your theses', { exact: true }).click()
    await expect(votes).not.toBeChecked()
    await expect(page.getByText('Preferences saved')).toBeVisible()

    await page.keyboard.press('Escape')
    await bell(page).click()
    await expect(rows(page).first()).toBeVisible()
    await panel(page).getByRole('button', { name: 'Notification preferences' }).click()
    await expect(settings.getByRole('switch', { name: 'Votes on your theses' })).not.toBeChecked()
    await expect(settings.getByRole('switch', { name: 'Your theses’ results' })).toBeChecked()
  })

  test('closes with Escape and gives the focus back to the bell', async ({ page }) => {
    await openPanel(page)
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(bell(page)).toBeFocused()
    await expect(bell(page)).toHaveAttribute('aria-expanded', 'false')
  })

  test('turns a type off from the gear, and it stays off (specs/notification-settings NS-01, NS-07)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)
    await openPanel(page)
    await panel(page).getByRole('button', { name: 'Notification preferences' }).click()
    const settings = page.getByRole('dialog', { name: 'Notification preferences' })
    await expect(settings.getByRole('heading', { name: 'Notification preferences' })).toBeFocused()
    const mentions = settings.getByRole('switch', { name: 'Mentions' })
    await expect(mentions).toBeChecked()
    await settings.getByText('Mentions', { exact: true }).click()
    await expect(mentions).not.toBeChecked()
    await expect(page.getByText('Preferences saved')).toBeVisible()

    // Back to the list, the focus on the gear it left from.
    await settings.getByRole('button', { name: 'Back to notifications' }).click()
    await expect(rows(page).first()).toBeVisible()
    await expect(
      panel(page).getByRole('button', { name: 'Notification preferences' }),
    ).toBeFocused()

    // Closed and opened again: the list first, and the switch as it was saved.
    await page.keyboard.press('Escape')
    await bell(page).click()
    await expect(rows(page).first()).toBeVisible()
    await panel(page).getByRole('button', { name: 'Notification preferences' }).click()
    await expect(settings.getByRole('switch', { name: 'Mentions' })).not.toBeChecked()
    await expect(settings.getByRole('switch', { name: 'Replies' })).toBeChecked()
    expect(errors).toEqual([])
  })

  test('the preferences work from the keyboard (NS-12)', async ({ page }) => {
    await openPanel(page)
    await panel(page).getByRole('button', { name: 'Notification preferences' }).focus()
    await page.keyboard.press('Enter')
    const settings = page.getByRole('dialog', { name: 'Notification preferences' })
    const replies = settings.getByRole('switch', { name: 'Replies' })
    await expect(replies).toBeChecked()
    // Tab by Tab from the title, past the header's buttons, to the first switch.
    for (
      let step = 0;
      step < 6 && !(await replies.evaluate((el) => el === document.activeElement));
      step++
    ) {
      await page.keyboard.press('Tab')
    }
    await expect(replies).toBeFocused()
    await page.keyboard.press('Space')
    await expect(replies).not.toBeChecked()
  })

  for (const locale of ['en', 'es', 'pt']) {
    for (const theme of ['light', 'dark']) {
      test(`the preferences are accessible and fit 360px in ${locale}, ${theme} (NS-12)`, async ({
        page,
      }) => {
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
        await page.setViewportSize({ width: 360, height: 800 })
        await page.goto(`/${locale}`)
        await page
          .getByRole('navigation')
          .last()
          .getByRole('button', { name: /^Notif/ })
          .click()
        await page
          .getByRole('dialog')
          .getByRole('button', {
            name: /^(Notification preferences|Preferencias de notificaciones|Preferências de notificações)$/,
          })
          .click()
        await expect(page.getByRole('dialog').getByRole('switch')).toHaveCount(8)
        const box = (await page.getByRole('dialog').boundingBox())!
        expect(box.width).toBe(360)
        expect(
          await page
            .getByRole('dialog')
            .evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth),
        ).toBeLessThanOrEqual(0)
        await expectNoA11yViolations(page)
      })
    }
  }

  for (const locale of ['en', 'es', 'pt']) {
    for (const theme of ['light', 'dark']) {
      test(`is accessible and fits 360px in ${locale}, ${theme} (NC-19)`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
        await page.setViewportSize({ width: 360, height: 800 })
        await page.goto(`/${locale}`)
        await page
          .getByRole('navigation')
          .last()
          .getByRole('button', { name: /^Notif/ })
          .click()
        await expect(page.getByRole('dialog').getByRole('listitem').first()).toBeVisible()
        const box = (await page.getByRole('dialog').boundingBox())!
        expect(box.x).toBe(0)
        expect(box.width).toBe(360)
        await expectNoA11yViolations(page)
      })
    }
  }
})

test.describe('without a session (NC-04)', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
  })

  test('there is no bell up, and the bottom bar’s opens the account modal', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/en')
    await expect(page.getByRole('button', { name: /^Notifications/ })).toHaveCount(0)
    test.skip(!isMobile, 'The bottom bar is mobile only')
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('button', { name: 'Notif' })
      .click()
    await expect(page.getByRole('dialog', { name: 'Log in to Asinko' })).toBeVisible()
  })
})
