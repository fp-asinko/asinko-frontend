import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { openHeaderMenu } from './fixtures/header-menu'
import { groupHandle, uniqueSuffix } from './fixtures/unique'

// specs/community-edit against the production build with API_MOCKS=true. Each test creates its
// own group (mobile and desktop share one server): the demo user is its principal moderator.

const main = (page: Page) => page.getByRole('main')
const checklist = (page: Page) => page.getByRole('region', { name: 'Get your group started' })

async function createGroup(page: Page, project: string): Promise<string> {
  const name = `Edit Group ${project} ${uniqueSuffix()}`
  await page.goto('/en/create-group')
  await main(page).getByRole('textbox', { name: /Name/ }).fill(name)
  await main(page).getByRole('button', { name: 'Create group' }).click()
  const slug = groupHandle(name)
  await expect(page).toHaveURL(new RegExp(`/en/hub/${slug}$`))
  return slug
}

test.describe('Edit a group', () => {
  test('its moderator edits the description, rules and website, and sees them on the page (CE-01 to CE-03)', async ({
    page,
    isMobile,
  }, testInfo) => {
    await createGroup(page, testInfo.project.name)
    await (await openHeaderMenu(page)).getByRole('menuitem', { name: 'Edit group' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit group' })
    await dialog.getByRole('textbox', { name: 'Description' }).fill('Edited by the e2e run.')
    await dialog.getByRole('textbox', { name: 'Rules' }).fill('Be kind.')
    await dialog.getByRole('textbox', { name: 'Website' }).fill('https://example.com/club')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText('Changes saved')).toBeVisible()
    await expect(main(page).getByText('Edited by the e2e run.').first()).toBeVisible()
    // The rules and the website in the group's details (PO, 2026-11-09): the right column from lg,
    // under the header's fold on a phone.
    const details = isMobile ? main(page) : page.getByRole('complementary', { name: 'Related' })
    if (isMobile) await main(page).getByRole('button', { name: 'About the community' }).click()
    await expect(details.getByRole('region', { name: 'Rules' })).toContainText('Be kind.')
    await expect(
      details.getByRole('link', { name: 'example.com (opens in a new tab)' }),
    ).toBeVisible()
  })

  test('the preview follows what is written: beside the form from lg, small over it on a phone (specs/edit-group-preview EGP-01 to EGP-04)', async ({
    page,
    isMobile,
  }, testInfo) => {
    const slug = await createGroup(page, testInfo.project.name)
    await (await openHeaderMenu(page)).getByRole('menuitem', { name: 'Edit group' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit group' })
    // Both are in the window, and CSS shows one for each size: the other is not in the tree.
    const shown = dialog.getByRole('region', { name: 'Preview' })
    await expect(shown).toHaveCount(1)
    await expect(shown).toBeVisible()
    await expect(shown).toContainText(`#${slug}`)
    await expect(dialog.getByText('How others see it')).toBeVisible({ visible: !isMobile })

    await dialog.getByRole('textbox', { name: 'Description' }).fill('Seen before saving.')
    await expect(shown).toContainText('Seen before saving.')
    // One camera per image on screen: over the panel's preview from lg, in the form on a phone
    // (EGP-13).
    await expect(dialog.getByRole('button', { name: 'Change photo' })).toHaveCount(1)
    if (!isMobile) {
      await expect(
        dialog.getByRole('complementary').getByRole('button', { name: 'Change photo' }),
      ).toBeVisible()
      await expect(dialog.getByRole('complementary')).toContainText('Missing:')
    }
  })

  test('the new group shows its first steps; one opens the window on its field, and it hides (CE-07, CE-08)', async ({
    page,
  }, testInfo) => {
    await createGroup(page, testInfo.project.name)
    await expect(checklist(page)).toContainText('0 of 4 done')
    await checklist(page).getByRole('button', { name: 'Write its rules' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit group' })
    await expect(dialog.getByRole('textbox', { name: 'Rules' })).toBeFocused()
    await dialog.getByRole('textbox', { name: 'Rules' }).fill('No spam.')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(checklist(page)).toContainText('1 of 4 done')

    await checklist(page).getByRole('button', { name: 'Hide' }).click()
    await expect(checklist(page)).toBeHidden()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(checklist(page)).toHaveCount(0)
  })

  test('who does not moderate a group sees neither "Edit group" nor the card (CE-01)', async ({
    page,
  }) => {
    // The demo user is only a member of #defi.
    await page.goto('/en/hub/defi')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(
      (await openHeaderMenu(page)).getByRole('menuitem', { name: 'Edit group' }),
    ).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(checklist(page)).toHaveCount(0)
  })
})

for (const theme of ['light', 'dark'] as const) {
  test(`Edit group has no a11y violations in ${theme}, with its card and its window (CE-09)`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
    await createGroup(page, testInfo.project.name)
    await expect(checklist(page)).toBeVisible()
    await expectNoA11yViolations(page)
    await (await openHeaderMenu(page)).getByRole('menuitem', { name: 'Edit group' }).click()
    await expect(page.getByRole('dialog', { name: 'Edit group' })).toBeVisible()
    await expectNoA11yViolations(page)
  })
}
