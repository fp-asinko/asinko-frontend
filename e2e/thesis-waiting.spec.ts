import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { main, signUp } from './fixtures/theses'

// specs/thesis-resolution-vote part A against the production build with API_MOCKS=true: an OPEN
// thesis whose deadline passed yesterday (fixtures/theses.ts, WAITING), before the worker resolves
// it or marks it EXPIRED (P-054). Not cancelling it nor posting updates are its author's, covered
// by the mapper's test (mappers.test.ts).

const WAITING = 'SOL above $250 before the year ends'
const WAITING_PAGE = '/en/thesis/00000000-0000-4000-8000-000000009033'

test.describe('a thesis past its deadline, without a result yet', () => {
  test('says it waits for its result (RV-01)', async ({ page }) => {
    await page.goto(WAITING_PAGE)
    await expect(main(page).getByRole('heading', { level: 1, name: WAITING })).toBeVisible()
    await expect(main(page).getByText('Waiting for resolution').first()).toBeVisible()
    await expectNoA11yViolations(page)
  })

  test('offers no Yes nor No, even signed in (RV-02)', async ({ page, baseURL }) => {
    await signUp(page, baseURL!)
    await page.goto(WAITING_PAGE)
    await expect(main(page).getByText('Waiting for resolution').first()).toBeVisible()
    await expect(main(page).getByRole('button', { name: 'Yes' })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: 'No' })).toHaveCount(0)
  })
})
