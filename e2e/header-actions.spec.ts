import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { headerMore, openHeaderMenu } from './fixtures/header-menu'

// specs/header-actions: a page's header with only what is used often in sight; the favorite mark
// and a moderator's tools in its "⋯". The demo user moderates #trading-on-chain (mocks).
const GROUP = '/en/hub/trading-on-chain'

test('in sight: Create post, the membership as a check, Share and "⋯" (HA-01, HA-01b)', async ({
  page,
}) => {
  await page.goto(GROUP)
  const header = page.getByRole('main').locator('header')
  await expect(header.getByRole('link', { name: 'Create post' })).toBeVisible()
  const check = header.getByRole('button', { name: 'Member. Leave #trading-on-chain' })
  await expect(check).not.toHaveText(/Joined/)
  await expect(header.getByRole('button', { name: 'Share group' })).toBeVisible()
  await expect(headerMore(page)).toBeVisible()
  // The tools are no longer buttons of the header.
  await expect(header.getByRole('button', { name: /^Edit/ })).toHaveCount(0)
})

test('a moderator finds the favorite and the tools in the "⋯"; a window gives the focus back to it (HA-02, HA-05)', async ({
  page,
}) => {
  await page.goto(GROUP)
  const menu = await openHeaderMenu(page)
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Add to favorites',
    'Edit group',
    'Edit widgets',
  ])
  await menu.getByRole('menuitem', { name: 'Edit group' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit group' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(headerMore(page)).toBeFocused()
})

test('the "⋯" works with the keyboard (HA-06)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A keyboard: desktop')
  await page.goto(GROUP)
  await headerMore(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Add to favorites' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Edit group' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(headerMore(page)).toBeFocused()
})

for (const theme of ['light', 'dark'] as const) {
  test(`fits 360px in one row and stays accessible with the menu open in ${theme} (HA-08)`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
    await page.setViewportSize({ width: 360, height: 740 })
    for (const path of [GROUP, '/en/asset/BTC', '/en/user/federico']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, path).toBeLessThanOrEqual(0)
    }
    await page.goto(GROUP)
    // The four actions on one line: Share and the "⋯" at the same height.
    const share = (await page
      .getByRole('main')
      .locator('header')
      .getByRole('button', { name: 'Share group' })
      .boundingBox())!
    const more = (await headerMore(page).boundingBox())!
    expect(Math.abs(share.y - more.y)).toBeLessThan(2)
    await openHeaderMenu(page)
    await expectNoA11yViolations(page)
  })
}
