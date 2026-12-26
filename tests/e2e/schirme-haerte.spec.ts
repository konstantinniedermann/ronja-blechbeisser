// Was beim Prüfen der Schirme auffiel: schnelle Tipps, Testspeicher, beendete Läufe, zwei Tabs, Lesbarkeit.
import type { Locator, Page } from '@playwright/test'
import { KARTEN, RELIKTE, SPUREN } from '../../src/daten/index.ts'
import {
  ALLG,
  DECKWAHL,
  ENDE,
  KOPF,
  LETZTE,
  MENUE,
  RAST,
  SPUR,
  TITEL,
  WAHL,
  WEG,
} from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import {
  an,
  anSpur,
  fenster,
  gewinne,
  knopf,
  lauf,
  losgehen,
  oeffne,
  tippe,
  titel,
  verliere,
} from './schirmhilfe.ts'

test.skip(...nurLokal)
test.use({ viewport: { width: 360, height: 640 } })

const weiterspielen = (page: Page) => page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) })

/** Tippt schnell hintereinander auf dieselbe Stelle, egal was dort gerade liegt. */
async function trommle(page: Page, wo: Locator | { x: number; y: number }, wieOft: number): Promise<void> {
  await page.waitForTimeout(400)
  let stelle = wo as { x: number; y: number }
  if ('boundingBox' in wo) {
    await wo.scrollIntoViewIfNeeded()
    const r = (await wo.boundingBox())!
    stelle = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  for (let i = 0; i < wieOft; i++) {
    if (i) await page.waitForTimeout(110)
    await page.touchscreen.tap(stelle.x, stelle.y)
  }
  await page.waitForTimeout(500)
}

for (const n of [2, 4, 8]) {
  test(`${n} schnelle Tipps: Das Aktbild startet keinen Kampf`, async ({ page, konsole }) => {
    void konsole
    // Wo der erste Ort liegen wird
    await oeffne(page)
    const r = (await page.locator('[data-lage=moeglich]').first().boundingBox())!
    await page.evaluate(() => void window.__blech!.neu({ seed: 'ORTE1' }))
    await expect(page.locator('.aktbild')).toBeVisible()
    await trommle(page, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, n)
    await expect(page.locator('.wegschirm')).toBeVisible()
    expect(await lauf(page)).toMatchObject({ phase: 'weg', reihe: 0 })
  })

  test(`${n} schnelle Tipps: Kiste, Stand, Üben, Karte loswerden wirken einmal`, async ({
    page,
    konsole,
  }) => {
    void konsole
    await an(page, 'kiste')
    await trommle(page, knopf(page, ALLG.nehmen), n)
    expect(await lauf(page)).toMatchObject({ phase: 'kiste', kiste: { relikt: null } })

    await an(page, 'stand', { knochen: 900 })
    const deck = (await lauf(page))!.deck.length
    await tippe(page.locator('[data-ware="0"] button'))
    await trommle(page, fenster(page).locator('.haupt'), n)
    let l = (await lauf(page))!
    expect(l.phase).toBe('stand')
    expect(l.stand!.waren.filter((w) => w.verkauft)).toHaveLength(1)
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await trommle(page, page.locator('[data-f=entfernen]'), n)
    expect((await lauf(page))!.wahl).toMatchObject({ tat: 'entfernen' })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await tippe(page.locator('main .raster .karte').first())
    await trommle(page, fenster(page).getByRole('button', { name: DECKWAHL.tat.entfernen }), n)
    l = (await lauf(page))!
    expect(l).toMatchObject({ phase: 'stand', wahl: null, stand: { entfernt: true } })
    expect(l.deck).toHaveLength(deck)

    await an(page, 'rast')
    await trommle(page, page.locator('[data-f=ueben]'), n)
    expect((await lauf(page))!.wahl).toMatchObject({ tat: 'ausbauen' })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await tippe(page.locator('main .raster .karte').first())
    await trommle(page, fenster(page).getByRole('button', { name: DECKWAHL.tat.ausbauen }), n)
    l = (await lauf(page))!
    expect(l).toMatchObject({ phase: 'rast', wahl: null, rast: { getan: true } })
    expect(l.deck.filter((k) => k.plus)).toHaveLength(1)
  })
}

test('«?test» lässt den echten Spielstand in Ruhe', async ({ page, konsole }) => {
  void konsole
  await page.goto('./')
  await losgehen(page)
  const echt = () =>
    page.evaluate(() =>
      Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => !k.includes(':test:'))),
    )
  const vorher = await echt()
  expect(Object.keys(vorher)).toEqual(
    expect.arrayContaining(['ronja-blechbeisser:lauf', 'ronja-blechbeisser:fortschritt']),
  )
  await page.goto('./?test')
  await expect(weiterspielen(page)).toHaveCount(0)
  await tippe(knopf(page, TITEL.einstellungen))
  await tippe(page.locator('[data-schalter=musik]'))
  await an(page, 'kampf')
  await verliere(page)
  await expect(titel(page)).toHaveText(ENDE.schlaf)
  expect(await echt()).toEqual(vorher)
  const test = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':test:')))
  for (const was of ['lauf', 'fortschritt', 'einstellungen', 'anzeige'])
    expect(test).toContain(`ronja-blechbeisser:test:${was}`)
  await page.goto('./')
  await expect(weiterspielen(page)).toHaveCount(1)
})

test('ein beendeter Lauf zeigt beim Start das Schlussbild, danach ist er weg', async ({
  page,
  context,
  konsole,
}) => {
  void konsole
  await an(page, 'kampf')
  const daneben = await context.newPage()
  await daneben.goto('./?test')
  await expect(weiterspielen(daneben)).toBeVisible()
  await verliere(page)
  await expect(titel(page)).toHaveText(ENDE.schlaf)
  // Ein Tab auf dem Titel bietet ihn nicht mehr an.
  await expect(weiterspielen(daneben)).toHaveCount(0)

  const neu = await context.newPage()
  await neu.goto('./?test')
  await expect(titel(neu)).toHaveText(ENDE.schlaf)
  await tippe(knopf(neu, ENDE.zumTitel))
  await expect(weiterspielen(neu)).toHaveCount(0)
  await neu.reload()
  await expect(titel(neu)).toContainText(TITEL.name)
  await tippe(knopf(neu, TITEL.letzte))
  await expect(neu.locator('[data-lauf]')).toHaveCount(1)
})

test('Heldenwahl: Ein Lauf aus einem anderen Tab endet nicht ungefragt', async ({
  page,
  context,
  konsole,
}) => {
  void konsole
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.neu))
  const anderer = await context.newPage()
  await oeffne(anderer)
  const vorher = await lauf(anderer)
  await page.bringToFront()
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.getByRole('dialog', { name: TITEL.frageNeu })).toBeVisible()
  await tippe(fenster(page).getByRole('button', { name: TITEL.frageNeuNein }))
  expect(await lauf(page)).toEqual(vorher)
  await tippe(page.locator('.fuss .haupt'))
  await tippe(fenster(page).getByRole('button', { name: TITEL.frageNeuJa }))
  await expect(page.locator('.aktbild')).toBeVisible()
  expect((await lauf(page))!.kennung).not.toBe(vorher!.kennung)
})

test('Schlafplatz: Nach dem Neuladen steht noch da, was geschah', async ({ page, konsole }) => {
  void konsole
  await an(page, 'rast', { kraft: 20 })
  await tippe(page.locator('[data-f=ueben]'))
  await tippe(page.locator('main .raster .karte').first())
  await tippe(fenster(page).getByRole('button', { name: DECKWAHL.tat.ausbauen }))
  await expect(page.getByText(RAST.geuebt)).toBeVisible()
  const zeilen = await page.locator('.ergebnis').textContent()
  await page.reload()
  await expect(page.getByText(RAST.geuebt)).toBeVisible()
  expect(await page.locator('.ergebnis').textContent()).toBe(zeilen)

  await an(page, 'rast', { kraft: 20 })
  await tippe(page.locator('[data-f=schlafen]'))
  await page.reload()
  await expect(page.getByText(RAST.geschlafen)).toBeVisible()
})

const EINTRAG = {
  ...{ kennung: 'x', zeit: 1, held: 'ronja', stufe: 1, punkte: 5, sieg: false, akt: 1, reihe: 2 },
  ...{ deck: [], relikte: [], ende: null, seed: 'A', eigenerSeed: false },
}
/** Legt einen Fortschritt für den Testspeicher bereit. */
const mitFortschritt = (page: Page, f: object) =>
  page.addInitScript(
    (x) => localStorage.setItem('ronja-blechbeisser:test:fortschritt', x),
    JSON.stringify({ v: 1, ...f }),
  )

test('Heldenwahl: zuletzt gespielte Stufe vorgewählt, sie steht auf dem Knopf', async ({ page, konsole }) => {
  void konsole
  const held = { laeufe: 4, siege: 3, beste: 500, gewonnen: 3 }
  await mitFortschritt(page, {
    helden: { ronja: held },
    letzte: [EINTRAG],
    gezaehlt: ['x'],
    hunde: ['gaius', 'hera', 'yuki'],
    bosse: ['bossSchnitter', 'bossKehrmaschine', 'bossWerk'],
  })
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.neu))
  const los = page.locator('.fuss .haupt')
  await expect(los).toContainText(WAHL.los)
  await expect(los).toContainText(WAHL.stufe(1))
  await tippe(knopf(page, WAHL.schwerer))
  await expect(los).toContainText(WAHL.stufe(2))
  // Das Schild mit der Anzahl verdeckt nichts auf der Karte.
  const ueberlappt = await page.locator('.mit-schild').evaluateAll(
    (alle) =>
      alle.filter((e) => {
        const s = e.querySelector('.schild')!.getBoundingClientRect()
        return [...e.querySelectorAll('.karte img, .karte-kosten, .karte-name')].some((x) => {
          const r = x.getBoundingClientRect()
          return r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top
        })
      }).length,
  )
  expect(ueberlappt).toBe(0)
})

test('ehrliche Texte: eigene Nummer, letzter Boss, Heilen bei voller Kraft', async ({ page, konsole }) => {
  void konsole
  await oeffne(page, { akt: 3, eigenerSeed: true })
  await tippe(page.locator('.ort-boss'))
  await expect(fenster(page)).toContainText(WEG.bossLetzter)
  await expect(fenster(page)).not.toContainText(WEG.erklaerung.boss)
  await page.keyboard.press('Escape')
  await tippe(page.locator('.legende'))
  await expect(fenster(page)).not.toContainText(WEG.erklaerung.boss)
  await page.keyboard.press('Escape')
  await tippe(knopf(page, KOPF.menue))
  await tippe(knopf(page, MENUE.aufgeben))
  await expect(fenster(page)).toContainText(MENUE.frageTextEigen)

  await an(page, 'rast')
  await expect(page.locator('[data-f=schlafen]')).toContainText(RAST.voll)
  const [id, d] = Object.entries(SPUREN).find(([, s]) =>
    s.wahl.some((m) => m.folgen[0]?.t === 'kraftAnteil' || (m.folgen[0]?.t === 'kraft' && m.folgen[0].n > 0)),
  )!
  const nr = d.wahl.findIndex(
    (m) => m.folgen[0]?.t === 'kraftAnteil' || (m.folgen[0]?.t === 'kraft' && m.folgen[0].n > 0),
  )
  await anSpur(page, id, { knochen: 500 })
  await expect(page.locator(`[data-option="${nr}"]`)).toContainText(SPUR.schonVoll)
  await anSpur(page, id, { knochen: 500, kraft: 30 })
  await expect(page.locator(`[data-option="${nr}"]`)).not.toContainText(SPUR.schonVoll)
})

test('Stand und Bosslohn zeigen, dass unten mehr kommt', async ({ page, konsole }) => {
  void konsole
  const mehr = page.locator('.mehr-unten')
  const zuUnterst = () =>
    page
      .locator('main .scroll')
      .last()
      .evaluate((e) => e.scrollTo(0, e.scrollHeight))
  await an(page, 'stand')
  await expect(mehr).toBeVisible()
  await zuUnterst()
  await expect(mehr).toBeHidden()
  await an(page, 'boss')
  await gewinne(page)
  await expect(mehr).toBeVisible()
  // Wo alles Platz hat, steht nichts.
  await an(page, 'kiste')
  await expect(mehr).toBeHidden()
})

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [430, 932],
] as const)
  test(`Namen in den Rastern sind lesbar und passen, ${width}`, async ({ page, konsole }) => {
    void konsole
    await page.setViewportSize({ width, height })
    const gesehen = { karten: Object.keys(KARTEN), relikte: Object.keys(RELIKTE), maschinen: [] }
    await mitFortschritt(page, { gesehen })
    /** Zu kleine Schrift oder Text, der aus seinem Schild ragt */
    const schlecht = (wahl: string) =>
      page.locator(wahl).evaluateAll((alle) =>
        alle.flatMap((e) => {
          const text = document.createRange()
          text.selectNodeContents(e)
          const [t, s] = [text.getBoundingClientRect(), e.getBoundingClientRect()]
          // Die Messung rechnet Ober- und Unterlängen über die Zeile hinaus mit.
          const px = parseFloat(getComputedStyle(e).fontSize)
          const passt = t.left >= s.left && t.right <= s.right && t.height <= s.height + px * 0.4
          return passt && px >= 11
            ? []
            : [`${e.textContent} ${px} ${Math.round(t.width)}/${Math.round(s.width)}`]
        }),
      )
    await page.goto('./?test')
    await tippe(knopf(page, TITEL.sammlung))
    await expect(page.locator('main .karte-name')).toHaveCount(Object.keys(KARTEN).length)
    expect(await schlecht('main .karte-name')).toEqual([])
    await tippe(page.locator('[data-reiter=relikte]'))
    await expect(page.locator('main .warending')).toHaveCount(Object.keys(RELIKTE).length)
    expect(await schlecht('main .warending span')).toEqual([])
    const deck = Object.values(KARTEN).map((d, i) => ({ nr: i + 1, id: d.id, plus: d.held === 'ronja' }))
    await oeffne(page, { deck })
    await tippe(page.locator('[data-f=deck]'))
    expect(await schlecht('.fenster .karte-name')).toEqual([])
  })

test('die leere Kiste steht offen', async ({ page, konsole }) => {
  void konsole
  await an(page, 'kiste')
  await expect(page.locator('img.ortsbild')).toHaveAttribute('src', /ort_kiste/)
  await tippe(knopf(page, ALLG.nehmen))
  await expect(page.locator('img.ortsbild')).toHaveAttribute('src', /kiste_offen/)
})

for (const [ms, fertig] of [
  [150, true],
  [4000, false],
] as const)
  test(`Bilder brauchen ${ms} ms: der Schirm wartet, aber nicht lange`, async ({ page, konsole }) => {
    void konsole
    await page.addInitScript(() => {
      const w = window as unknown as { __ankunft: { wann: number; ganz: boolean }[] }
      w.__ankunft = []
      new MutationObserver((l) => {
        for (const m of l)
          for (const e of m.addedNodes)
            if (e instanceof Element && e.matches('.rastschirm')) {
              const bilder = [...e.querySelectorAll('img')]
              const ganz = bilder.every((b) => b.complete && b.naturalWidth > 0)
              w.__ankunft.push({ wann: performance.now(), ganz })
            }
      }).observe(document, { subtree: true, childList: true })
    })
    // Ein Bild, das sonst nirgends vorkommt, also sicher nicht schon da ist
    await page.route(/ronja_schmusen/, async (r) => {
      await new Promise((ok) => setTimeout(ok, ms))
      await r.continue().catch(() => {})
    })
    await an(page, 'kiste')
    const start = await page.evaluate(() => {
      const b = window.__blech!
      const jetzt = performance.now()
      b.setze({ ...b.lauf()!, kiste: null, phase: 'rast', rast: { getan: true } })
      return jetzt
    })
    await expect(page.locator('.rastschirm')).toBeVisible()
    const [a] = await page.evaluate(
      () => (window as unknown as { __ankunft: { wann: number; ganz: boolean }[] }).__ankunft,
    )
    expect(a!.ganz).toBe(fertig)
    expect(a!.wann - start).toBeLessThan(700)
  })

test('Aufgeben vor dem ersten Ort hat einen eigenen Satz', async ({ page, konsole }) => {
  void konsole
  await oeffne(page)
  await tippe(knopf(page, KOPF.menue))
  await tippe(knopf(page, MENUE.aufgeben))
  await tippe(fenster(page).getByRole('button', { name: MENUE.frageJa, exact: true }))
  await expect(page.getByText(ENDE.aufgegebenVorher(1))).toBeVisible()
  await tippe(knopf(page, ENDE.zumTitel))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.locator('[data-lauf]')).toContainText(LETZTE.weit(1, 0))
  await expect(page.locator('[data-lauf]')).not.toContainText('Reihe 0')
})

test('mit offener Tastatur bittet niemand ums Drehen', async ({ page, konsole }) => {
  void konsole
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.neu))
  await tippe(knopf(page, WAHL.seed))
  await expect(page.getByLabel(WAHL.seedFeld)).toBeFocused()
  // Android verkleinert das Fenster um die Tastatur: breiter als hoch, obwohl das Gerät hochkant steht.
  await page.setViewportSize({ width: 390, height: 330 })
  await expect(page.getByText(ALLG.drehen)).toBeHidden()
  await page.getByLabel(WAHL.seedFeld).blur()
  const grob = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
  if (grob) await expect(page.getByText(ALLG.drehen)).toBeVisible()
})

test('nach dem Schlussbild läuft keine Schleife weiter', async ({ page, konsole }) => {
  void konsole
  await page.addInitScript(() => {
    const w = window as unknown as { __bilder: number }
    w.__bilder = 0
    const echt = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => {
      w.__bilder++
      return echt(f)
    }
  })
  /** Angeforderte Bilder in einer halben Sekunde, wenn sich nichts mehr bewegt */
  const unruhe = async () => {
    await page.waitForTimeout(1200)
    const zahl = () => page.evaluate(() => (window as unknown as { __bilder: number }).__bilder)
    const vorher = await zahl()
    await page.waitForTimeout(500)
    return (await zahl()) - vorher
  }
  for (const eigenerSeed of [true, false]) {
    await an(page, 'kampf', { eigenerSeed })
    await verliere(page)
    await expect(titel(page)).toHaveText(ENDE.schlaf)
    expect(await unruhe()).toBe(0)
    if (!eigenerSeed) {
      // Die Leiste hat sich gefüllt.
      const breite = await page.locator('.fuellung').evaluate((e) => e.getBoundingClientRect().width)
      expect(breite).toBeGreaterThan(0)
    }
    await tippe(knopf(page, ENDE.zumTitel))
    await expect(titel(page)).toContainText(TITEL.name)
    expect(await unruhe()).toBe(0)
  }
  // Ein Schlussbild, das verworfen wird, bevor es zu sehen war
  await an(page, 'kampf')
  await page.evaluate(() => {
    window.__blech!.verliere()
    window.__blech!.neu({ seed: 'ORTE1' })
  })
  await expect(page.locator('.aktbild')).toBeVisible()
  expect(await unruhe()).toBe(0)
})
