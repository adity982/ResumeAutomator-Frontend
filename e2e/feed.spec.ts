import { expect, test } from '@playwright/test'

test('daily feed: set up, hide and undo, then save into an application', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Today', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await page.getByLabel('Your skills, comma separated').fill('Python')
  await page.getByRole('button', { name: 'Save feed settings' }).click()
  await expect(page.getByText(/Left out 1 matching role posted more than 30 days ago/)).toBeVisible()
  await page.getByRole('button', { name: 'Not for me: Platform Developer at Groww' }).click()
  await expect(page.getByRole('heading', { name: /Platform Developer/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('heading', { name: /Platform Developer/ })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('feed.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  )
  await page.screenshot({ path: testInfo.outputPath('feed-mobile.png'), fullPage: true })
  await page.setViewportSize({ width: 1280, height: 800 })
  const row = page.getByRole('article', { name: /Backend Engineer/ })
  await row.getByRole('button', { name: /^Save Backend Engineer/ }).click()
  await row.getByRole('link', { name: 'Prepare application' }).click()
  await expect(page).toHaveURL(/#\/jobs\/\d+\/prepare/)
})
