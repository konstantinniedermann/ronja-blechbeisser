// Das Fenster steht fest: Kein Wisch schiebt die Seite, nur Listen rollen.
import { EINSTELLUNGEN, HILFE, TITEL } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { knopf, tippe } from './schirmhilfe.ts'

/** Ein Finger, wie ihn der Browser meldet: Wird die Bewegung abgelehnt, rollt nichts. */
const wische = (wo: string, dy: number) => {
  const e = document.querySelector(wo)!
  const r = e.getBoundingClientRect()
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
  const schicke = (art: string, nachY: number) => {
    const ereignis = new Event(art, { bubbles: true, cancelable: true })
    Object.assign(ereignis, { touches: [{ clientX: x, clientY: nachY }] })
    e.dispatchEvent(ereignis)
    return ereignis.defaultPrevented
  }
  schicke('touchstart', y)
  return schicke('touchmove', y + dy)
}

test('die Seite rollt nie, eine lange Liste schon', async ({ page, konsole }) => {
  void konsole
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('./')
  await expect(knopf(page, TITEL.einstellungen)).toBeVisible()
  const lage = () =>
    page.evaluate(() => {
      scrollTo(0, 200)
      document.body.scrollTop = 200
      document.documentElement.scrollTop = 200
      const { position, overflow } = getComputedStyle(document.body)
      return {
        position,
        overflow,
        oben: document.querySelector('#app')!.getBoundingClientRect().top,
        hoehe: document.querySelector('#app')!.clientHeight - innerHeight,
      }
    })
  expect(await lage()).toEqual({ position: 'fixed', overflow: 'hidden', oben: 0, hoehe: 0 })
  expect(await page.evaluate(`(${wische})('.titel', -80)`)).toBe(true)
  await tippe(knopf(page, TITEL.einstellungen))
  await tippe(knopf(page, HILFE.knopf))
  const liste = page.locator('.hilfe')
  await expect(liste).toBeVisible()
  // Oben angekommen, federt sie nicht weiter; nach unten rollt sie.
  expect(await page.evaluate(`(${wische})('.hilfe p', 80)`)).toBe(true)
  expect(await page.evaluate(`(${wische})('.hilfe p', -80)`)).toBe(false)
  // Zittert der Finger zuerst zur falschen Seite, ist noch nichts entschieden.
  expect(await page.evaluate(`(${wische})('.hilfe p', 2)`)).toBe(false)
  expect((await lage()).oben).toBe(0)
})

test('Hinweise: ein Schalter für alles, und sie lassen sich von vorn beginnen', async ({ page, konsole }) => {
  void konsole
  await page.goto('./')
  await tippe(knopf(page, TITEL.einstellungen))
  const schalter = page.locator('[data-schalter=hinweise]')
  await expect(schalter).toHaveAttribute('aria-checked', 'true')
  await tippe(schalter)
  await page.reload()
  await expect(schalter).toHaveAttribute('aria-checked', 'false')
  await tippe(knopf(page, EINSTELLUNGEN.einfuehrung))
  await expect(schalter).toHaveAttribute('aria-checked', 'true')
})
