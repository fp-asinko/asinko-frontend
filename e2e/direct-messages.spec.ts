import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'

// specs/direct-messages: the messages window, in mobile and desktop.

/** An account of its own for each test: the mock keeps each one's inbox. */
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

/** The icon there is at this size: the top bar has one per size, and one is hidden. */
const icon = (page: Page) =>
  page.getByRole('button', { name: /^Messages/ }).filter({ visible: true })
const messagesWindow = (page: Page) => page.getByRole('dialog', { name: 'Messages' })
const row = (page: Page, username: string) =>
  messagesWindow(page).getByRole('button', { name: new RegExp(`@${username}`) })

async function openInbox(page: Page, path = '/en') {
  await page.goto(path)
  await icon(page).click()
  await expect(row(page, 'federico')).toBeVisible()
}

test.describe('direct messages (specs/direct-messages)', () => {
  test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL!))

  test('from the icon to a conversation, read and answered (DM-01 to DM-19)', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/en')
    // federico's conversation and quantsimula's request.
    await expect(icon(page)).toHaveAccessibleName(/2 unread$/)

    await icon(page).click()
    await row(page, 'federico').click()
    const log = messagesWindow(page).getByRole('log', { name: 'Messages with @federico' })
    await expect(log).toContainText('It broke the range')

    const field = messagesWindow(page).getByRole('textbox', {
      name: 'Write a message to @federico',
    })
    await field.fill('See https://example.com/chart')
    await field.press('Enter')
    await expect(log.getByRole('link', { name: 'https://example.com/chart' })).toHaveAttribute(
      'rel',
      'noopener noreferrer nofollow ugc',
    )
    await expect(log.getByText('Sending…')).toHaveCount(0)
    await expectNoA11yViolations(page)

    // Read: the number goes down (DM-14).
    await page.keyboard.press('Escape')
    await expect(icon(page)).toHaveAccessibleName(/1 unread$/)
    expect(errors).toEqual([])
  })

  test('a request: the anti-scam notice and accepting it (DM-17, DM-22, DM-23)', async ({
    page,
  }) => {
    await openInbox(page)
    await messagesWindow(page)
      .getByRole('button', { name: /Message requests/ })
      .click()
    await row(page, 'quantsimula').click()
    await expect(messagesWindow(page).getByText(/isn't a mutual contact/)).toBeVisible()
    await expect(
      messagesWindow(page).getByText("Accept @quantsimula's message request?"),
    ).toBeVisible()
    await expectNoA11yViolations(page)

    await messagesWindow(page).getByRole('button', { name: 'Accept' }).click()
    await expect(
      messagesWindow(page).getByRole('textbox', { name: 'Write a message to @quantsimula' }),
    ).toBeVisible()
  })

  test('declining a request, after confirming (DM-24)', async ({ page }) => {
    await openInbox(page)
    await messagesWindow(page)
      .getByRole('button', { name: /Message requests/ })
      .click()
    await row(page, 'quantsimula').click()
    await messagesWindow(page).getByRole('button', { name: 'Decline', exact: true }).click()

    const confirm = page.getByRole('alertdialog', { name: "Decline @quantsimula's request?" })
    await confirm.getByRole('button', { name: 'Decline' }).click()
    await expect(page.getByText('Request declined')).toBeVisible()
    await expect(messagesWindow(page).getByText('No message requests')).toBeVisible()
  })

  test('blocking from the conversation (DM-28)', async ({ page }) => {
    await openInbox(page)
    await row(page, 'maria').click()
    await messagesWindow(page).getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'Block' }).click()
    await page
      .getByRole('alertdialog', { name: 'Block @maria?' })
      .getByRole('button', { name: 'Block' })
      .click()
    await expect(page.getByText('You blocked @maria')).toBeVisible()
    await expect(row(page, 'federico')).toBeVisible()
  })

  test('Message from a profile (DM-26, DM-27)', async ({ page }) => {
    await page.goto('/en/user/federico')
    const main = page.getByRole('main')
    const follow = main.getByRole('button', { name: 'Follow @federico', exact: true })
    if (await follow.isVisible()) await follow.click()

    await main.getByRole('button', { name: 'Message @federico' }).click()
    await expect(
      messagesWindow(page).getByRole('log', { name: 'Messages with @federico' }),
    ).toContainText('It broke the range')
    await expect(
      messagesWindow(page).getByRole('textbox', { name: 'Write a message to @federico' }),
    ).toBeVisible()
  })

  test('Escape closes it and the focus goes back to the icon (DM-07)', async ({ page }) => {
    await openInbox(page)
    await page.keyboard.press('Escape')
    await expect(messagesWindow(page)).toBeHidden()
    await expect(icon(page)).toBeFocused()
  })

  test('on desktop it floats and stays open while you browse (DM-04, DM-06)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'On mobile the window takes the screen')
    await openInbox(page, '/en/hub/defi')
    // The page stays in use: a link of the page navigates, and the window stays open.
    await page.getByRole('link', { name: 'Asinko, go to home' }).click()
    await expect(page).toHaveURL(/\/en$/)
    await expect(row(page, 'federico')).toBeVisible()
    await expectNoA11yViolations(page)
  })
})

test.describe('new message (specs/message-compose)', () => {
  test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL!))

  test('from the pencil to their conversation, and back to the inbox (NM-01 to NM-10)', async ({
    page,
    isMobile,
  }) => {
    const errors = collectConsoleErrors(page)
    await openInbox(page)
    await messagesWindow(page).getByRole('button', { name: 'New message' }).click()

    const search = messagesWindow(page).getByRole('searchbox', { name: 'Search people you follow' })
    await expect(search).toBeFocused()
    // Who the account cannot write to is not offered (DC-08).
    await expect(messagesWindow(page).getByRole('button', { name: /@macropilar/ })).toHaveCount(0)
    await search.fill('@FEDÉ')
    const federico = messagesWindow(page).getByRole('button', {
      name: 'Federico Piva, @federico',
      exact: true,
    })
    await expect(federico).toBeVisible()
    await expect(messagesWindow(page).getByRole('button', { name: /, @maria$/ })).toHaveCount(0)
    await expectNoA11yViolations(page)

    await federico.click()
    await expect(
      messagesWindow(page).getByRole('log', { name: 'Messages with @federico' }),
    ).toContainText('It broke the range')

    if (isMobile) {
      await messagesWindow(page).getByRole('button', { name: 'Back to messages' }).click()
      await expect(row(page, 'federico')).toBeVisible()
      await expect(messagesWindow(page).getByRole('searchbox')).toHaveCount(0)
    } else {
      // Two panes: the list stayed in sight, with their conversation marked.
      await expect(row(page, 'federico')).toHaveAttribute('aria-current', 'true')
    }
    expect(errors).toEqual([])
  })

  test('nobody you follow matches (NM-13)', async ({ page }) => {
    await openInbox(page)
    await messagesWindow(page).getByRole('button', { name: 'New message' }).click()
    await messagesWindow(page).getByRole('searchbox').fill('zzzz')
    const noMatch = 'No one you follow matches “zzzz”'
    // Seen, and said once by the view's status region.
    await expect(
      messagesWindow(page).getByRole('paragraph').filter({ hasText: noMatch }),
    ).toBeVisible()
    await expect(messagesWindow(page).getByRole('status').filter({ hasText: noMatch })).toHaveCount(
      1,
    )
    await expectNoA11yViolations(page)

    // Escape closes the window from the field too, as everywhere (NM-15, DM-06).
    await page.keyboard.press('Escape')
    await expect(messagesWindow(page)).toBeHidden()
  })
})
