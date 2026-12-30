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
  await expect(page.getByText(/You have \d of the \d skills it mentions/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Probably skip 0' }).click()
  await expect(page.getByText('No roles in this group right now.')).toBeVisible()
  await page.getByRole('button', { name: 'All', exact: true }).click()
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

test('scam check works signed out, quotes the message and sends nothing', async ({
  page,
}, testInfo) => {
  await page.goto('http://127.0.0.1:5175')
  await page.getByRole('link', { name: 'Check a job message' }).click()
  await expect(page.getByLabel('Paste the message, email or offer letter')).toBeVisible()
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page
    .getByLabel('Paste the message, email or offer letter')
    .fill(
      'Congratulations! You are selected at Infosys. No interview needed.\nPay a refundable security deposit of Rs. 2,500 within 24 hours.\nContact hr@infosys-careers.in on WhatsApp.',
    )
  await page.getByRole('button', { name: 'Check this message' }).click()
  await expect(page.getByRole('heading', { name: /strong warning signs/ })).toBeVisible()
  await expect(page.getByText('“hr@infosys-careers.in”')).toBeVisible()
  expect(requests).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('scam.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  )
  await page.screenshot({ path: testInfo.outputPath('scam-mobile.png'), fullPage: true })
  await page.goto('http://127.0.0.1:5174/#/activity')
  await expect(page.getByRole('heading', { name: 'What’s working' })).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByText('Application analytics', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Match-score history' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('activity.png'), fullPage: true })
})
