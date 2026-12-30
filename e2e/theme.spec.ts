import { expect, test, type Page } from '@playwright/test'

/** Visible text below WCAG AA contrast (4.5, or 3 for large text), measured as rendered. */
const lowContrast = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const rgba = (color: string): number[] => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
      return [r, g, b, a / 255]
    }
    const over = (top: number[], under: number[]): number[] => [
      ...[0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])),
      1,
    ]
    const luminance = (color: number[]): number => {
      const [r, g, b] = color.slice(0, 3).map((value) => {
        const part = value / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const background = (element: Element | null): number[] => {
      if (!element) return [255, 255, 255, 1]
      const own = rgba(getComputedStyle(element).backgroundColor)
      return own[3] === 1 ? own : over(own, background(element.parentElement))
    }
    const found = new Set<string>()
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      const field = element.matches('input:not([type=checkbox]):not([type=radio]), select, textarea')
      const text = field
        ? 'field'
        : [...element.childNodes]
            .filter((node) => node.nodeType === Node.TEXT_NODE)
            .map((node) => node.textContent?.trim())
            .join('')
      if (!text || !element.checkVisibility() || element.closest(':disabled, .sr-only, option')) continue
      const under = background(element)
      const pairs = [getComputedStyle(element)]
      if (field && element.hasAttribute('placeholder')) pairs.push(getComputedStyle(element, '::placeholder'))
      for (const style of pairs) {
        const [a, b] = [luminance(over(rgba(style.color), under)), luminance(under)]
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        const size = parseFloat(style.fontSize)
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700)
        if (ratio < (large ? 3 : 4.5)) found.add(`${ratio.toFixed(2)} ${element.className}: ${text.slice(0, 40)}`)
      }
    }
    return [...found]
  })

test('dark mode is remembered, readable on every screen and optional', async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()

  await page.goto('/#/jobs')
  const job = page.locator('a[href^="#/jobs/"][href$="/prepare"], a[href^="#/jobs/"][href$="/tracking"]').first()
  await expect(job).toBeVisible()
  const base = (await job.getAttribute('href'))!.replace(/\/[a-z]+$/, '')
  await page.goto(`/${base}/prepare`)
  const tabs = await page
    .locator('.job-tabs a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!))
  expect(tabs.length).toBeGreaterThan(3)

  const problems: string[] = []
  for (const route of ['#/today', '#/roles', '#/jobs', '#/jobs/new', '#/evidence', '#/activity', '#/check', '#/settings', '#/sample', ...tabs]) {
    await page.goto(`/${route}`)
    await expect(page.locator('main h1, main h2').first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.querySelectorAll('details').forEach((item) => (item.open = true)))
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(250) // Colour transitions last 160 ms.
    if (route === '#/roles') {
      await page.getByLabel('Your skills, comma separated').fill('Python, PostgreSQL')
      await page.getByRole('button', { name: 'Find my roles' }).click()
      await expect(page.getByRole('heading', { name: 'Backend developer' })).toBeVisible()
    }
    if (route === '#/check') {
      await page.getByRole('textbox').fill('Pay a registration fee of Rs 999 to confirm your seat.')
      await page.getByRole('button', { name: 'Check this message' }).click()
    }
    problems.push(...(await lowContrast(page)).map((item) => `${route} ${item}`))
    await page.screenshot({
      path: testInfo.outputPath(`dark-${route.replace(/\W+/g, '-')}.png`),
      fullPage: true,
    })
  }
  expect(problems).toEqual([])

  await page.setViewportSize({ width: 360, height: 780 })
  const brand = await page.getByRole('link', { name: 'Resume Automator home' }).boundingBox()
  const toggle = await page.getByRole('button', { name: 'Switch to light mode' }).boundingBox()
  expect(Math.abs(brand!.y + brand!.height / 2 - toggle!.y - toggle!.height / 2)).toBeLessThan(4)
  await page.screenshot({ path: testInfo.outputPath('dark-phone.png') })
  await page.setViewportSize({ width: 1280, height: 800 })

  await page.goto('/#/settings')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('radio', { name: 'Match my device' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ media: 'print' })
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)')
  await page.emulateMedia({ media: 'screen' })

  await page.goto('http://127.0.0.1:5175')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.waitForTimeout(250)
  expect(await lowContrast(page)).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('dark-welcome.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('dark-welcome-mobile.png'), fullPage: true })
})
