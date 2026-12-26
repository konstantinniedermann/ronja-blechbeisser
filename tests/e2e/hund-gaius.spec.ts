// Gaius: Steinsockel mit Linie und losem Haufen, dazu ein ganzer Kampf im Spiel, nur mit Tippen
import type { Page } from '@playwright/test'
import { erlaubtKampf } from '../../src/sim/kampf.ts'
import { standfest } from '../../src/sim/rechnen.ts'
import type { Muster } from '../muster/lauf.ts'
import { lausche } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { gespeichert, kampfschritt, kampfseite, spieleKampf } from './kampfhilfe.ts'
import { expect, test, type Kampfseite } from './muster.ts'
import { an, lauf } from './schirmhilfe.ts'

const LAGE: Muster = {
  held: 'gaius',
  hand: ['schulterstoss', 'hinsetzen'],
  gegner: ['toaster', 'waschmaschine', 'toaster'],
  relikte: ['breitesHalsband'],
}
const steine = (page: Page) => page.locator('.sockel-steine .an')
const lose = (page: Page) => page.locator('.sockel-haufen .an')

for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })

    test('Sockel: bis zur Linie Steine, darüber wächst der lose Haufen', async ({ kampf }) => {
      const { page } = kampf
      for (const [schutz, fest, haufen, zahl] of [
        [0, 0, 0, ''],
        [7, 7, 0, ''],
        [10, 10, 0, ''],
        [11, 10, 1, '+1'],
        [16, 10, 3, '+6'],
        [120, 10, 6, '+110'],
      ] as const) {
        await kampf.oeffne({ ...LAGE, schutz })
        await expect(steine(page)).toHaveCount(fest)
        await expect(lose(page)).toHaveCount(haufen)
        await expect(page.locator('.sockel-lose')).toHaveText(zahl)
        await expect(page.locator('.sockel-grenze')).toHaveText('10')
        await expect(page.locator('.sockel-wucht')).toHaveText(String(Math.ceil(schutz / 2)))
        await pruefeLage(kampf)
      }
    })
  })

/** Nichts vom Sockel ragt hinaus oder liegt auf dem Nachbarn, und die Linie ist wirklich zu sehen. */
async function pruefeLage({ page }: Kampfseite): Promise<void> {
  const r = await page.locator('.k-tafel').evaluate((tafel) => {
    const kasten = (e: Element) => {
      const { left, right } = e.getBoundingClientRect()
      return { left, right }
    }
    const linie = tafel.querySelector('.sockel-linie')!
    const { right, y, height } = linie.getBoundingClientRect()
    const zahl = tafel.querySelector('.sockel-lose > b')!
    return {
      tafel: kasten(tafel),
      steine: kasten(tafel.querySelector('.sockel-steine')!),
      linie: kasten(linie),
      zahl: kasten(zahl),
      wucht: kasten(tafel.querySelector('.sockel-wucht')!),
      frei: document.elementFromPoint(right - 1, y + height / 2)?.closest('.k-tafel') === tafel,
    }
  })
  expect(r.frei).toBe(true)
  expect(r.steine.right - r.steine.left).toBeGreaterThanOrEqual(50)
  expect(r.steine.right).toBeLessThanOrEqual(r.linie.left)
  expect(r.zahl.right).toBeLessThanOrEqual(r.wucht.left + 0.5)
  expect(r.wucht.right).toBeLessThanOrEqual(r.tafel.right + 0.5)
}

test('Schwerpunkt und Sandsack heben die Linie, das Fenster erklärt sie', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({ ...LAGE, relikte: ['sandsack'], hand: ['schwerpunkt'], schutz: 21 })
  await expect(page.locator('.sockel-grenze')).toHaveText('15')
  await expect(page.locator('.sockel-lose')).toHaveText('+6')
  await kampf.tippe(0)
  await kampf.tippe(0)
  await kampf.stimmt()
  await expect(page.locator('.sockel-grenze')).toHaveText('21')
  await expect(steine(page)).toHaveCount(10)
  await expect(page.locator('.sockel-lose')).toHaveText('')
  await page.locator('.k-tafel').tap()
  const f = page.getByRole('dialog')
  await expect(f).toContainText('Standfest 21')
  await expect(f).toContainText('Bis zu 21 Schutz bleiben stehen')
  await expect(f).toContainText('11 Wucht')
})

test('Kuscheldecke, Unbeirrbar und zwei Denkmäler: Das Fenster sagt, was jetzt gilt, alle Bilder sind da', async ({
  kampf,
}) => {
  const { page } = kampf
  const f = page.getByRole('dialog')
  const bleibt = 'Im nächsten Zug bleibt aller Schutz stehen'
  const verfaellt = 'Was darüber liegt, ist im nächsten Zug weg'
  const gratis = 'zählt als Wucht und bleibt trotzdem stehen'
  const bezahlt = 'Die Hälfte deines Schutzes geht weg'

  await kampf.oeffne({ ...LAGE, schutz: 24, zustaende: { denkmal: 1, denkmalPlus: 1 } })
  await expect(page.locator('.k-tafel .zustand img')).toHaveCount(2)
  await page.locator('.k-tafel').tap()
  await expect(f).toContainText(verfaellt)
  await expect(f).toContainText(bezahlt)
  await expect(f.locator('.eintrag img')).toHaveCount(4)
  await page.waitForLoadState('networkidle')
  await expect(page.locator('img.fehlt')).toHaveCount(0)

  await kampf.oeffne({ ...LAGE, schutz: 24, zustaende: { decke: 1 } })
  await page.locator('.k-tafel').tap()
  await expect(f).toContainText(bleibt)
  await expect(f).not.toContainText(verfaellt)
  await expect(f).toContainText(bezahlt)

  await kampf.oeffne({ ...LAGE, schutz: 24, zustaende: { unbeirrbar: 1 } })
  await page.locator('.k-tafel').tap()
  await expect(f).toContainText(verfaellt)
  await expect(f).toContainText(gratis)
  await expect(f).not.toContainText(bezahlt)
})

test('ein ganzer Kampf: Schutz legen, neu laden, rempeln, bis zum Sieg', async ({ page }) => {
  test.skip(...nurLokal)
  test.setTimeout(120_000)
  const fehler = lausche(page)
  await page.addInitScript(() => {
    // Eine leere Seite hat keinen Speicher.
    if (location.protocol === 'about:') return
    const k = 'ronja-blechbeisser:test:fortschritt'
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"v":1,"einfuehrung":true}')
  })
  await page.goto('./?test')
  await page.evaluate(() => window.__blech!.neu({ seed: 'GAIUS1', held: 'gaius', frei: [] }))
  const start = (await lauf(page))!
  expect(start.held).toBe('gaius')
  await an(page, 'kampf', start)
  const s = kampfseite(page)

  // Erst sitzen: alles ausgeben, was Schutz gibt
  const spiele = async (ids: string[]) => {
    await s.ruhe()
    const l = (await lauf(page))!
    const { hand } = l.kampf!
    const geht = new Set(erlaubtKampf(l).flatMap((b) => (b.art === 'spiele' ? [b.nr] : [])))
    const i = hand.findIndex((c) => ids.includes(c.id) && geht.has(c.nr))
    if (i < 0) return false
    const erstes = l.kampf!.gegner.find((g) => g.kraft > 0)!
    await s.tippe(i)
    if (ids.includes('schulterstoss') && l.kampf!.gegner.filter((g) => g.kraft > 0).length > 1)
      await page.locator(`.gegner[data-nr="${erstes.nr}"] .balken`).tap()
    else await s.tippe(i)
    await expect.poll(async () => (await lauf(page))!.kampf?.hand.length).not.toBe(hand.length)
    return true
  }
  const zugEnde = async () => {
    await s.ruhe()
    const { runde } = (await lauf(page))!.kampf!
    await page.waitForTimeout(460)
    await s.zugEnde.tap()
    await expect.poll(async () => (await lauf(page))!.kampf?.runde).toBe(runde + 1)
  }
  let gerempelt = false
  let neuGeladen = false
  for (let runde = 0; runde < 8 && !gerempelt; runde++) {
    while (await spiele(['hinsetzen', 'breitMachen']));
    await s.ruhe()
    const l = (await lauf(page))!
    const { schutz } = l.kampf!
    if (schutz > 0 && !neuGeladen) {
      // Mitten im Zug neu geladen: derselbe Stand, derselbe Sockel
      expect(await gespeichert(page)).toEqual(l)
      await page.reload()
      await expect(page.locator('.kampf')).toBeVisible()
      await s.ruhe()
      expect(await lauf(page)).toEqual(l)
      await expect(steine(page)).toHaveCount(Math.min(10, schutz))
      await expect(page.locator('.sockel-lose')).toHaveText(schutz > 10 ? `+${schutz - 10}` : '')
      neuGeladen = true
    }
    if (schutz > 0 && (await spiele(['schulterstoss']))) {
      await s.ruhe()
      const danach = (await lauf(page))!.kampf
      if (danach) {
        expect(danach.schutz).toBe(Math.floor(schutz / 2))
        await expect(steine(page)).toHaveCount(Math.min(10, danach.schutz))
      }
      gerempelt = true
    } else {
      await zugEnde()
      const jetzt = (await lauf(page))!
      expect(jetzt.kampf!.schutz).toBeLessThanOrEqual(standfest(jetzt))
    }
  }
  expect([neuGeladen, gerempelt]).toEqual([true, true])
  if ((await lauf(page))!.phase === 'kampf') await kampfschritt(page)
  await spieleKampf(page)
  expect((await lauf(page))!.phase).toBe('lohn')
  expect(fehler).toEqual([])
})
