// Zeichen und Anzeigen der sechs anderen Hunde, mit Probekarten auf der Musterseite (tests/muster/hunde.ts)
import type { Page } from '@playwright/test'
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
const VIER = ['toaster', 'waschmaschine', 'toaster', 'drohne']
/** Vier volle Tafeln: zweistellige Zahlen, Schutz, mehr Zustände, als Platz haben, und bei jeder Maschine Bälle */
const VOLL: Muster = {
  gegner: VIER,
  zustaende: { matt: 2, markiert: 1, struppig: 4 },
  maschinen: [
    { schutz: 12, zustaende: { matt: 12, markiert: 11, nass: 12 } },
    { schutz: 15, zustaende: { matt: 2, markiert: 1, biss: 13, nass: 9 } },
    { zustaende: { eingefroren: 1, matt: 1, frost: 11, nass: 13 }, schwelle: 12 },
    { schutz: 24, zustaende: { matt: 2, frost: 14, markiert: 13, nass: 14 }, schwelle: 18 },
  ],
  baelle: [0, 0, 0, 0, 1, 1, 1, 2, 2, 3].map((i) => ['pBall', i]),
}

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

/** Anzeigen, die sich überdecken oder über den Rand ragen */
const ueberlappt = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const was = [
      ...['.absicht', '.balken', '.balken-schutz', '.zustand', '.thermometer', '.g-baelle'],
      ...['.k-tafel', '.k-zeichen', '.dingreihe-mehr', '.k-puste', '.k-zugende', '.k-hand .karte'],
    ]
    const alle = was
      .flatMap((w) => [...document.querySelectorAll(w)])
      .map((e) => ({ e, r: e.getBoundingClientRect(), s: `${e.className} «${e.textContent}»` }))
      .filter(({ r }) => r.width > 0)
    const mist = alle
      .filter(({ r }) => r.left < -0.5 || r.right > innerWidth + 0.5)
      .map(({ s }) => `Rand: ${s}`)
    for (const [i, a] of alle.entries())
      for (const b of alle.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue
        if (a.e.matches('.karte') && b.e.matches('.karte')) continue
        // Der Schutz ist höher als sein Balken und ragt in die Zeilen der eigenen Tafel.
        const tafel = a.e.closest('.gegner')
        if (tafel?.contains(b.e) && [a, b].some(({ e }) => e.matches('.balken-schutz'))) continue
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        if (x > 0.5 && y > 0.5) mist.push(`${a.s} × ${b.s}: ${x.toFixed(1)}x${y.toFixed(1)}`)
      }
    return mist
  })
/** Schrift, die über die Fläche hinausragt, auf der sie steht */
const abgeschnitten = (page: Page, schrift: string, flaeche: string): Promise<string[]> =>
  page.locator(schrift).evaluateAll((alle, flaeche) => {
    const mist: string[] = []
    for (const e of alle) {
      const bereich = document.createRange()
      bereich.selectNodeContents(e)
      const [t, f] = [bereich.getBoundingClientRect(), e.closest(flaeche)!.getBoundingClientRect()]
      if (t.width > 0 && (t.left < f.left + 1 || t.right > f.right - 1)) mist.push(e.textContent)
    }
    return mist
  }, flaeche)
/** Stellen der Maschinen, deren Ballreihe nicht ganz zu sehen ist */
const verdeckt = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    // Sonst sähe elementFromPoint durch den Hund und die Bälle hindurch.
    const was = document.querySelectorAll<HTMLElement>('.gegner, .gegner *, .k-held, .k-held *')
    for (const e of was) e.style.pointerEvents = 'auto'
    const mist: string[] = []
    for (const [i, reihe] of document.querySelectorAll('.g-baelle').entries()) {
      const r = reihe.getBoundingClientRect()
      for (const u of [0.08, 0.3, 0.5, 0.7, 0.92])
        for (const v of [0.1, 0.5, 0.9]) {
          const da = document.elementFromPoint(r.x + r.width * u, r.y + r.height * v)
          if (!da || !reihe.contains(da)) mist.push(`${i}: ${da?.className || da?.parentElement?.className}`)
        }
    }
    for (const e of was) e.style.pointerEvents = ''
    return [...new Set(mist)]
  })

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })
    for (const [hund, lage] of Object.entries(LAGEN))
      test(`${hund}: Zeichen steht frei, öffnet das Fenster, ein Tipp spielt nichts`, async ({ kampf }) => {
        const { page } = kampf
        await kampf.oeffne({ ...VOLL, ...lage, maschinen: VOLL.maschinen!, baelle: VOLL.baelle! })
        await kampf.stimmt()
        const knopf = page.locator(['gaius', 'ivy'].includes(hund) ? '.k-tafel' : '.k-zeichen')
        const r = (await knopf.boundingBox())!
        expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44)
        expect(r.x).toBeGreaterThanOrEqual(0)
        expect(r.x + r.width).toBeLessThanOrEqual(breite)
        expect(await ueberlappt(page)).toEqual([])
        await expect(knopf).toHaveAttribute('aria-label', /.+/)
        for (let i = 0; i < lage.hand!.length; i++) await kampf.tippe(i)
        await page.waitForTimeout(400)
        expect(await kampf.befehle()).toEqual([])
        expect(await kampf.abgelehnt()).toEqual([])
        await page.keyboard.press('Escape')
        await knopf.tap()
        await expect(page.getByRole('dialog').locator('.eintrag').first()).toBeVisible()
      })

    for (const held of ['ronja', 'gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi'] as const)
      test(`${held}: verdeckt keinen Ball, bei einer bis vier Maschinen`, async ({ kampf }) => {
        await kampf.oeffne()
        for (const n of [1, 2, 3, 4])
          for (const gegner of [VIER.slice(0, n), Array<string>(n).fill('maehroboter')]) {
            const baelle = Array.from({ length: n * 3 }, (_, i) => ['pBall', i % n] as [string, number])
            await kampf.wechsle({ held, hand: ['ducken'], gegner, baelle })
            await expect(kampf.page.locator('.g-baelle img')).toHaveCount(n * 3)
            expect(await verdeckt(kampf.page), gegner.join()).toEqual([])
          }
      })

    test('Raureif: Die Absicht zeigt ungleiche Treffer als Summe', async ({ kampf }) => {
      const { page } = kampf
      // Das Proberelikt hat kein eigenes Bild.
      await page.route(/pRaureif\.webp$/, (route) =>
        route.fulfill({ path: 'public/assets/symbole/relikt_kuscheldecke.webp' }),
      )
      await kampf.oeffne({ ...VOLL, held: 'ivy', hand: ['ducken'], relikte: ['pRaureif'], baelle: [] })
      // 5 und 13 Biss, davon drei Viertel wegen Matt: 13,5. Mit 1 Frost 12,75, mit 2 Frost 12, je abgerundet
      const absicht = kampf.gegner(1).locator('.absicht')
      await expect(absicht).toHaveText('37')
      await expect(absicht).toHaveAttribute('aria-label', /13, 12, 12$/)
      await expect(kampf.gegner(1)).toHaveAttribute('aria-label', /13, 12, 12/)
      expect(await ueberlappt(page)).toEqual([])
    })

    test('volle Tafeln: Zahlen ganz, das Eigene nie unter «+N»', async ({ kampf }) => {
      const { page } = kampf
      for (const held of ['yuki', 'ivy', 'ronja'] as const)
        for (const gegner of [VIER, VIER.slice(0, 2)]) {
          await kampf.oeffne({ ...VOLL, held, hand: ['ducken'], gegner, baelle: [] })
          expect(await abgeschnitten(page, '.balken-text', '.rille')).toEqual([])
          expect(await abgeschnitten(page, '.thermometer-rohr b', '.thermometer-rohr')).toEqual([])
          expect(await ueberlappt(page), `${held}, ${gegner.length}`).toEqual([])
          for (const [i, m] of VOLL.maschinen!.slice(0, gegner.length).entries()) {
            const zeile = kampf.gegner(i)
            if (held === 'yuki')
              await expect(zeile.locator('[data-z=nass]')).toHaveText(`${m.zustaende!.nass}`)
            if (held === 'ivy')
              await expect(zeile.locator('.thermometer')).toHaveText(
                `${m.zustaende!.frost ?? 0}/${m.schwelle ?? 6}`,
              )
            expect(await zeile.locator('.zustand:not(.mehr)').count()).toBeGreaterThan(0)
            if (gegner.length === 4) await expect(zeile.locator('.zustand.mehr')).toHaveText(/^\+\d$/)
          }
        }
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

/** Schreibt mit, woher und wohin Dinge über den Schirm fliegen (.schwebt.ding). */
const fluege = (page: Page) =>
  page.addInitScript(() => {
    const { animate } = Element.prototype
    const alle: number[][][] = []
    Object.assign(window, { fluege: alle })
    Element.prototype.animate = function (bilder, o) {
      if (this.matches('.ding'))
        alle.push(
          (bilder as Keyframe[]).map((b) =>
            /translate\((-?[\d.]+)px, (-?[\d.]+)px/.exec(String(b.transform))!.slice(1).map(Number),
          ),
        )
      return animate.call(this, bilder, o)
    }
  })
const geflogen = (page: Page): Promise<number[][][]> =>
  page.evaluate(() => (window as unknown as { fluege: number[][][] }).fluege)

for (const [held, m] of Object.entries({
  ava: { hand: ['pEcho'], echos: ['pEcho'] },
  tschiggi: { hand: ['pTief'], gruben: [['pTief', 1]] },
} satisfies Record<string, Muster>) as ['ava' | 'tschiggi', Muster][])
  test(`${held}: Was fliegt, startet beim Zeichen, auch wenn es gerade leer wird`, async ({ kampf }) => {
    const { page } = kampf
    await fluege(page)
    await kampf.oeffne({ held, gegner: ['waschmaschine'], ...m })
    const r = (await page.locator('.k-zeichen').boundingBox())!
    await kampf.zugEnde.tap()
    await kampf.ruhe()
    await expect(page.locator('.k-zeichen')).toBeHidden()
    const alle = await geflogen(page)
    expect(alle).toHaveLength(1)
    const [von, nach] = [alle[0]![0]!, alle[0]!.at(-1)!]
    expect(Math.abs(von[0]! - r.x - r.width / 2)).toBeLessThan(12)
    expect(Math.abs(von[1]! - r.y - r.height / 2)).toBeLessThan(12)
    // Das Echo trifft die Maschine, die Karte kommt zum Hund.
    const ziel = held === 'ava' ? kampf.gegner(0) : page.locator('.k-held')
    const z = (await ziel.boundingBox())!
    expect(Math.abs(nach[0]! - z.x - z.width / 2)).toBeLessThan(12)
  })

test('Ava: zwölf Echos halten den neuen Zug nicht auf', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({
    held: 'ava',
    gegner: ['waschmaschine'],
    hand: ['pEcho'],
    echos: Array<string>(12).fill('pEcho'),
  })
  const dauer = page.evaluate(
    () =>
      new Promise<number>((fertig) => {
        const schirm = document.querySelector<HTMLElement>('.kampf')!
        let ab = 0
        new MutationObserver(() => {
          if (schirm.dataset.spielt === 'karte') ab ||= performance.now()
          else if (ab && schirm.dataset.spielt === 'nein') fertig(performance.now() - ab)
        }).observe(schirm, { attributeFilter: ['data-spielt'] })
      }),
  )
  await kampf.zugEnde.tap()
  expect(await dauer).toBeLessThan(2500)
  expect((await kampf.ereignisse()).filter((e) => e.art === 'echoHallt')).toHaveLength(12)
  await kampf.stimmt()
})
