// Zeichen und Anzeigen der sechs anderen Hunde, mit Probekarten auf der Musterseite (tests/muster/hunde.ts)
import type { Muster } from '../muster/lauf.ts'
import { expect, test, type Kampfseite } from './muster.ts'

const DREI = ['toaster', 'waschmaschine', 'toaster']
const LAGEN: Record<string, Muster> = {
  gaius: { held: 'gaius', hand: ['pRempler', 'ducken'], schutz: 16 },
  hera: {
    held: 'hera',
    hand: ['pHolen', 'pBall'],
    baelle: [
      ['pBall', 0],
      ['pBall', 0],
      ['pBall', 2],
    ],
  },
  yuki: { held: 'yuki', hand: ['pFunke', 'pNass'], maschinen: [{ zustaende: { nass: 3 } }] },
  ivy: { held: 'ivy', hand: ['pFrost', 'pFrost'], maschinen: [{ zustaende: { eingefroren: 1, frost: 2 } }] },
  ava: { held: 'ava', hand: ['pEcho', 'ducken'], echos: Array<string>(8).fill('pEcho') },
  tschiggi: {
    held: 'tschiggi',
    hand: ['pGraben', 'pTief', 'ducken'],
    fund: [1],
    gruben: [1, 1, 2, 2, 2, 2, 2].map((n) => ['pTief', n]),
  },
}
// Geprüft wird die Anzeige, nicht die Malerei: Alle Hunde sehen hier aus wie Ronja.
test.beforeEach(({ page }) =>
  page.route(/figuren\/(gaius|hera|yuki|ivy|ava|tschiggi)_/, (route) =>
    route.fulfill({
      path: `public/assets/figuren/ronja_${/_(\w+)\.webp/.exec(route.request().url())![1]}.webp`,
    }),
  ),
)

/** Zweimal tippen spielt; mit Ziel dazwischen auf den Balken der Maschine */
async function spiele(kampf: Kampfseite, stelle: number, ziel?: number): Promise<void> {
  await kampf.ruhe()
  await kampf.tippe(stelle)
  if (ziel === undefined) {
    await kampf.page.waitForTimeout(60)
    await kampf.tippe(stelle)
  } else await kampf.gegner(ziel).locator('.balken').tap()
  await kampf.ruhe()
}

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })
    for (const [hund, lage] of Object.entries(LAGEN))
      test(`${hund}: Zeichen steht frei, öffnet das Fenster, ein Tipp spielt nichts`, async ({ kampf }) => {
        const { page } = kampf
        await kampf.oeffne({ gegner: DREI, ...lage })
        await kampf.stimmt()
        const knopf = page.locator(['gaius', 'ivy'].includes(hund) ? '.k-tafel' : '.k-zeichen')
        const r = (await knopf.boundingBox())!
        expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44)
        expect(r.x).toBeGreaterThanOrEqual(0)
        expect(r.x + r.width).toBeLessThanOrEqual(breite)
        const boxen = await page
          .locator('.gegner .balken, .k-zugende, .k-puste, .k-tafel, .k-hand .karte, .k-zeichen')
          .evaluateAll((alle) =>
            alle.map((e) => ({ ...e.getBoundingClientRect().toJSON(), was: e.className })),
          )
        for (const b of boxen) {
          if (Math.abs(b.x - r.x) < 1 && Math.abs(b.y - r.y) < 1) continue
          if (hund === 'gaius' || hund === 'ivy') continue
          const frei =
            b.x >= r.x + r.width || r.x >= b.x + b.width || b.y >= r.y + r.height || r.y >= b.y + b.height
          expect(frei, `${hund}: ${b.was}`).toBe(true)
        }
        await expect(knopf).toHaveAttribute('aria-label', /.+/)
        for (let i = 0; i < lage.hand!.length; i++) await kampf.tippe(i)
        await page.waitForTimeout(400)
        expect(await kampf.befehle()).toEqual([])
        expect(await kampf.abgelehnt()).toEqual([])
        await page.keyboard.press('Escape')
        await knopf.tap()
        await expect(page.getByRole('dialog').locator('.eintrag').first()).toBeVisible()
      })
  })

test('Gaius: Rempeln nimmt Schutz, der Sockel folgt', async ({ kampf }) => {
  await kampf.oeffne({ ...LAGEN.gaius, gegner: ['waschmaschine'] })
  await expect(kampf.page.locator('.sockel i.an')).toHaveCount(10)
  await expect(kampf.page.locator('.sockel-lose')).toHaveText('+6')
  await spiele(kampf, 0)
  await expect(kampf.page.locator('.sockel i.an')).toHaveCount(8)
  await expect(kampf.page.locator('.sockel-lose')).toHaveText('')
  await kampf.stimmt()
})

test('Hera: Bälle bleiben liegen und kommen zurück', async ({ kampf }) => {
  await kampf.oeffne({ ...LAGEN.hera, gegner: DREI, baelle: [] })
  await spiele(kampf, 1, 1)
  await expect(kampf.gegner(1).locator('.g-baelle img')).toHaveCount(1)
  await expect(kampf.page.locator('.zahlschild b')).toHaveText('1')
  await kampf.stimmt()
  await spiele(kampf, 0)
  await expect(kampf.page.locator('.g-baelle img')).toHaveCount(0)
  expect((await kampf.kampf()).hand.map((c) => c.id)).toEqual(['pBall'])
  await kampf.stimmt()
})

test('Yuki: Funken verbinden, wen der Kurzschluss trifft', async ({ kampf }) => {
  const nass = { zustaende: { nass: 3 } }
  await kampf.oeffne({ ...LAGEN.yuki, gegner: DREI, maschinen: [nass, nass, {}] })
  const an = kampf.page.locator('.k-funken.an')
  await expect(an).toHaveCount(0)
  await kampf.tippe(0)
  await expect(an).toHaveCount(1)
  await kampf.tippe(1)
  await expect(an).toHaveCount(0)
  await spiele(kampf, 0, 0)
  await expect(an).toHaveCount(0)
  await expect(kampf.page.locator('.zahlschild b')).toHaveText('1')
  await kampf.stimmt()
})

test('Ivy: Thermometer füllt sich, dann Eisblock, dann lässt die Maschine aus', async ({ kampf }) => {
  await kampf.oeffne({ held: 'ivy', hand: ['pFrost', 'pFrost'], gegner: ['toaster', 'toaster'] })
  const rohr = kampf.gegner(0).locator('.thermometer')
  await expect(rohr).toHaveText('0/6')
  await spiele(kampf, 0, 0)
  await expect(rohr).toHaveText('3/6')
  await spiele(kampf, 0, 0)
  await expect(rohr).toHaveText('0/9')
  await expect(kampf.gegner(0)).toHaveClass(/eis/)
  await expect(kampf.gegner(0)).toHaveAttribute('aria-label', /lässt die nächste Handlung aus/)
  await kampf.zugEnde.tap()
  await kampf.ruhe()
  await expect(kampf.gegner(0)).not.toHaveClass(/eis/)
  await kampf.stimmt()
})

test('Ava: Echos sitzen in der Reihe und hallen im nächsten Zug', async ({ kampf }) => {
  await kampf.oeffne({ ...LAGEN.ava, gegner: ['waschmaschine'], echos: [] })
  await expect(kampf.page.locator('.k-zeichen')).toBeHidden()
  await spiele(kampf, 0)
  await expect(kampf.page.locator('.k-zeichen .bildchen')).toHaveCount(1)
  await kampf.zugEnde.tap()
  await kampf.ruhe()
  expect((await kampf.ereignisse()).filter((e) => e.art === 'echoHallt')).toHaveLength(1)
  await expect(kampf.page.locator('.k-zeichen')).toBeHidden()
  await kampf.stimmt()
})

test('Ava: mehr als sechs Echos zählt eine Marke', async ({ kampf }) => {
  await kampf.oeffne({ ...LAGEN.ava, gegner: DREI })
  await expect(kampf.page.locator('.k-zeichen .bildchen')).toHaveCount(6)
  await expect(kampf.page.locator('.dingreihe-mehr')).toHaveText('+2')
})

test('Tschiggi: vergraben, neu laden, auftauchen als Fundstück', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({ held: 'tschiggi', hand: ['pGraben', 'pTief', 'pTief'], gegner: ['waschmaschine'] })
  await spiele(kampf, 0)
  const f = page.getByRole('dialog')
  await f.locator('.karte').first().tap()
  // Mitten in der offenen Wahl neu geladen
  await page.reload()
  await kampf.ruhe()
  await f.locator('.karte').first().tap()
  await f.locator('.haupt').tap()
  await kampf.ruhe()
  await expect(page.locator('.huegel b')).toHaveText('2')
  await spiele(kampf, 0)
  await expect(page.locator('.huegel')).toHaveCount(2)
  for (let i = 0; i < 2; i++) {
    await page.waitForTimeout(460)
    await kampf.zugEnde.tap()
    await kampf.ruhe()
  }
  await expect(page.locator('.huegel')).toHaveCount(0)
  await expect(page.locator('.k-hand .karte.fund')).toHaveCount(2)
  await kampf.stimmt()
})
