import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { fillThesis as fill, main, signUp } from './fixtures/theses'
import { WELCOME_SEEN } from './fixtures/welcome'

// specs/thesis-create against the production build with API_MOCKS=true. What publishes does it
// with an account of its own (signUp), and the mocked POST /theses puts the thesis first in its
// theses: @demo keeps none, as e2e/profile-track-record.spec.ts expects. The rest is the demo user.

test.describe('Create a thesis', () => {
  test('from an asset, confirmed with the disclaimer, lands first in the author’s theses (TC-01 to TC-14)', async ({
    page,
    baseURL,
  }, testInfo) => {
    const username = await signUp(page, baseURL!)
    const claim = `BTC above 150K (${testInfo.project.name} ${Date.now()})`
    await page.goto('/en/submit?community=BTC&type=thesis')
    await expect(main(page).getByRole('tab', { name: 'Thesis' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    // Its own title (TC-27), the asset of the URL and its card (TC-02, TC-22).
    await expect(page.getByRole('heading', { level: 1, name: 'Publish thesis' })).toBeVisible()
    await expect(main(page).getByRole('group', { name: 'Asset' })).toContainText('$BTC')
    await expect(main(page).getByText('Bitcoin', { exact: true })).toBeVisible()
    await fill(page, claim)
    await expect(main(page).getByText(/^Above the current price · \+\d/)).toBeVisible()

    await main(page).getByRole('button', { name: 'Publish' }).click()
    const dialog = page.getByRole('dialog', { name: 'Publish thesis' })
    await expect(dialog).toContainText(claim)
    const send = dialog.getByRole('button', { name: 'Publish thesis' })
    await expect(send).toHaveAttribute('aria-disabled', 'true')
    await dialog
      .getByRole('checkbox', {
        name: /^I understand that this is my personal opinion, not financial advice/,
      })
      .click()
    await send.click()

    await expect(page).toHaveURL(`/en/user/${username}?tab=theses`)
    await expect(main(page).getByRole('article').first()).toContainText(claim)
  })

  test('says what is missing, and switching to a post and back keeps both (TC-01, TC-09)', async ({
    page,
  }) => {
    await page.goto('/en/submit?community=defi')
    await main(page).getByRole('textbox', { name: 'Title' }).fill('A post in the making')
    await main(page).getByRole('tab', { name: 'Thesis' }).click()
    await expect(page).toHaveURL(/type=thesis/)

    const publish = main(page).getByRole('button', { name: 'Publish' })
    await expect(publish).toHaveAttribute('aria-disabled', 'true')
    await publish.click({ force: true })
    await expect(main(page).getByText('Choose an asset', { exact: true }).last()).toBeVisible()
    // The claim is optional (P-042, specs/backend-answer-1125 BB-03b): nothing asks for it.
    await expect(main(page).getByText('Write the claim')).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await main(page).getByRole('textbox', { name: 'Claim' }).fill('Kept across tabs')

    await main(page).getByRole('tab', { name: 'Text' }).click()
    await expect(main(page).getByRole('textbox', { name: 'Title' })).toHaveValue(
      'A post in the making',
    )
    await main(page).getByRole('tab', { name: 'Thesis' }).click()
    await expect(main(page).getByRole('textbox', { name: 'Claim' })).toHaveValue('Kept across tabs')
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`fits 360px and stays accessible, the confirmation too, in ${theme} (TC-16, TC-17)`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 360, height: 800 })
      await page.goto('/en/submit?community=BTC&type=thesis')
      await expect(main(page).getByRole('textbox', { name: 'Claim' })).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
      await expectNoA11yViolations(page)

      await fill(page, 'BTC above 150K before the deadline')
      await main(page).getByRole('button', { name: 'Publish' }).click()
      const dialog = page.getByRole('dialog', { name: 'Publish thesis' })
      await expect(dialog).toBeVisible()
      // A panel from the bottom in phones: it touches the bottom edge.
      // Measured once its opening (a short zoom) is over.
      await expect
        .poll(async () => {
          const box = (await dialog.boundingBox())!
          return Math.round(box.y + box.height)
        })
        .toBe(800)
      await expectNoA11yViolations(page)
    })
  }
})

test('saves a thesis as a draft, finds it marked among the drafts and publishes it from there (specs/thesis-drafts)', async ({
  page,
  baseURL,
}, testInfo) => {
  const username = await signUp(page, baseURL!)
  // Without parentheses: it goes into a pattern below.
  const claim = `BTC above 150K from a draft ${testInfo.project.name} ${Date.now()}`
  await page.goto('/en/submit?community=BTC&type=thesis')
  await main(page).getByRole('textbox', { name: 'Claim' }).fill(claim)
  await main(page).getByRole('textbox', { name: 'Target price' }).fill('150000')
  await main(page).getByRole('button', { name: 'Save draft' }).click()
  await expect(main(page).getByRole('button', { name: 'Saved' })).toBeVisible()

  // From the post editor's list: marked, and it opens in the thesis's tab (TD-02, TD-03).
  await page.goto('/en/submit')
  await main(page).getByRole('button', { name: 'Drafts' }).click()
  const row = page
    .getByRole('dialog')
    .getByRole('button', { name: new RegExp(`^${claim} Thesis · `) })
  await row.click()
  await expect(main(page).getByRole('tab', { name: 'Thesis' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(main(page).getByRole('textbox', { name: 'Claim' })).toHaveValue(claim)

  await main(page).getByText('3 months', { exact: true }).click()
  await main(page).getByRole('radio', { name: 'High' }).click()
  await main(page).getByRole('textbox', { name: 'Reasoning' }).fill('Saved first, published later.')
  await main(page).getByRole('button', { name: 'Publish' }).click()
  const dialog = page.getByRole('dialog', { name: 'Publish thesis' })
  await dialog.getByRole('checkbox').click()
  await dialog.getByRole('button', { name: 'Publish thesis' }).click()
  await expect(page).toHaveURL(`/en/user/${username}?tab=theses`)

  // Published, the draft is gone (TD-04).
  await page.goto('/en/submit')
  await main(page).getByRole('button', { name: 'Drafts' }).click()
  await expect(page.getByRole('dialog').getByText('No drafts yet')).toBeVisible()
})

test('fits a 1280×900 window without scrolling, with an asset chosen (TC-36)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Measured on desktop: a phone scrolls, with Publish fixed at the bottom')
  // 900, not 800, since the form's steps are spaced (specs/thesis-form-steps, PO 2026-11-04).
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/en/submit?community=BTC&type=thesis')
  await expect(main(page).getByText('Bitcoin', { exact: true })).toBeVisible()
  const publish = (await main(page).getByRole('button', { name: 'Publish' }).boundingBox())!
  expect(publish.y + publish.height).toBeLessThanOrEqual(900)
})

test('the conviction help stays put while the level changes (TC-30)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'In phones the help goes under the bars')
  await page.goto('/en/submit?community=BTC&type=thesis')
  const help = main(page).getByText(/Your conviction affects/)
  const at = async () => (await help.boundingBox())!.x
  const start = await at()
  for (const name of ['Low', 'Medium', 'High', 'Extreme']) {
    await main(page).getByRole('radio', { name }).click()
    expect(await at(), name).toBe(start)
  }
})

test.describe('A thesis from UTC−3 (specs/local-time LT-05)', () => {
  // Santiago, already told to the server: no first-visit refresh in the middle of the form.
  test.use({
    timezoneId: 'America/Santiago',
    storageState: {
      cookies: [
        {
          name: 'asinko-tz',
          value: 'America%2FSantiago',
          domain: 'localhost',
          path: '/',
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: 'Lax',
        },
        WELCOME_SEEN,
      ],
      origins: [],
    },
  })

  test('shows its author the day they chose', async ({ page, baseURL }, testInfo) => {
    const username = await signUp(page, baseURL!)
    const claim = `BTC above 150K, from Santiago (${testInfo.project.name} ${Date.now()})`
    await page.goto('/en/submit?community=BTC&type=thesis')
    await fill(page, claim)
    const day = await main(page)
      .getByLabel('Deadline date', { exact: true })
      .and(page.locator('input[type=date]'))
      .inputValue()
    await main(page).getByRole('button', { name: 'Publish' }).click()
    const dialog = page.getByRole('dialog', { name: 'Publish thesis' })
    await dialog.getByRole('checkbox').click()
    await dialog.getByRole('button', { name: 'Publish thesis' }).click()

    await expect(page).toHaveURL(`/en/user/${username}?tab=theses`)
    const [year, month, date] = day.split('-').map(Number) as [number, number, number]
    const chosen = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(Date.UTC(year, month - 1, date, 12)),
    )
    await expect(main(page).getByRole('article').first()).toContainText(chosen)
  })
})
