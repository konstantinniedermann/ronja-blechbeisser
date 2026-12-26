// Hundewahl, Tageslauf, Endlos, Eigene Regeln, Freischalten und das Auffangnetz im gebauten Spiel. Kämpfe entscheidet
// der Testzugang.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { GEBIETE, HELDEN } from '../../src/daten/index.ts'
import { neuerLauf, tu, weiterHinauf } from '../../src/sim/lauf.ts'
import { gebietVon } from '../../src/sim/orte.ts'
import { aktNummer } from '../../src/sim/punkte.ts'
import type { HeldId, Lauf } from '../../src/sim/typen.ts'
import { HUNDEFOLGE } from '../../src/ui/fortschritt.ts'
import {
  ABSTURZ,
  AKT,
  ENDE,
  ENDLOS,
  HUNDE,
  HUNDENAME,
  LETZTE,
  MENUE,
  MODUS,
  TAG,
  TITEL,
  WAHL,
} from '../../src/ui/texte.ts'
import { siege } from '../fixtures/orte.ts'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { fenster, gewinne, knopf, lauf, losgehen, tippe, titel } from './schirmhilfe.ts'

test.skip(...nurLokal)
test.use({ viewport: { width: 360, height: 640 } })

const FORTSCHRITT = 'ronja-blechbeisser:test:fortschritt'
const etappe1 = (name: string) =>
  JSON.parse(readFileSync(`tests/fixtures/etappe-1/${name}.json`, 'utf8')) as Record<string, unknown>
/** Legt Stände ins Testfach, einmal vor dem ersten Laden. */
const lege = (page: Page, daten: Record<string, unknown>) =>
  page.addInitScript((d) => {
    if (sessionStorage.gelegt) return
    sessionStorage.gelegt = 'ja'
    for (const [k, w] of Object.entries(d))
      localStorage.setItem(k.replace('ronja-blechbeisser:', 'ronja-blechbeisser:test:'), JSON.stringify(w))
  }, daten)
const fortschritt = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), FORTSCHRITT)
const waehlbar = (h: HeldId) => HELDEN[h] !== undefined

/** Beendet den offenen Lauf mit diesen Angaben. */
const beende = (page: Page, teil: Partial<Lauf>) =>
  page.evaluate((mehr) => {
    const b = window.__blech!
    const l = b.lauf()!
    b.setze({ ...l, reihe: 6, zaehler: { ...l.zaehler, reihen: 26 }, ende: 'toaster', ...mehr })
  }, teil)

/** Text und Knöpfe bleiben im Bild und lesbar. */
async function lesbar(page: Page): Promise<void> {
  const fehler = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        'main button, main h1, main h2, main p, main small, main span',
      ),
    ]
      .filter(
        (e) => !e.closest('svg, .nur-vorlesen, .karte, .kopf-relikte, .wegkarte') && e.checkVisibility(),
      )
      .flatMap((e) => {
        const r = e.getBoundingClientRect()
        if (r.width === 0 || !e.textContent?.trim()) return []
        const zuBreit = r.left < -1 || r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 2
        const zuKlein = parseFloat(getComputedStyle(e).fontSize) < 11
        const block = getComputedStyle(e).display !== 'inline'
        return (zuBreit && block) || zuKlein ? [`${e.className}: ${e.textContent}`] : []
      }),
  )
  expect(fehler).toEqual([])
}

test('frischer Stand: Ronja ist wählbar, die anderen zeigen, wie sie dazukommen', async ({
  page,
  konsole,
}) => {
  void konsole
  await page.goto('./?test')
  await lesbar(page)
  await tippe(knopf(page, TITEL.neu))
  const koepfe = page.locator('[data-hund]')
  await expect(koepfe).toHaveCount(7)
  await expect(page.locator('[data-hund=ronja]')).toHaveAttribute('aria-checked', 'true')
  await lesbar(page)
  await tippe(page.locator('[data-hund=gaius]'))
  await expect(page.locator('[data-held=gaius]')).toContainText(HUNDE.naechster)
  await expect(page.locator('main')).not.toContainText('Paket')
  await expect(page.locator('.fuss .haupt')).toBeDisabled()
  await tippe(page.locator('[data-hund=tschiggi]'))
  await expect(page.locator('[data-held=tschiggi]')).toContainText(HUNDE.nach(HUNDENAME.ava))
  await lesbar(page)
  await tippe(page.locator('[data-hund=ronja]'))
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  expect(await lauf(page)).toMatchObject({ held: 'ronja', eigenerSeed: false, gebiete: [] })
})

test('Stand aus Etappe 1: Alles bleibt, drei Hunde sind da und werden einmal vorgestellt', async ({
  page,
  konsole,
}) => {
  void konsole
  const alt = etappe1('fortschritt')
  const vorher = Object.values(alt)[0] as Record<string, unknown>
  await lege(page, alt)
  await page.goto('./?test')
  const neue = (['gaius', 'hera', 'yuki'] as const).filter(waehlbar)
  if (neue.length > 0) {
    await expect(fenster(page)).toContainText(HUNDENAME[neue[0]!])
    await tippe(fenster(page).getByRole('button', { name: HUNDE.ansehen }))
  } else await tippe(knopf(page, TITEL.neu))
  // Offen sind sie auch, wenn ihre Karten noch fehlen: Dann steht dort, dass sie unterwegs sind.
  for (const h of ['gaius', 'hera', 'yuki'] as const) {
    await tippe(page.locator(`[data-hund=${h}]`))
    await expect(page.locator(`[data-held=${h}]`)).not.toContainText(HUNDE.naechster)
    await expect(page.locator('.fuss .haupt')).toBeEnabled({ enabled: waehlbar(h) })
  }
  await tippe(page.locator('[data-hund=ivy]'))
  await expect(page.locator('[data-held=ivy]')).toContainText(HUNDE.naechster)
  // Ronjas Stufen gelten weiter.
  await tippe(page.locator('[data-hund=ronja]'))
  await tippe(knopf(page, WAHL.leichter))
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  await beende(page, { phase: 'niederlage' })
  await expect(titel(page)).toHaveText(ENDE.schlaf)
  const f = await fortschritt(page)
  expect(f).toMatchObject({ pakete: vorher.pakete, hunde: ['gaius', 'hera', 'yuki'], laeufeSeitHund: 1 })
  expect(f.punkte).toBeGreaterThan(vorher.punkte as number)
  expect(f.letzte.slice(1)).toEqual(vorher.letzte)
  expect(f.helden.ronja).toMatchObject({ laeufe: 7, siege: 5, beste: 618, gewonnen: 3 })
  await tippe(knopf(page, ENDE.zumTitel))
  await page.goto('./?test')
  await expect(titel(page)).toContainText(TITEL.name)
  await page.waitForTimeout(600)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('ein neuer Lauf über dem alten: Der Hund vom besiegten Boss geht nicht verloren', async ({
  page,
  konsole,
}) => {
  void konsole
  await page.goto('./?test')
  await losgehen(page)
  await page.evaluate(() => {
    const b = window.__blech!
    b.setze({ ...b.lauf()!, akt: 2, bosse: ['bossSchnitter'] })
    b.neu({ seed: 'DANACH' })
  })
  expect(await fortschritt(page)).toMatchObject({ hunde: ['gaius'], neueHunde: ['gaius'] })
  await page.goBack()
  await tippe(fenster(page).getByRole('button', { name: MENUE.zumTitel }))
  await expect(titel(page)).toContainText(TITEL.name)
  // Vorgestellt wird, wer schon wählbar ist.
  if (!waehlbar('gaius')) return
  await expect(fenster(page)).toContainText(HUNDE.neueText([HUNDENAME.gaius]))
  await expect.poll(async () => (await fortschritt(page)).neueHunde).toEqual([])
})

for (const [name, ansicht] of [
  [MODUS.tag, '[data-tag]'],
  [MODUS.eigen, '.zeile[data-regel]'],
] as const)
  test(`${name}: Wer sich doch fürs Weiterspielen entschied, wird vor dem Ende des Laufs wieder gefragt`, async ({
    page,
  }) => {
    await page.goto('./?test')
    await losgehen(page)
    const alt = (await lauf(page))!.kennung
    const zumTitel = async () => {
      await page.goBack()
      await tippe(fenster(page).getByRole('button', { name: MENUE.zumTitel }))
      await expect(titel(page)).toContainText(TITEL.name)
    }
    await zumTitel()
    await tippe(knopf(page, TITEL.neu))
    await tippe(fenster(page).getByRole('button', { name: TITEL.frageNeuJa }))
    await expect(page.locator('[data-hund]')).toHaveCount(7)
    await tippe(page.locator('.pfeil'))
    await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
    await expect(page.locator('.aktbild')).toBeVisible()
    await zumTitel()
    await tippe(page.getByRole('button', { name: new RegExp(`^${name}`) }))
    await expect(page.locator(ansicht).first()).toBeVisible()
    await tippe(page.locator('.fuss .haupt'))
    await expect(fenster(page)).toContainText(TITEL.frageNeu)
    expect((await lauf(page))!.kennung).toBe(alt)
    await tippe(fenster(page).getByRole('button', { name: TITEL.frageNeuJa }))
    await expect(page.locator('.aktbild')).toBeVisible()
    expect((await lauf(page))!.kennung).not.toBe(alt)
  })

test('Schlussbild: Neue Hunde stehen ohne Scrollen da, und wer sie sah, dem stellt sie der Titel nicht nochmals vor', async ({
  page,
}) => {
  for (const [bosse, hunde] of [
    [['bossSchnitter'], ['gaius']],
    [
      ['bossSchnitter', 'bossKehrmaschine', 'bossWerk'],
      ['gaius', 'hera', 'yuki'],
    ],
  ] as const) {
    await page.goto('./?test')
    await page.evaluate(() => localStorage.clear())
    await page.goto('./?test')
    await losgehen(page)
    await beende(page, { phase: 'sieg', akt: 3, reihe: 10, ende: null, bosse: [...bosse] })
    for (const h of hunde) {
      const tafel = page.locator(`[data-neuer-hund=${h}]`)
      await expect(tafel).toContainText(HUNDENAME[h])
      await expect(tafel).toBeInViewport({ ratio: 0.99 })
      await expect(tafel.locator('img')).toBeInViewport({ ratio: 0.99 })
    }
    await expect(titel(page)).toBeInViewport({ ratio: 0.99 })
    await lesbar(page)
    await expect.poll(async () => (await fortschritt(page)).neueHunde).toEqual([])
  }
  await tippe(knopf(page, ENDLOS.schluss))
  await expect(titel(page)).toContainText(TITEL.name)
  await page.waitForTimeout(600)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('ein Fehler mitten in der Vorführung des Kampfs führt ins Auffangnetz, der Zug bleibt gespeichert', async ({
  page,
}) => {
  await page.goto('./?test')
  await losgehen(page)
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
  await page.evaluate(() => {
    const alt = Element.prototype.animate
    Element.prototype.animate = () => {
      throw new Error('klemmt')
    }
    Object.assign(window, { heile: () => (Element.prototype.animate = alt) })
  })
  await page.waitForTimeout(500)
  await page.locator('.k-zugende').tap()
  await expect(titel(page)).toHaveText(ABSTURZ.titel)
  await page.evaluate(() => (window as unknown as { heile(): void }).heile())
  await tippe(knopf(page, ABSTURZ.zumTitel))
  await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await expect(page.locator('.kampf')).toBeVisible()
  expect((await lauf(page))!.kampf!.runde).toBe(2)
})

test('die Vorstellung hat auch für alle Hunde auf einmal Platz', async ({ page }) => {
  const alle = HUNDEFOLGE.filter(waehlbar)
  const stand = Object.values(etappe1('fortschritt'))[0] as object
  await lege(page, {
    'ronja-blechbeisser:fortschritt': { ...stand, hunde: HUNDEFOLGE, bosse: [], neueHunde: HUNDEFOLGE },
  })
  await page.goto('./?test')
  await expect(page.locator('.hundereihe img')).toHaveCount(alle.length)
  const draussen = await page.locator('.hundereihe img').evaluateAll(
    (bilder) =>
      bilder.filter((b) => {
        const k = b.getBoundingClientRect()
        const r = b.parentElement!.getBoundingClientRect()
        return k.left < r.left - 1 || k.right > r.right + 1
      }).length,
  )
  expect(draussen).toBe(0)
})

test('Tageslauf: Der erste Versuch zählt, der zweite am selben Tag ist Übung, morgen zählt wieder einer', async ({
  page,
  konsole,
}) => {
  void konsole
  await page.clock.setFixedTime(new Date(2027, 2, 4, 22, 0))
  await page.goto('./?test')
  await tippe(page.getByRole('button', { name: new RegExp(`^${MODUS.tag}`) }))
  await expect(page.locator('[data-tag="2027-03-04"]')).toHaveText(TAG.vom('4.3.2027'))
  await expect(page.locator('.zeile[data-regel]')).toHaveCount(1)
  await lesbar(page)
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  const erster = (await lauf(page))!
  expect(erster).toMatchObject({ seed: 'tag-2027-03-04', modus: 'tag', stufe: 1, eigenerSeed: false })
  await beende(page, { phase: 'niederlage' })
  await expect(page.getByText(TAG.gewertet)).toBeAttached()
  const nachher = await fortschritt(page)
  expect(nachher.punkte).toBeGreaterThan(0)
  expect(nachher.tage).toEqual({ '2027-03-04': nachher.punkte })

  await tippe(knopf(page, ENDE.nochmals))
  await expect(page.locator('[data-tag]')).toHaveText(TAG.gezaehlt(nachher.punkte))
  await expect(page.locator('.fuss .haupt')).toContainText(TAG.ueben)
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  const zweiter = (await lauf(page))!
  expect({ ...zweiter, kennung: '' }).toEqual({ ...erster, kennung: '', eigenerSeed: true })
  await beende(page, { phase: 'sieg', ende: null })
  await expect(page.getByText(TAG.uebungEnde)).toBeAttached()
  await expect(knopf(page, ENDLOS.weiter)).toHaveCount(0)
  expect(await fortschritt(page)).toMatchObject({ punkte: nachher.punkte, tage: nachher.tage })
  await tippe(knopf(page, ENDE.zumTitel))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.locator('[data-lauf]').first()).toContainText(MODUS.uebung)
  await expect(page.locator('[data-lauf]').last()).toContainText(MODUS.tag)

  // Mitternacht, während der Schirm offen steht: Zuerst zeigt sich der neue Tag.
  await page.goto('./?test')
  await tippe(page.getByRole('button', { name: new RegExp(`^${MODUS.tag}`) }).or(page.locator('.pfeil')))
  if ((await page.locator('[data-tag]').count()) === 0)
    await tippe(page.getByRole('button', { name: new RegExp(`^${MODUS.tag}`) }))
  await page.clock.setFixedTime(new Date(2027, 2, 5, 0, 1))
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('[data-tag="2027-03-05"]')).toHaveText(TAG.vom('5.3.2027'))
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  expect(await lauf(page)).toMatchObject({ seed: 'tag-2027-03-05', eigenerSeed: false })
})

test('Endlos: nach dem Sieg weiter hinauf, über einen Boss hinaus, am Ende ein Rekord', async ({
  page,
  konsole,
}) => {
  void konsole
  test.setTimeout(120_000)
  await page.goto('./?test')
  await losgehen(page)
  await beende(page, { phase: 'sieg', akt: 3, reihe: 10, ende: null, bosse: ['bossWerk'] })
  await expect(page.getByText(ENDLOS.frage)).toBeVisible()
  await expect(knopf(page, ENDLOS.schluss)).toBeVisible()
  await expect(page.locator('[data-neuer-hund=gaius]')).toBeAttached()
  await lesbar(page)
  const gebucht = await fortschritt(page)
  expect(gebucht.helden.ronja).toMatchObject({ siege: 1, endlos: 0 })
  await tippe(knopf(page, ENDLOS.weiter))
  await expect(page.locator('.lohn')).toBeVisible()

  /** Lohn liegen lassen und den nächsten Akt beginnen */
  const hinauf = async (akt: number) => {
    await tippe(page.locator('[data-weiter]'))
    await tippe(fenster(page).getByRole('button').last())
    await expect(page.locator('.aktbild')).toContainText(AKT.nummer(akt))
    await expect(page.locator('.aktbild')).toContainText(ENDLOS.akt[gebietVon((await lauf(page))!)]!)
    await tippe(knopf(page, AKT.los))
    await expect(page.locator('.wegschirm')).toBeVisible()
  }
  await hinauf(4)
  await lesbar(page)
  // Neuladen mitten im Endlos
  await page.reload()
  await expect(page.locator('.wegschirm')).toBeVisible()
  await expect(page.locator('.kopf-akt')).toHaveText('Akt IV')
  // Vor den Boss gestellt und besiegt
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    const vor = l.weg.knoten.find((k) => k.reihe === 9)!
    b.setze({ ...l, reihe: 9, spalte: vor.spalte })
  })
  await tippe(page.locator('.ort-boss'))
  await expect(page.locator('.kampf')).toBeVisible()
  const kampf = (await lauf(page))!
  expect(kampf.kampf!.art).toBe('boss')
  await gewinne(page)
  await expect(page.locator('.lohn')).toBeVisible()
  await hinauf(5)
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    b.setze({ ...l, reihe: 3, phase: 'niederlage', ende: 'toaster' })
  })
  await expect(page.locator('[data-endlos="13"]')).toContainText(ENDLOS.rekord('Ronja'))
  await lesbar(page)
  const danach = await fortschritt(page)
  expect(danach).toMatchObject({ punkte: gebucht.punkte, hunde: gebucht.hunde, letzte: gebucht.letzte })
  expect(danach.helden.ronja).toEqual({ ...gebucht.helden.ronja, endlos: 13 })
  await page.reload()
  await expect(page.locator('[data-endlos="13"]')).toContainText(ENDLOS.rekord('Ronja'))
  await tippe(knopf(page, ENDE.zumTitel))
  await tippe(knopf(page, TITEL.letzte))
  await expect(page.locator('[data-lauf]')).toHaveCount(1)
  await expect(page.locator('[data-lauf]')).toContainText(LETZTE.sieg)
  await expect(page.locator('[data-stand=ronja]')).toContainText('13')
})

test('Endlos in allen sechs Gebieten: Aktbild, Karte, Kampf und Boss zeigen das geloste', async ({
  page,
  konsole,
}) => {
  void konsole
  test.setTimeout(120_000)
  // Echte Läufe aus der Simulation, je Gebiet der erste Akt ab 5
  const staende = new Map<string, Lauf>()
  let l = neuerLauf({ seed: 'SECHS', held: 'ronja', stufe: 0, frei: [] })
  l.akt = 3
  siege(l, 'boss')
  l = weiterHinauf(l)
  while (staende.size < Object.keys(GEBIETE).length) {
    l = tu(l, { art: 'weiter' }).lauf
    if (aktNummer(l) > 4 && !staende.has(gebietVon(l))) staende.set(gebietVon(l), structuredClone(l))
    siege(l, 'boss')
  }
  await page.goto('./?test')
  for (const [id, stand] of staende) {
    const { bilder, name } = GEBIETE[id]!
    const hinten = (bild: string) =>
      expect(page.locator(`img[src$="/orte/${bild}.webp"]`).first(), id).toBeAttached()
    await page.evaluate((x) => window.__blech!.setze(x), stand)
    await expect(page.locator('.aktbild')).toContainText(ENDLOS.akt[id]!)
    await expect(titel(page)).toContainText(name)
    await lesbar(page)
    await tippe(knopf(page, AKT.los))
    await expect(titel(page)).toHaveText(new RegExp(`^Akt ${aktNummer(stand)}: .*${name}$`))
    await hinten(bilder.kampf)
    await expect(page.locator('.ortsschild')).toHaveCount(GEBIETE[id]!.haken ? 1 : 0)
    await page.evaluate(() => {
      const b = window.__blech!
      const x = b.lauf()!
      b.setze({ ...x, reihe: 9, spalte: x.weg.knoten.find((k) => k.reihe === 9)!.spalte })
    })
    await tippe(page.locator('.ort-boss'))
    await expect(page.locator('.kampf')).toBeVisible()
    await expect(page.locator('.k-ort')).toHaveAttribute('src', new RegExp(`/${bilder.boss}\\.webp$`))
  }
})

test('Eigene Regeln mit drei Schaltern: Sie wirken, und der Lauf bringt nichts', async ({
  page,
  konsole,
}) => {
  void konsole
  await page.goto('./?test')
  await tippe(knopf(page, MODUS.eigen))
  await lesbar(page)
  await expect(page.locator('[data-regel]')).toHaveCount(8)
  await expect(knopf(page, WAHL.schwerer)).toBeEnabled()
  await tippe(knopf(page, WAHL.schwerer))
  await tippe(knopf(page, WAHL.schwerer))
  for (const id of ['gespartes', 'dachbodenfund', 'schlaflos']) {
    await tippe(page.locator(`[data-regel=${id}]`))
    await expect(page.locator(`[data-regel=${id}]`)).toHaveAttribute('aria-checked', 'true')
  }
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
  const l = (await lauf(page))!
  expect(l).toMatchObject({ modus: 'eigen', eigenerSeed: true, stufe: 2, knochen: 300 })
  expect(l.schalter?.sort()).toEqual(['dachbodenfund', 'gespartes', 'schlaflos'])
  expect(l.relikte).toHaveLength(4)
  await tippe(knopf(page, AKT.los))
  await page.evaluate(() => {
    const b = window.__blech!
    const x = b.lauf()!
    b.setze({ ...x, kraft: 20, phase: 'rast', rast: { getan: false } })
  })
  await expect(page.locator('[data-f=schlafen]')).toBeDisabled()
  await expect(page.locator('[data-f=schlafen]')).toContainText('Schlaflos')
  await beende(page, { phase: 'sieg', ende: null, bosse: ['bossSchnitter'] })
  await expect(page.locator('.fortgang')).toContainText(MODUS.eigen)
  await expect(knopf(page, ENDLOS.weiter)).toHaveCount(0)
  expect(await fortschritt(page)).toMatchObject({ punkte: 0, hunde: [], bosse: [], helden: {} })
  // «Nochmals» führt zurück zu denselben Schaltern.
  await tippe(knopf(page, ENDE.nochmals))
  await expect(page.locator('[data-regel=gespartes]')).toHaveAttribute('aria-checked', 'true')
})

test('Auffangnetz: Ein Lauf, der sich nicht zeichnen lässt, sperrt niemanden aus', async ({ page }) => {
  // Die Hunde sind schon vorgestellt, sonst liegt ihr Fenster über dem Titel.
  const stand = Object.entries(etappe1('fortschritt')).map(([k, w]) => [
    k,
    k.endsWith(':fortschritt')
      ? { ...(w as object), letzte: [], hunde: ['gaius'], bosse: ['bossSchnitter'] }
      : w,
  ])
  await lege(page, Object.fromEntries(stand))
  await page.goto('./?test')
  await page.evaluate(() => {
    const b = window.__blech!
    b.neu({ seed: 'KLEMMT' })
    const l = b.lauf()!
    b.setze({
      ...l,
      akt: 3,
      zaehler: { ...l.zaehler, reihen: 20, bosse: 2 },
      bosse: ['bossSchnitter', 'bossKehrmaschine'],
    })
  })
  const vorher = await fortschritt(page)
  // Die Wegkarte wirft, solange der Schalter steht: So klemmt genau dieser Lauf, auch nach dem Neuladen.
  await page.addInitScript(() => {
    const alt = document.createElementNS.bind(document)
    document.createElementNS = ((ns: string, name: string) => {
      if (ns.includes('svg') && !sessionStorage.heil) throw new Error('klemmt')
      return alt(ns as never, name)
    }) as typeof document.createElementNS
  })
  await page.goto('./?test')
  await page.evaluate(() => window.__blech!.setze(window.__blech!.lauf()!))
  await tippe(knopf(page, AKT.los))
  await expect(titel(page)).toHaveText(ABSTURZ.titel)
  await lesbar(page)
  await tippe(knopf(page, ABSTURZ.zumTitel))
  await expect(titel(page)).toContainText(TITEL.name)
  await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await expect(titel(page)).toHaveText(ABSTURZ.titel)
  await page.reload()
  await expect(titel(page)).toHaveText(ABSTURZ.titel)
  await tippe(knopf(page, ABSTURZ.verwerfen))
  await expect(titel(page)).toContainText(TITEL.name)
  await expect(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) })).toHaveCount(0)
  // Was der Lauf bis dahin verdient hat, ist gebucht, genau einmal.
  const nachher = await fortschritt(page)
  expect(nachher.punkte).toBeGreaterThan(vorher.punkte)
  expect(nachher).toMatchObject({ hunde: ['gaius', 'hera'], bosse: ['bossSchnitter', 'bossKehrmaschine'] })
  expect(nachher.letzte).toHaveLength(vorher.letzte.length + 1)
  expect(nachher.letzte.slice(1)).toEqual(vorher.letzte)
  expect(nachher.helden.ronja.laeufe).toBe(vorher.helden.ronja.laeufe + 1)
  await expect(fenster(page)).toContainText(HUNDE.neueText([HUNDENAME.hera]))
  await page.keyboard.press('Escape')
  await page.evaluate(() => (sessionStorage.heil = 'ja'))
  await losgehen(page)
  await tippe(knopf(page, AKT.los))
  await expect(page.locator('.wegschirm')).toBeVisible()
})

for (const art of ['schon gebucht', 'im Endlos'] as const)
  test(`Auffangnetz, ${art}: Verwerfen bucht nichts doppelt`, async ({ page }) => {
    await page.goto('./?test')
    await losgehen(page)
    await beende(page, { phase: 'sieg', akt: 3, reihe: 10, ende: null, bosse: ['bossWerk'] })
    await expect(titel(page)).toHaveText(ENDE.sieg)
    const gebucht = await fortschritt(page)
    if (art === 'im Endlos') {
      await tippe(knopf(page, ENDLOS.weiter))
      await expect(page.locator('.lohn')).toBeVisible()
      await page.evaluate(() => {
        const b = window.__blech!
        b.setze({ ...b.lauf()!, endlos: 2, reihe: 4 })
      })
    }
    await page.addInitScript(() => {
      const alt = document.createElement.bind(document)
      document.createElement = ((name: string) => {
        if (name === 'section') throw new Error('klemmt')
        return alt(name)
      }) as typeof document.createElement
    })
    await page.reload()
    await expect(titel(page)).toHaveText(ABSTURZ.titel)
    await tippe(knopf(page, ABSTURZ.verwerfen))
    await expect(titel(page)).toContainText(TITEL.name)
    const nachher = await fortschritt(page)
    for (const k of ['punkte', 'pakete', 'hunde', 'bosse', 'letzte', 'laeufeSeitHund'])
      expect(nachher[k], k).toEqual(gebucht[k])
    const { endlos } = nachher.helden.ronja
    expect(nachher.helden.ronja).toEqual({ ...gebucht.helden.ronja, endlos })
    expect(endlos).toBe(art === 'im Endlos' ? 14 : 0)
  })
