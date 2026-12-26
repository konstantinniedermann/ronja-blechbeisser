// Ivy: ein ganzer Kampf mit ihrem Startdeck nur über Tippen, dazu Thermometer und Eisblock mit ihren echten Karten
import type { Page, TestInfo } from '@playwright/test'
import { AKT } from '../../src/ui/texte.ts'
import { expect as erwarte, test as spiel } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { gespeichert, kampfschritt, kampfseite } from './kampfhilfe.ts'
import { expect, test, type Kampfseite } from './muster.ts'
import { knopf, lauf, tippe } from './schirmhilfe.ts'

const GROESSEN = [
  [360, 640],
  [390, 844],
] as const

spiel('ganzer Kampf: einfrieren, neu laden, gewinnen', async ({ page, konsole }) => {
  void konsole
  spiel.skip(...nurLokal)
  spiel.setTimeout(150_000)
  await page.setViewportSize({ width: 360, height: 640 })
  await page.addInitScript(() => {
    if (location.protocol === 'about:') return
    const k = 'ronja-blechbeisser:test:fortschritt'
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"v":1,"einfuehrung":true}')
  })
  await page.goto('./?test')
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.neu({ seed: 'IVY1', held: 'ivy' })
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
    b.setze(l)
  })
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await erwarte(page.locator('.kampf')).toBeVisible()
  // Zähe Maschinen, die wenig anrichten: So kommt das Einfrieren sicher vor.
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    for (const g of l.kampf!.gegner) g.kraft = g.maxKraft = 55
    l.kraft = l.maxKraft = 300
    b.setze(l)
  })
  await page.waitForTimeout(380)

  const erste = page.locator('.gegner').first()
  await erwarte(erste.locator('.thermometer')).toHaveText('0/6')
  const gesehen = { frost: false, eis: false, ausgelassen: false }
  const ladeNeu = async () => {
    const vorher = await lauf(page)
    await page.reload()
    await kampfseite(page).ruhe()
    erwarte(await lauf(page)).toEqual(vorher)
    erwarte(await gespeichert(page)).toEqual(vorher)
  }
  for (let schritte = 0; (await lauf(page))!.phase === 'kampf'; schritte++) {
    erwarte(schritte, 'Der Kampf nimmt kein Ende').toBeLessThan(200)
    const vorher = (await lauf(page))!.kampf!
    await kampfschritt(page)
    const k = (await lauf(page))!.kampf
    if (!k) break
    const g = k.gegner[0]!
    const frost = g.zustaende.frost ?? 0
    if (!gesehen.frost && frost > 0 && !g.zustaende.eingefroren) {
      gesehen.frost = true
      await ladeNeu()
      await erwarte(erste.locator('.thermometer')).toHaveText(`${frost}/6`)
    }
    if (!gesehen.eis && g.zustaende.eingefroren) {
      gesehen.eis = true
      await ladeNeu()
      await erwarte(erste).toHaveClass(/eis/)
      await erwarte(erste.locator('.thermometer')).toHaveText(`${frost}/9`)
    }
    if (vorher.gegner[0]!.zustaende.eingefroren && k.runde > vorher.runde) {
      gesehen.ausgelassen = true
      await kampfseite(page).ruhe()
      await erwarte(erste).not.toHaveClass(/eis/)
    }
  }
  erwarte(gesehen).toEqual({ frost: true, eis: true, ausgelassen: true })
  erwarte((await lauf(page))!.phase).toBe('lohn')
  await erwarte(page.locator('.lohn')).toBeVisible()
})

/** Bilder zum Ansehen. WebKit fügt dafür einen Stil ein, den die Sicherheitsregel der Seite als Fehler meldet. */
const zeige = async (page: Page, info: TestInfo, name: string) => {
  if (info.project.name === 'chromium') await page.screenshot({ path: info.outputPath(`${name}.png`) })
}

const spiele = async (kampf: Kampfseite, stelle: number, ziel: number) => {
  await kampf.ruhe()
  await kampf.tippe(stelle)
  await kampf.gegner(ziel).locator('.balken').tap()
  await kampf.ruhe()
}

for (const [width, height] of GROESSEN)
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })

    test('Thermometer: leer, bald, gefroren, höher; das Fenster erklärt es', async ({ kampf }, info) => {
      const { page } = kampf
      await kampf.oeffne({
        held: 'ivy',
        relikte: ['kuehlakku'],
        gegner: ['toaster', 'waschmaschine', 'toaster'],
        hand: ['eishauch+', 'eishauch', 'kaltstellen', 'eispickel', 'nordwind'],
        zug: ['kalteSchnauze', 'kuehlBleiben'],
        puste: 9,
      })
      const rohr = (i: number) => kampf.gegner(i).locator('.thermometer')
      await expect(rohr(0)).toHaveText('0/6')
      await expect(rohr(0)).not.toHaveClass(/bald/)
      await spiele(kampf, 0, 0)
      await expect(rohr(0)).toHaveText('4/6')
      await expect(rohr(0)).toHaveClass(/bald/)
      await expect(rohr(1)).not.toHaveClass(/bald/)
      await zeige(page, info, 'bald')
      await spiele(kampf, 0, 0)
      await expect(rohr(0)).toHaveText('0/9')
      await expect(kampf.gegner(0)).toHaveClass(/eis/)
      await kampf.stimmt()
      await zeige(page, info, 'eis')

      // Jedes Thermometer bleibt in der Spalte seiner Maschine.
      for (let i = 0; i < 3; i++) {
        const [r, g] = [(await rohr(i).boundingBox())!, (await kampf.gegner(i).boundingBox())!]
        expect(r.x).toBeGreaterThanOrEqual(g.x - 1)
        expect(r.x + r.width).toBeLessThanOrEqual(g.x + g.width + 1)
      }
      const tafel = page.locator('.k-tafel')
      expect((await tafel.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await tafel.tap()
      const f = page.getByRole('dialog')
      await expect(f).toContainText('Toaster links: 0 von 9, eingefroren')
      await expect(f).toContainText('Bei so viel Frost friert die Maschine ein.')
      await zeige(page, info, 'fenster')
    })

    test('weniger Bewegung: Eis und Thermometer stehen still', async ({ kampf }, info) => {
      await kampf.oeffne({
        held: 'ivy',
        wenigerBewegung: 'an',
        gegner: ['toaster', 'waschmaschine', 'toaster', 'toaster'],
        maschinen: [
          { zustaende: { eingefroren: 1, frost: 8 }, schwelle: 9 },
          { zustaende: { frost: 5, matt: 2, markiert: 1 } },
          { zustaende: { frost: 11 }, schwelle: 12 },
        ],
        relikte: ['thermometer'],
        hand: ['eiszapfen', 'splittern', 'frostluft', 'schneegestoeber', 'eisbahn'],
      })
      await expect(kampf.gegner(1).locator('.thermometer')).toHaveText('5/5')
      // Kurz vor der Schwelle leuchtet es, aber nicht bei einer, die schon eingefroren ist.
      const schein = (i: number) => kampf.gegner(i).locator('.thermometer-rohr')
      await expect(schein(0)).toHaveCSS('box-shadow', 'none')
      await expect(schein(1)).not.toHaveCSS('box-shadow', 'none')
      // Auch zweistellig bleibt die Zahl ganz zu sehen.
      const lang = kampf.gegner(2).locator('.thermometer')
      await expect(lang).toHaveText('11/11')
      const [zahl, rohr] = [
        (await lang.locator('b').boundingBox())!,
        (await lang.locator('.thermometer-rohr').boundingBox())!,
      ]
      expect(zahl.x).toBeGreaterThanOrEqual(rohr.x)
      expect(zahl.x + zahl.width).toBeLessThanOrEqual(rohr.x + rohr.width)
      const laufen = await kampf.page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a instanceof CSSAnimation && /^(eis|frost)-/.test(a.animationName)).length,
      )
      expect(laufen).toBe(0)
      await zeige(kampf.page, info, 'ruhig')
    })
  })
