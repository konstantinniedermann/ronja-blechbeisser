// Alle Schirme ausser dem Kampf im gebauten Spiel, bedient über Tippen. Kämpfe entscheidet hier der Testzugang; wirklich
// gekämpft wird in zusammenspiel.spec.ts.
import { karte, KARTEN, MASCHINEN, relikt, RELIKTE, SPUREN } from '../../src/daten/index.ts'
import {
  AKT,
  AKTE,
  ALLG,
  DECK,
  DECKWAHL,
  EINSTELLUNGEN,
  ENDE,
  ENDLOS,
  KISTE,
  KOPF,
  LETZTE,
  LOHN,
  MENUE,
  RAST,
  SAMMLUNG,
  TITEL,
  UEBERHOLT,
  VERWORFEN,
  WAHL,
  WEG,
} from '../../src/ui/texte.ts'
import type { Locator, Page } from '@playwright/test'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import {
  an,
  anSpur,
  fenster,
  gewinne,
  knopf,
  lauf,
  oeffne,
  spieleLauf,
  tippe,
  titel,
  verliere,
} from './schirmhilfe.ts'

test.skip(...nurLokal)
test.use({ viewport: { width: 360, height: 640 } })

/** Nichts ragt seitlich hinaus, und jeder sichtbare Knopf lässt sich treffen. */
async function passt(page: Page): Promise<void> {
  const zuBreit = await page.evaluate(() =>
    [...document.querySelectorAll('main, main *')]
      .filter((e) => !e.closest('.kopf-relikte, svg, .nur-vorlesen') && e.checkVisibility())
      .filter((e) => {
        const r = e.getBoundingClientRect()
        return e.matches('button, h1, h2, p') && r.width > 0 && (r.left < -1 || r.right > innerWidth + 1)
      })
      .map((e) => `${e.className} ${e.textContent}`),
  )
  expect(zuBreit).toEqual([])
  // Über den Knöpfen unten liegt nichts.
  const verdeckt = await page.locator('main .fuss button').evaluateAll((alle) =>
    alle.flatMap((e) => {
      const r = e.getBoundingClientRect()
      const oben = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return e.contains(oben) ? [] : [`${e.textContent} unter ${oben?.className}`]
    }),
  )
  expect(verdeckt).toEqual([])
}

test('ein ganzer Lauf vom Titel bis zum Sieg an allen Ortsarten vorbei', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(300_000)
  // Immer derselbe Lauf, und zwar einer, der an allen Ortsarten vorbeikommt.
  await page.addInitScript(() => (Math.random = () => 0.4))
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.neu))
  await tippe(page.locator('.fuss .haupt'))
  const besucht = await spieleLauf(page, () => gewinne(page))
  for (const was of [
    'akt1',
    'akt2',
    'akt3',
    'kampf',
    'hart',
    'rast',
    'stand',
    'kiste',
    'spur',
    'boss',
    'wahl',
  ])
    expect([...besucht]).toContain(was)
  await expect(page.getByText(ENDE.stufeOffen(1))).toBeVisible()
  await tippe(knopf(page, ENDLOS.schluss))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.locator('[data-lauf]')).toContainText(LETZTE.sieg)
})

test('Neuladen führt an jedem Ort an dieselbe Stelle, und alles passt auf 360 × 640', async ({
  page,
  konsole,
}) => {
  void konsole
  test.setTimeout(150_000)
  const deck = Object.values(KARTEN)
    .filter((d) => d.held === 'ronja')
    .slice(0, 20)
    .map((d, i) => ({ nr: i + 1, id: d.id, plus: false }))
  const ORTE: Record<string, () => Promise<void>> = {
    aktbild: async () => {
      await page.goto('./?test')
      await page.evaluate(() => void window.__blech!.neu({ seed: 'ORTE1' }))
    },
    weg: () => oeffne(page),
    kampf: () => an(page, 'kampf'),
    lohn: async () => {
      await an(page, 'hart')
      await gewinne(page)
      await expect(titel(page)).toHaveText(LOHN.titel)
    },
    stand: () => an(page, 'stand'),
    rast: () => an(page, 'rast', { kraft: 20 }),
    geschlafen: async () => {
      await an(page, 'rast', { kraft: 20 })
      await tippe(page.locator('[data-f=schlafen]'))
      await expect(page.getByText(RAST.geschlafen)).toBeVisible()
    },
    deckwahl: async () => {
      await an(page, 'rast', { deck })
      await tippe(page.locator('[data-f=ueben]'))
      await expect(titel(page)).toHaveText(DECKWAHL.titel.ausbauen(1))
    },
    kiste: () => an(page, 'kiste'),
    niederlage: async () => {
      await an(page, 'kampf')
      await verliere(page)
      await expect(titel(page)).toHaveText(ENDE.schlaf)
    },
  }
  // Der Kampf hat keine Überschrift, sondern einen Namen.
  const wo = () => page.locator('main h1, .kampf')
  for (const [name, geh] of Object.entries(ORTE))
    await test.step(name, async () => {
      await geh()
      await passt(page)
      const vorher = await lauf(page)
      const da = await wo().evaluate((e) => (e.matches('h1') ? e.textContent : 'Kampf'))
      await page.reload()
      if (da === 'Kampf') await expect(page.locator('.kampf')).toBeVisible()
      else await expect(titel(page)).toHaveText(da)
      expect(await lauf(page)).toEqual(vorher)
    })
})

test('jede Spur zeigt alle Möglichkeiten und bleibt beim Neuladen stehen', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(150_000)
  await an(page, 'kiste')
  for (const [id, d] of Object.entries(SPUREN))
    await test.step(id, async () => {
      await page.evaluate((was) => {
        const b = window.__blech!
        b.setze({ ...b.lauf()!, kiste: null, wahl: null, phase: 'spur', spur: { id: was, ergebnis: null } })
      }, id)
      await expect(titel(page)).toHaveText(d.name)
      await expect(page.locator('[data-option]')).toHaveCount(d.wahl.length)
      await passt(page)
      await page.reload()
      await expect(titel(page)).toHaveText(d.name)
    })
})

test('Unbezahlbares ist gesperrt und sagt, warum', async ({ page, konsole }) => {
  void konsole
  const teuer = Object.entries(SPUREN).find(([, d]) =>
    d.wahl.some((m) => m.folgen.some((f) => f.t === 'knochen' && f.n < 0)),
  )!
  await anSpur(page, teuer[0], { knochen: 0 })
  const zu = page.locator('[data-option]:disabled')
  await expect(zu.first()).toBeVisible()
  await expect(zu.first().locator('.grund')).not.toBeEmpty()

  await an(page, 'stand', { knochen: 0 })
  await tippe(page.locator('[data-ware="0"] button'))
  await expect(fenster(page).locator('.grund')).not.toBeEmpty()
  await expect(fenster(page).locator('.haupt')).toBeDisabled()
})

test('doppeltes Tippen kauft, nimmt und geht nur einmal', async ({ page, konsole }) => {
  void konsole
  const doppelt = async (ziel: Locator) => {
    await page.waitForTimeout(380)
    const r = (await ziel.boundingBox())!
    const [x, y] = [r.x + r.width / 2, r.y + r.height / 2]
    await page.touchscreen.tap(x, y)
    await page.touchscreen.tap(x, y)
    await page.waitForTimeout(380)
  }
  await an(page, 'stand', { knochen: 900 })
  const vorher = (await lauf(page))!
  await tippe(page.locator('[data-ware="0"] button'))
  await doppelt(fenster(page).locator('.haupt'))
  const nachher = (await lauf(page))!
  expect(nachher.phase).toBe('stand')
  expect(nachher.stand!.waren.filter((w) => w.verkauft)).toHaveLength(1)
  expect(nachher.knochen).toBe(vorher.knochen - vorher.stand!.waren[0]!.preis)
  expect(nachher.deck).toHaveLength(vorher.deck.length + 1)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await an(page, 'rast', { kraft: 20 })
  await doppelt(page.locator('[data-f=schlafen]'))
  expect(await lauf(page)).toMatchObject({ phase: 'rast', rast: { getan: true } })
  await doppelt(page.locator('[data-weiter]'))
  expect(await lauf(page)).toMatchObject({ phase: 'weg', reihe: 1 })
})

test('Lohn liegen lassen: Rückfrage nur, solange noch gar nichts genommen ist', async ({ page, konsole }) => {
  void konsole
  const haupt = page.locator('.fuss [data-weiter]')
  for (const art of ['kampf', 'boss'] as const) {
    await an(page, art)
    await gewinne(page)
    const vorher = (await lauf(page))!
    expect(vorher.phase).toBe('lohn')
    await expect(haupt).toHaveText(LOHN.allesLiegen)
    await tippe(haupt)
    await expect(page.getByRole('dialog', { name: LOHN.frage })).toBeVisible()
    await tippe(fenster(page).getByRole('button', { name: LOHN.frageNein }))
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await lauf(page)).toEqual(vorher)
    await tippe(haupt)
    await tippe(fenster(page).getByRole('button', { name: LOHN.frageJa }))
    await expect.poll(async () => (await lauf(page))!.lohn).toBeNull()
  }
  // Einmal zugegriffen: Der Rest bleibt ohne Rückfrage liegen.
  await an(page, 'kampf')
  await gewinne(page)
  await tippe(page.locator('[data-f=posten-0]'))
  await expect(haupt).toHaveText(LOHN.liegen)
  await tippe(haupt)
  await expect(page.locator('.wegschirm')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('ist der ganze Lohn eingesteckt, geht es von selbst weiter', async ({ page, konsole }) => {
  void konsole
  for (const art of ['kampf', 'boss'] as const) {
    await an(page, art)
    await gewinne(page)
    const { deck, relikte } = (await lauf(page))!
    const posten = (await lauf(page))!.lohn!.posten
    for (const [i, p] of posten.entries()) {
      await expect(page.locator('.lohn')).toBeVisible()
      await tippe(page.locator(`[data-f=posten-${i}], [data-f=posten-${i}-0]`))
      if (p!.art === 'karte' || p!.art === 'reliktWahl')
        await tippe(fenster(page).getByRole('button', { name: ALLG.nehmen }))
    }
    await expect(page.locator(art === 'boss' ? '.aktbild' : '.wegschirm')).toBeVisible()
    const nachher = (await lauf(page))!
    expect(nachher).toMatchObject({ phase: 'weg', lohn: null, akt: art === 'boss' ? 2 : 1 })
    expect(nachher.deck).toHaveLength(deck.length + 1)
    expect(nachher.relikte).toHaveLength(relikte.length + (art === 'boss' ? 1 : 0))
  }
})

test('Weg: alle Orte gross genug, ferne erklären sich, Legende, Deck und Relikt lassen sich lesen', async ({
  page,
  konsole,
}) => {
  void konsole
  await oeffne(page, { leckerli: ['wurstzipfel', null, null], kraft: 30 })
  const klein = await page.locator('.ort').evaluateAll((e) =>
    e
      .filter((x) => {
        const r = x.getBoundingClientRect()
        // Während des Einfliegens rechnet der Browser mit 43.99997.
        return Math.round(Math.min(r.width, r.height) * 100) < 4400
      })
      .map((x) => JSON.stringify([x.className, x.getBoundingClientRect()])),
  )
  expect(klein).toEqual([])
  const vorher = await lauf(page)
  await tippe(page.locator('.ort-boss'))
  await expect(fenster(page)).toContainText(WEG.fern)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Safari gibt angetippten Knöpfen keinen Fokus, darum hier mit der Tastatur.
  await page.locator('.ort-boss').press('Enter')
  await expect(fenster(page)).toContainText(WEG.fern)
  // Escape schliesst, der Fokus kehrt zurück.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.ort-boss')).toBeFocused()
  await tippe(page.locator('.legende'))
  await expect(fenster(page)).toContainText(WEG.erklaerung.kiste)
  await tippe(fenster(page).getByRole('button', { name: ALLG.schliessen }))
  expect(await lauf(page)).toEqual(vorher)

  await tippe(page.locator(`[data-relikt]`).first())
  await expect(fenster(page)).toContainText(relikt(vorher!.relikte[0]!.id).name)
  await page.keyboard.press('Escape')

  await tippe(page.locator('[data-f=deck]'))
  const namen = () =>
    fenster(page)
      .locator('.karte')
      .evaluateAll((e) => e.map((x) => x.textContent))
  await expect(fenster(page).locator('.karte')).toHaveCount(vorher!.deck.length)
  const fund = await namen()
  await tippe(fenster(page).getByRole('radio', { name: DECK.ordnung.kosten }))
  expect((await namen()).sort()).toEqual([...fund].sort())
  await tippe(fenster(page).getByRole('button', { name: DECK.ausgebaut }))
  expect(await namen()).not.toEqual(fund)
  await tippe(fenster(page).locator('.karte').first())
  await expect(page.getByRole('dialog')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.keyboard.press('Escape')

  await tippe(page.locator('[data-leckerli="0"]'))
  await tippe(fenster(page).locator('.fuss button, footer button').last())
  await expect.poll(async () => (await lauf(page))!.kraft).toBeGreaterThan(30)
  expect((await lauf(page))!.leckerli[0]).toBeNull()
})

test('nach dem letzten Stück Bosslohn trifft ein Tipp auf die alte Knopfstelle nichts', async ({
  page,
  konsole,
}) => {
  void konsole
  for (const pause of [120, 250, 400, 500]) {
    await an(page, 'boss')
    await gewinne(page)
    await tippe(page.locator('[data-f=posten-0]'))
    await tippe(page.locator('[data-f=posten-1-0]'))
    await tippe(fenster(page).getByRole('button', { name: ALLG.nehmen }))
    const r = (await page.locator('.fuss [data-weiter]').boundingBox())!
    await tippe(page.locator('[data-f=posten-2-0]'))
    await tippe(fenster(page).getByRole('button', { name: ALLG.nehmen }))
    await expect(page.locator('.aktbild')).toBeVisible()
    await page.waitForTimeout(pause)
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
    await page.waitForTimeout(300)
    await expect(page.locator('.aktbild'), `Pause ${pause}`).toBeVisible()
    // Nach einer Pause gilt der Tipp.
    await page.waitForTimeout(800)
    await tippe(knopf(page, AKT.los))
    await expect(page.locator('.wegschirm')).toBeVisible()
  }
})

test('viele Relikte: Die Reihe sagt, wie viele rechts noch kommen', async ({ page, konsole }) => {
  void konsole
  const relikte = Object.keys(RELIKTE)
    .slice(0, 9)
    .map((id) => ({ id, stand: 0 }))
  await an(page, 'stand', { relikte })
  const pruefe = async (reihe: string) => {
    const mehr = page.locator('.verborgene')
    await expect(mehr).toHaveText('+4')
    await page.locator(reihe).evaluate((e) => e.scrollTo(88, 0))
    await expect(mehr).toHaveText('+2')
    await page.locator(reihe).evaluate((e) => e.scrollTo(999, 0))
    await expect(mehr).toBeHidden()
  }
  await pruefe('.kopf-relikte')
  await an(page, 'kampf', { relikte })
  await pruefe('.k-relikte')
  await an(page, 'kampf', { relikte: relikte.slice(0, 5) })
  await expect(page.locator('.k-relikte')).toBeVisible()
  await expect(page.locator('.verborgene')).toBeHidden()
})

test('Kiste, Ausbau mit Vergleich, Abbrechen', async ({ page, konsole }) => {
  void konsole
  await an(page, 'kiste')
  const id = (await lauf(page))!.kiste!.relikt!
  await tippe(knopf(page, ALLG.nehmen))
  await expect(page.getByText(KISTE.leer)).toBeVisible()
  await tippe(page.locator('.ergebnis button'))
  await expect(page.getByRole('dialog', { name: relikt(id).name })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await lauf(page))!.relikte.map((r) => r.id)).toContain(id)

  await an(page, 'rast')
  await tippe(page.locator('[data-f=ueben]'))
  await tippe(knopf(page, ALLG.abbrechen))
  await expect(titel(page)).toHaveText(RAST.titel)
  await tippe(page.locator('[data-f=ueben]'))
  await tippe(page.locator('main .karte').first())
  await expect(fenster(page)).toContainText(DECK.vorher)
  await expect(fenster(page)).toContainText(DECK.nachher)
  await tippe(fenster(page).getByRole('button', { name: DECKWAHL.tat.ausbauen }))
  await expect(page.getByText(RAST.geuebt)).toBeVisible()
  const geuebt = (await lauf(page))!.deck.find((k) => k.plus)!
  await tippe(page.locator('.ergebnis button'))
  await expect(page.getByRole('dialog', { name: `${karte(geuebt.id).name}+` })).toBeVisible()
  await page.keyboard.press('Escape')
  expect((await lauf(page))!.deck.filter((k) => k.plus)).toHaveLength(1)
})

test('Lauf aufgeben, auch aus dem Kampf: Rückfrage, Schlussbild, Vermerk', async ({ page, konsole }) => {
  void konsole
  const gibAuf = async () => {
    await tippe(knopf(page, KOPF.menue))
    await tippe(knopf(page, MENUE.aufgeben))
    await tippe(fenster(page).getByRole('button', { name: MENUE.frageNein }))
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await tippe(knopf(page, MENUE.aufgeben))
    await tippe(fenster(page).getByRole('button', { name: MENUE.frageJa, exact: true }))
    await expect(titel(page)).toHaveText(ENDE.aufgegeben)
    await expect(page.locator('[data-summe]')).toBeAttached()
  }
  await oeffne(page)
  await gibAuf()
  await tippe(knopf(page, ENDE.zumTitel))
  await expect(knopf(page, new RegExp(TITEL.weiter))).toHaveCount(0)
  await an(page, 'kampf')
  await gibAuf()
  await page.reload()
  await expect(titel(page)).toHaveText(ENDE.aufgegeben)
  await tippe(knopf(page, ENDE.zumTitel))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.locator('[data-lauf]')).toHaveCount(2)
  for (const e of await page.locator('[data-lauf]').all()) await expect(e).toContainText(LETZTE.aufgegeben)
  await tippe(page.locator('[data-lauf]').first())
  await expect(fenster(page).locator('.reliktreihe button')).not.toHaveCount(0)
  await tippe(fenster(page).getByRole('button', { name: new RegExp(ENDE.deck) }))
  await expect(fenster(page).locator('.karte')).not.toHaveCount(0)
})

test('Zurück verlässt nie versehentlich den Lauf', async ({ page, konsole }) => {
  void konsole
  await oeffne(page)
  const vorher = await lauf(page)
  for (let i = 0; i < 3; i++) {
    await page.goBack()
    await expect(page.getByRole('dialog', { name: MENUE.titel })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.wegschirm')).toBeVisible()
  }
  expect(await lauf(page)).toEqual(vorher)
  await tippe(knopf(page, KOPF.menue))
  await tippe(knopf(page, MENUE.zumTitel))
  await tippe(knopf(page, TITEL.sammlung))
  await page.goBack()
  await expect(titel(page)).toContainText(TITEL.name)
  // Neuer Lauf fragt einmal nach.
  await tippe(knopf(page, TITEL.neu))
  await tippe(fenster(page).getByRole('button', { name: TITEL.frageNeuNein }))
  await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await expect(page.locator('.wegschirm')).toBeVisible()
  expect(await lauf(page)).toEqual(vorher)
})

test('kalter Start zeigt den Titel mit «Weiterspielen»', async ({ page, context, konsole }) => {
  void konsole
  await oeffne(page)
  const vorher = await lauf(page)
  const neu = await context.newPage()
  await neu.goto('./?test')
  await expect(titel(neu)).toContainText(TITEL.name)
  await tippe(neu.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await expect(neu.locator('.wegschirm')).toBeVisible()
  expect(await lauf(neu)).toEqual(vorher)
})

test('anderswo weitergespielt: kein Überschreiben, neuer Stand auf Knopfdruck', async ({
  page,
  context,
  konsole,
}) => {
  void konsole
  await an(page, 'stand', { knochen: 900 })
  const zweite = await context.newPage()
  await zweite.goto('./?test')
  await tippe(zweite.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await tippe(zweite.locator('[data-weiter]'))
  await expect(zweite.locator('.wegschirm')).toBeVisible()
  await page.bringToFront()
  await expect(page.getByRole('dialog', { name: UEBERHOLT.titel })).toBeVisible()
  await tippe(knopf(page, UEBERHOLT.laden))
  await expect(page.locator('.wegschirm')).toBeVisible()
  expect(await lauf(page)).toEqual(await lauf(zweite))
})

test('im selben Kampf in zwei Tabs: Der ältere Stand überschreibt nichts', async ({
  page,
  context,
  konsole,
}) => {
  void konsole
  await an(page, 'kampf')
  await expect(page.locator('.kampf')).toBeVisible()
  const zweite = await context.newPage()
  await zweite.goto('./?test')
  await tippe(zweite.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await tippe(zweite.locator('.k-zugende'))
  await expect.poll(async () => (await lauf(zweite))!.kampf!.runde).toBe(2)
  const stand = await lauf(zweite)
  await page.bringToFront()
  await expect(page.getByRole('dialog', { name: UEBERHOLT.titel })).toBeVisible()
  await tippe(knopf(page, UEBERHOLT.laden))
  await expect.poll(async () => (await lauf(page))?.kampf?.runde).toBe(2)
  expect(await lauf(page)).toEqual(stand)
  // Von hier geht es weiter, und jetzt ist der andere Tab der ältere.
  await tippe(page.locator('.k-zugende'))
  await expect.poll(async () => (await lauf(page))!.kampf!.runde).toBe(3)
  await zweite.bringToFront()
  await expect(zweite.getByRole('dialog', { name: UEBERHOLT.titel })).toBeVisible()
})

test('ein unlesbarer Lauf wird mit einem Satz verworfen', async ({ page, konsole }) => {
  void konsole
  await page.addInitScript(() =>
    localStorage.setItem('ronja-blechbeisser:lauf', '{"zaehler":1,"lauf":{"v":0}}'),
  )
  await page.goto('./')
  await expect(page.getByRole('status')).toHaveText(VERWORFEN.aelter)
  await expect(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) })).toHaveCount(0)
})

test('voller Speicher: ein Hinweis, dann Ruhe, und es geht weiter', async ({ page, konsole }) => {
  void konsole
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('voll', 'QuotaExceededError')
    }
  })
  await page.goto('./?test')
  await page.evaluate(() => void window.__blech!.neu({ seed: 'VOLL1' }))
  // Auch die Einführung im Kampf hat die Rolle «status»; gemeint ist die Meldung der App.
  const status = page.locator('.meldung')
  await expect(status).toBeVisible()
  await status.tap()
  await expect(status).toBeHidden()
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.wegschirm')).toHaveCount(0)
  await expect(status).toBeHidden()
})

test('Neuer Lauf: nur offene Stufen, eigene Seriennummer schaltet nichts frei', async ({ page, konsole }) => {
  void konsole
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.neu))
  await expect(knopf(page, WAHL.schwerer)).toBeDisabled()
  await expect(page.getByText(WAHL.stufen[0]!)).toBeVisible()
  await tippe(knopf(page, WAHL.seed))
  await page.getByLabel(WAHL.seedFeld).fill('hallo welt 7')
  await expect(page.getByLabel(WAHL.seedFeld)).toHaveValue('HALLOWELT7')
  await tippe(page.locator('.fuss .haupt'))
  await expect(titel(page)).toHaveText(AKTE[0]!.name)
  expect(await lauf(page)).toMatchObject({ seed: 'HALLOWELT7', eigenerSeed: true })
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    b.setze({ ...l, phase: 'sieg', zaehler: { ...l.zaehler, reihen: 30, bosse: 3 } })
  })
  await expect(page.getByText(ENDE.eigenerSeed)).toBeAttached()
  await expect(page.getByText(ENDE.stufeOffen(1))).toHaveCount(0)
})

test('Sammlung, Einstellungen und Fortschritt löschen', async ({ page, konsole }) => {
  void konsole
  await an(page, 'kampf')
  await verliere(page)
  await tippe(knopf(page, ENDE.zumTitel))
  await tippe(knopf(page, TITEL.sammlung))
  for (const [art, alle] of [
    ['karten', KARTEN],
    ['maschinen', MASCHINEN],
  ] as const) {
    await tippe(page.locator(`[data-reiter=${art}]`))
    await expect(page.locator('.raster > *')).toHaveCount(Object.keys(alle).length)
    await expect(page.locator('.umriss').first()).toBeVisible()
    await passt(page)
  }
  await tippe(page.locator('.umriss').first())
  await expect(fenster(page)).toContainText(SAMMLUNG.unbekannt)
  await page.keyboard.press('Escape')
  await tippe(page.locator('.warending').first())
  await expect(fenster(page)).toContainText(SAMMLUNG.kann)
  await page.keyboard.press('Escape')
  await tippe(knopf(page, ALLG.zurueck))

  await tippe(knopf(page, TITEL.einstellungen))
  await tippe(page.locator('[data-schalter=musik]'))
  await tippe(page.locator('[data-bewegung=an]'))
  await expect(page.locator('html')).toHaveClass(/ruhig/)
  await page.reload()
  await expect(titel(page)).toHaveText(EINSTELLUNGEN.titel)
  await expect(page.locator('[data-schalter=musik]')).toHaveAttribute('aria-checked', 'false')
  await expect(page.locator('html')).toHaveClass(/ruhig/)
  await tippe(knopf(page, EINSTELLUNGEN.loeschen))
  await tippe(fenster(page).getByRole('button', { name: EINSTELLUNGEN.frageJa }))
  await tippe(knopf(page, ALLG.zurueck))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.getByText(LETZTE.leer)).toBeVisible()
})

test('quer gehalten bittet das Spiel ums Drehen', async ({ browser, baseURL }) => {
  const kontext = await browser.newContext({
    viewport: { width: 740, height: 360 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await kontext.newPage()
  await page.goto(baseURL!)
  await expect(page.getByText(ALLG.drehen)).toBeVisible()
  await kontext.close()
})

test('ohne «?test» gibt es keinen Testzugang', async ({ page, konsole }) => {
  void konsole
  await page.goto('./')
  await expect(titel(page)).toBeVisible()
  expect(await page.evaluate(() => '__blech' in window)).toBe(false)
  await tippe(knopf(page, TITEL.neu))
  await tippe(page.locator('.fuss .haupt'))
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.kampf')).toBeVisible()
})
