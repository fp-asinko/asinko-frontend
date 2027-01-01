import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'

// specs/backend-answer-1230 BR-15: what a deleted account left (P-076) and the group it handed on.
// The mock's deleted account is `del_7f3a2c91`: its name never reaches the page.
const DELETED = 'del_7f3a2c91'

/** An account of its own: the mock keeps what each one read (as notifications.spec.ts). */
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

const bell = (page: Page) =>
  page.getByRole('button', { name: /^Notifications/ }).filter({ visible: true })
const panel = (page: Page) => page.getByRole('dialog', { name: 'Notifications' })

async function expectNoDeletedName(page: Page) {
  await expect(page.locator(`a[href*="${DELETED}"]`)).toHaveCount(0)
  expect(await page.locator('main').innerText()).not.toContain(DELETED)
}

test.describe('a deleted account (specs/backend-answer-1230)', () => {
  test('its post stays in the group, by "Deleted account", without link (BR-02)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/en/hub/macro')
    const card = page
      .getByRole('article')
      .filter({ hasText: 'Bonds are the only honest market left' })
    await expect(card).toBeVisible()
    await expect(card).toContainText('Deleted account')
    await expectNoDeletedName(page)
    await expectNoA11yViolations(page)
    expect(errors).toEqual([])
  })

  test('its profile is not found (BR-05)', async ({ page }) => {
    const response = await page.goto(`/en/user/${DELETED}`)
    expect(response?.status()).toBe(404)
  })

  test.describe('in the notifications (BR-04, BR-07)', () => {
    test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL!))

    test('its reply leads to the comment, which says "Deleted account"', async ({ page }) => {
      await page.goto('/en')
      await bell(page).click()
      const reply = panel(page).getByRole('link', {
        name: /Deleted account replied to your comment/,
      })
      await expect(reply).toBeVisible()
      await expect(panel(page).getByRole('link', { name: new RegExp(DELETED) })).toHaveCount(0)
      await expectNoA11yViolations(page)

      await reply.click()
      await expect(page).toHaveURL(/\/en\/post\/[\w-]+\/[\w-]+#comment-[\w-]+$/)
      const comment = page.locator(new URL(page.url()).hash)
      await expect(comment).toContainText('Deleted account')
      await expect(comment).toContainText('Shelter is still doing the heavy lifting.')
      await expectNoDeletedName(page)
    })

    test('as a follower, it names only the others and leads nowhere', async ({ page }) => {
      await page.goto('/en')
      await bell(page).click()
      const row = panel(page)
        .getByRole('listitem')
        .filter({ hasText: 'Deleted account and @jeppe started following you' })
      await expect(row).toBeVisible()
      await expect(row.getByRole('link')).toHaveCount(0)
    })

    test('a group handed to you leads to the group', async ({ page }) => {
      await page.goto('/en')
      await bell(page).click()
      const handed = panel(page).getByRole('link', {
        name: /You now run Trading on-chain\. The person who ran it deleted their account\./,
      })
      await expect(handed).toBeVisible()
      await handed.click()
      await expect(page).toHaveURL(/\/en\/hub\/trading-on-chain$/)
    })
  })
})
