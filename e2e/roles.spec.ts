import { expect, test } from '@playwright/test'

test('a resume becomes ranked roles, then a daily feed', async ({ page }, testInfo) => {
  await page.goto('/#/roles')
  // Print a real PDF, so the test covers actual resume parsing.
  const writer = await page.context().newPage()
  await writer.setContent('<h1>Asha Rao</h1><p>Backend developer. Built APIs with Python, FastAPI, Kafka and PostgreSQL.</p>')
  const buffer = await writer.pdf()
  await writer.close()
  await page.getByLabel('Your resume (PDF)').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer })
  await expect(page.getByRole('heading', { name: 'Backend developer' })).toBeVisible()
  await expect(page.getByLabel('Your skills, comma separated')).toHaveValue('Python, PostgreSQL, Kafka, FastAPI')
  await expect(page.getByRole('link', { name: 'Backend Engineer, Groww' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('roles.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('roles-mobile.png'), fullPage: true })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: 'Show Backend developer jobs in Today' }).click()
  await expect(page).toHaveURL(/#\/today/)
  await expect(page.getByRole('heading', { name: /^1 role/ })).toBeVisible()
  await expect(page.getByRole('article', { name: /Backend Engineer/ })).toBeVisible()
})

test('visitors can find their roles without signing in', async ({ page }, testInfo) => {
  // The preview build has no API of its own, so its public calls go to the test server.
  await page.route('**/api/v1/roles/**', async (route) => {
    const response = await route.fetch({ url: route.request().url().replace(':5175', ':8011') })
    await route.fulfill({ response })
  })
  await page.goto('http://127.0.0.1:5175')
  await page.getByRole('link', { name: 'Find my roles' }).click()
  await page.getByLabel('Your skills, comma separated').fill('Python, Kafka')
  await page.getByRole('button', { name: 'Find my roles' }).click()
  await expect(page.getByRole('heading', { name: 'Backend developer' })).toBeVisible()
  await expect(page.getByRole('button', { name: /jobs in Today/ })).toHaveCount(0)
  await page.screenshot({ path: testInfo.outputPath('roles-visitor.png'), fullPage: true })
})
