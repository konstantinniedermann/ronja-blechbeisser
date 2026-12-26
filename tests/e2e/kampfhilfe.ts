// Echte Kämpfe im gebauten Spiel, gespielt nur über Tippen
import { expect, type Page } from '@playwright/test'
import { karte } from '../../src/daten/index.ts'
import { brauchtZiel, erlaubtKampf } from '../../src/sim/kampf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { Kampfseite } from './muster.ts'
import { lauf } from './schirmhilfe.ts'

/** Handgriffe des Kampfschirms, hier im Spiel statt auf der Musterseite */
export const kampfseite = (page: Page) => new Kampfseite(page, '')

/** Lässt die Maschinen fast umfallen. `nur`: So viele bleiben stehen. */
export async function schwaeche(page: Page, nur = 1): Promise<void> {
  await page.evaluate((n) => {
    const b = window.__blech!
    const l = b.lauf()!
    l.kampf!.gegner.forEach((g, i) => Object.assign(g, { kraft: i < n ? 1 : 0, schutz: 0 }))
    b.setze(l)
  }, nur)
  // Der Schirm ist neu: So lange gilt ein Tipp an derselben Stelle noch als Doppeltipp.
  await page.waitForTimeout(380)
}

/** Der gespeicherte Lauf, wie ihn ein Neustart läse */
export const gespeichert = (page: Page): Promise<Lauf> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('ronja-blechbeisser:test:lauf')!).lauf as Lauf)

/** Die nächste Karte: Angriffe zuerst */
function naechste(l: Lauf, lieber?: string) {
  const k = l.kampf!
  const spielbar = new Set(erlaubtKampf(l).flatMap((b) => (b.art === 'spiele' ? [b.nr] : [])))
  const alle = k.hand.filter((c) => spielbar.has(c.nr))
  return (
    alle.find((c) => c.id === lieber) ??
    alle.find((c) => karte(c.id, c.plus).art === 'angriff') ??
    alle[0] ??
    null
  )
}

/** Ein Schritt des Kampfs: Karte spielen, Wahl treffen oder Zug beenden. Danach ist er ausgeführt und gespeichert.
 * `lieber`: Kennung einer Karte, die vor allen anderen drankommt, sobald sie spielbar ist */
export async function kampfschritt(page: Page, lieber?: string): Promise<void> {
  const s = kampfseite(page)
  // Erst wenn alles gezeigt ist: Beim Abgleich ersetzt der Schirm die Karten, die der Test gerade ausmisst.
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
  const l = (await lauf(page))!
  const k = l.kampf!
  if (k.wahl) {
    const f = page.getByRole('dialog').last()
    const { nrn, anzahl } = k.wahl
    for (const nr of nrn.slice(0, anzahl)) await f.locator(`.karte[data-nr="${nr}"]`).tap()
    await f.locator('.haupt').tap()
  } else {
    const c = naechste(l, lieber)
    if (c) {
      const { x, y } = await s.punkt(k.hand.indexOf(c))
      await page.touchscreen.tap(x, y)
      const da = k.gegner.filter((g) => g.kraft > 0)
      // Die Maschine selbst kann unter der Lesekarte liegen, ihr Balken nie.
      if (brauchtZiel(c) && da.length > 1) await page.locator(`.gegner[data-nr="${da[0]!.nr}"] .balken`).tap()
      else await page.touchscreen.tap(x, y)
    } else {
      // Kurz nach dem Zug der Maschinen nimmt der Knopf absichtlich nichts an.
      await page.waitForTimeout(460)
      await s.zugEnde.tap()
    }
  }
  const vorher = JSON.stringify(l)
  await expect
    .poll(async () => JSON.stringify(await lauf(page)), { intervals: [20, 50, 100] })
    .not.toBe(vorher)
  expect(await gespeichert(page)).toEqual(await lauf(page))
}

/** Spielt den offenen Kampf zu Ende, bis der nächste Schirm steht. Gibt die Zahl der Schritte zurück. */
export async function spieleKampf(page: Page): Promise<number> {
  let schritte = 0
  // Liegt die erste Karte dort, wo eben der Ort auf dem Weg angetippt wurde, gilt ein Tipp so lange als Doppeltipp.
  await page.waitForTimeout(380)
  while ((await lauf(page))!.phase === 'kampf') {
    expect(schritte++, 'Der Kampf nimmt kein Ende').toBeLessThan(400)
    await kampfschritt(page)
  }
  await expect(page.locator('.kampf')).toHaveCount(0)
  // So lange nimmt der Schirm nach einem Kampf nichts an (UNGEFRAGT in app.ts).
  await page.waitForTimeout(750)
  return schritte
}
