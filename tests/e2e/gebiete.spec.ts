// Wald, Bach und Pass: Ortsregel auf der Wegkarte und im Kampf, alle neuen Gruppen auf dem kleinsten Schirm
import { GEBIETE, GRUPPEN, gruppe, MASCHINEN } from '../../src/daten/index.ts'
import { alsText, gebiettext } from '../../src/daten/kartentext.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { baueWeg } from '../../src/sim/weg.ts'
import { GEBIETSTEXT, ORTSREGEL } from '../../src/ui/texte.ts'
import { kampfseite } from './kampfhilfe.ts'
import { expect, test } from './muster.ts'
import { fenster, lauf, oeffne, tippe } from './schirmhilfe.ts'

const NEU = Object.values(GEBIETE).filter((g) => g.haken)

/** Beginn eines Akts in diesem Gebiet */
function imGebiet(id: string): Partial<Lauf> {
  const l = neuerLauf({ seed: 'GEBIET', held: 'ronja', stufe: 0, frei: [] })
  l.akt = GEBIETE[id]!.akt
  l.gebiete = [id]
  while (!l.gebiet) l.weg = baueWeg(l)
  return { akt: l.akt, gebiete: l.gebiete, gebiet: l.gebiet, weg: l.weg }
}

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })
    for (const g of NEU)
      test(`${g.name}: Schild auf der Wegkarte und im Kampf, beide erklären die Ortsregel`, async ({
        page,
      }) => {
        await oeffne(page, imGebiet(g.id))
        const name = ORTSREGEL.titel(g.name, g.regel!)
        const regel = alsText(gebiettext(g.id))
        const schild = page.locator('.ortsschild')
        await expect(schild).toHaveText(g.regel!)
        await expect(page.locator('main h1')).toHaveText(`Akt ${g.akt}: ${GEBIETSTEXT[g.id]!.name}`)
        const boss = gruppe((await lauf(page))!.weg.boss)
        await expect(page.locator('.weg-boss')).toHaveText(boss.name ?? MASCHINEN[boss.maschinen[0]!]!.name)
        await schild.scrollIntoViewIfNeeded()
        const s = (await schild.boundingBox())!
        expect(Math.min(s.width, s.height)).toBeGreaterThanOrEqual(44)
        for (const o of await page.locator('.ort, .weg-boss').all()) {
          const b = (await o.boundingBox())!
          expect(b.x + b.width).toBeLessThanOrEqual(breite)
          const frei =
            b.x >= s.x + s.width || s.x >= b.x + b.width || b.y >= s.y + s.height || s.y >= b.y + b.height
          expect(frei).toBe(true)
        }
        await tippe(schild)
        await expect(fenster(page)).toContainText(name)
        await expect(fenster(page)).toContainText(regel)
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toHaveCount(0)

        await tippe(page.locator('[data-lage=moeglich]').first())
        await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
        expect(gruppe((await lauf(page))!.kampf!.gruppe).gebiet).toBe(g.id)
        const imKampf = page.locator(`.k-relikte [data-ort=${g.id}]`)
        await expect(imKampf).toBeInViewport()
        await page.waitForTimeout(400)
        // Im ersten Zug: Dickicht wirkt im 3., die Strömung im 2., der Gegenwind kommt nicht wieder.
        const zuege = { wald: 2, bach: 1 }[g.id]
        await expect(imKampf.locator('b')).toHaveText(zuege ? [String(zuege)] : [])
        await imKampf.tap()
        await expect(fenster(page)).toContainText(name)
        await expect(fenster(page)).toContainText(regel)
        if (zuege) await expect(fenster(page)).toContainText(ORTSREGEL.wieder(zuege))
        else await expect(fenster(page)).not.toContainText('Wirkt wieder')
      })
  })

test('Dickicht wirkt sichtbar: Im dritten Zug sind alle markiert', async ({ page }) => {
  await oeffne(page, { ...imGebiet('wald'), kraft: 500, maxKraft: 500 })
  await tippe(page.locator('[data-lage=moeglich]').first())
  const s = kampfseite(page)
  const schild = page.locator('.k-relikte [data-ort=wald] b')
  for (let zug = 1; zug < 3; zug++) {
    await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
    await expect(schild).toHaveText(String(3 - zug))
    await page.waitForTimeout(460)
    await s.zugEnde.tap()
    await expect.poll(async () => (await lauf(page))!.kampf!.runde).toBe(zug + 1)
  }
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
  await expect(schild).toHaveText('3')
  const markiert = '.zustaende img[src*=zustand_markiert]'
  await expect(page.locator(`.k-tafel ${markiert}`)).toHaveCount(1)
  await expect(page.locator(`.gegner ${markiert}`)).toHaveCount(await page.locator('.gegner').count())
})

test('alle neuen Gruppen stehen auf 360x640 frei nebeneinander, in jeder Haltung', async ({ kampf }) => {
  test.setTimeout(180_000)
  const { page } = kampf
  await page.setViewportSize({ width: 360, height: 640 })
  for (const g of Object.values(GRUPPEN).filter((x) => x.gebiet)) {
    // Die Musterseite merkt sich den Kampf sonst über das Neuladen.
    await page.evaluate(() => sessionStorage.clear()).catch(() => {})
    await kampf.oeffne({ gruppe: g.id, gebiet: g.gebiet!, akt: g.akt })
    await kampf.stimmt()
    const balken = await page
      .locator('.gegner .balken')
      .evaluateAll((alle) => alle.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
    expect(balken, g.id).toHaveLength(g.maschinen.length)
    balken.forEach((b, i) => {
      expect(b.left, g.id).toBeGreaterThanOrEqual(i ? balken[i - 1]!.right : 0)
      expect(b.right, g.id).toBeLessThanOrEqual(360)
    })
    // Alle drei Haltungen jeder Maschine und der Hintergrund sind wirklich geladen.
    await expect
      .poll(() =>
        page
          .locator('.gegner .stand img, .k-ort')
          .evaluateAll((alle) => alle.filter((b) => !(b as HTMLImageElement).naturalWidth).length),
      )
      .toBe(0)
    await expect(page.locator('.k-ort')).toHaveAttribute('src', new RegExp(`/${g.ort}\\.webp$`))
  }
})
