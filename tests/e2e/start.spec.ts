// Die Startseite im gebauten Spiel. Läuft auch mit BLECH_URL.
import { expect, test } from '@playwright/test'
import { lausche } from './ablage.ts'

declare global {
  interface Window {
    __verstoesse: string[]
  }
}

test('Titel ohne Fehler, höchstens 2 MB vor der Musik, alles von der eigenen Seite', async ({
  page,
  baseURL,
}) => {
  const fehler = lausche(page)
  const fremde: string[] = []
  const groessen: Promise<number>[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) fremde.push(r.url())
  })
  page.on('response', (r) => {
    if (r.ok() && !r.url().includes('/musik/')) groessen.push(r.body().then((b) => b.length))
  })
  await page.goto('./', { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ronja Blechbeisser')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const summe = (await Promise.all(groessen)).reduce((a, b) => a + b, 0)
  expect(summe).toBeGreaterThan(1000)
  expect(summe).toBeLessThan(2_000_000)
  expect(fremde).toEqual([])
  expect(fehler).toEqual([])
})

test('lässt sich auf den Startbildschirm legen', async ({ page }) => {
  await page.goto('./')
  const m = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json())
  expect(m).toMatchObject({
    name: 'Ronja: Blechbeisser',
    short_name: 'Blechbeisser',
    display: 'standalone',
    orientation: 'portrait',
    start_url: './',
    scope: './',
  })
  expect(m.icons.map((i: { purpose: string }) => i.purpose)).toEqual(['any', 'any', 'maskable'])
  // Jedes Symbol gibt es, und es ist so gross wie angegeben.
  const masse = await page.evaluate(
    (symbole) =>
      Promise.all(
        symbole.map(async (src) => {
          const b = await createImageBitmap(await (await fetch(src)).blob())
          return `${b.width}x${b.height}`
        }),
      ),
    m.icons.map((i: { src: string }) => i.src) as string[],
  )
  expect(masse).toEqual(m.icons.map((i: { sizes: string }) => i.sizes))
  expect(await page.locator('html').getAttribute('lang')).toBe('de-CH')
  expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe(m.theme_color)
})

test('die Content-Security-Policy stört nichts und sperrt eingeschleuste Skripte', async ({ page }) => {
  await page.addInitScript(() => {
    window.__verstoesse = []
    document.addEventListener('securitypolicyviolation', (e) => window.__verstoesse.push(e.violatedDirective))
  })
  await page.goto('./', { waitUntil: 'networkidle' })
  expect(await page.evaluate(() => window.__verstoesse)).toEqual([])
  await page.evaluate(() => {
    const s = document.createElement('script')
    s.textContent = 'window.__eingeschleust = true'
    document.head.append(s)
  })
  await expect.poll(() => page.evaluate(() => window.__verstoesse.join())).toContain('script-src')
  expect(await page.evaluate(() => '__eingeschleust' in window)).toBe(false)
})
