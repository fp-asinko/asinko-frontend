import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { uniqueSuffix } from './fixtures/unique'

// The site's toasts (sonner, components/organisms/toaster) against the production build: loaded
// with the first one, styled from globals.css, and allowed by the CSP (patches/sonner). Through a
// real one: a new group, created with its banner (specs/community-create CG-21,
// specs/community-create-images CI-02).

/** A real 1×1 PNG: the browser decodes and re-encodes it. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('a new group opens with a toast that says it is ready (CG-21, CI-02)', async ({
  page,
}, testInfo) => {
  const refused: string[] = []
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/.test(message.text())) refused.push(message.text())
  })
  const name = `Toast Group ${testInfo.project.name} ${uniqueSuffix()}`
  await page.goto('/en/create-group')
  const main = page.getByRole('main')
  await main.getByRole('textbox', { name: /Name/ }).fill(name)
  await main.getByRole('button', { name: 'Change banner' }).click()
  await page.getByRole('menuitem', { name: 'Upload image' }).click()
  await main.locator('input[type="file"]').setInputFiles({
    name: 'banner.png',
    mimeType: 'image/png',
    buffer: PNG,
  })
  await page.getByRole('dialog').getByRole('button', { name: 'Apply' }).click()
  await main.getByRole('button', { name: 'Create group' }).click()

  await expect(page).toHaveURL(/\/en\/hub\/toast-group-/)
  const toast = page.getByRole('listitem').filter({ hasText: 'Your group is ready' })
  await expect(toast).toBeVisible()
  // Styled by globals.css: sonner's card, not a bare list item.
  await expect(toast).toHaveCSS('position', 'absolute')
  await expectNoA11yViolations(page)
  expect(refused).toEqual([])
})
