// Yuki mit ihren echten Karten: ein ganzer Kampf nur mit Tippen samt Neuladen, und was man vor einem Kurzschluss sieht.
import { karte } from '../../src/daten/index.ts'
import { erlaubtKampf, vorschau } from '../../src/sim/kampf.ts'
import type { Kampf, Lauf } from '../../src/sim/typen.ts'
import { ZEICHEN } from '../../src/ui/texte.ts'
import type { Muster } from '../muster/lauf.ts'
import { expect, test, type Kampfseite } from './muster.ts'

const nass = (...stapel: number[]): NonNullable<Muster['maschinen']> =>
  stapel.map((n) => (n ? { zustaende: { nass: n } } : {}))
const DREI = ['toaster', 'waschmaschine', 'toaster']

/** Marke und Nass dieser Maschine stehen ganz in der sichtbaren Zeile. */
async function ganzDa(kampf: Kampfseite, i: number): Promise<void> {
  const zeile = (await kampf.gegner(i).locator('.zustaende').boundingBox())!
  for (const was of ['.schlag', '.zustand[data-z=nass]']) {
    const m = (await kampf.gegner(i).locator(was).boundingBox())!
    expect(m.y + m.height, was).toBeLessThanOrEqual(zeile.y + zeile.height + 0.5)
    expect(m.x, was).toBeGreaterThanOrEqual(zeile.x - 0.5)
    expect(m.x + m.width, was).toBeLessThanOrEqual(zeile.x + zeile.width + 0.5)
  }
}

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })

    test('vor dem Tipp aufs Ziel: Funken, Verlust je Maschine und Schaden im Ganzen', async ({ kampf }) => {
      const { page } = kampf
      await kampf.oeffne({
        held: 'yuki',
        hand: ['funkenschlag', 'spritzer'],
        gegner: DREI,
        maschinen: nass(3, 5, 0),
      })
      const marken = page.locator('.schlag b')
      await expect(marken).toHaveCount(0)
      await kampf.tippe(0)
      await expect(page.locator('.k-funken.an')).toHaveCount(1)
      const vor = await kampf.maschinen()
      const l = await page.evaluate(() => window.muster.lauf)
      const v = vor.map((g) => vorschau(l, l.kampf!.hand[0]!.nr, g.nr).gegner)
      const summen = v.map((alle) => alle.reduce((s, g) => s + g.kraft + g.schutz, 0))
      expect(summen[2]).toBe(0)
      await expect(marken).toHaveText(summen.map(String))
      await expect(kampf.gegner(1)).toHaveAttribute('aria-description', ZEICHEN.yuki.schlag(summen[1]!))
      for (const i of [0, 1])
        await expect(kampf.gegner(i).locator('.balken-text')).toHaveText(
          `${vor[i]!.kraft} → ${vor[i]!.kraft - v[i]![i]!.kraft}`,
        )
      // Eine andere Karte räumt alles weg.
      await kampf.tippe(1)
      await expect(marken).toHaveCount(0)
      await expect(page.locator('.k-funken.an')).toHaveCount(0)
      // Und so kommt es dann auch.
      await kampf.tippe(0)
      await kampf.gegner(1).locator('.balken').tap()
      await kampf.stimmt()
      const nach = await kampf.maschinen()
      expect(vor.map((g, i) => g.kraft - nach[i]!.kraft)).toEqual(v[1]!.map((g) => g.kraft))
      await expect(marken).toHaveCount(0)
      expect(nach.map((g) => g.zustaende.nass ?? 0)).toEqual([3, 0, 0])
    })

    test('vier Maschinen mit vielen Zuständen: Die Marke ist immer ganz zu sehen', async ({ kampf }) => {
      const viele = { nass: 12, markiert: 2, matt: 1, biss: 3 }
      await kampf.oeffne({
        held: 'yuki',
        hand: ['volleLadung', 'pfuetze'],
        gegner: ['toaster', 'drohne', 'toaster', 'drohne'],
        maschinen: Array.from({ length: 4 }, () => ({ kraft: 90, zustaende: viele })),
      })
      await kampf.tippe(0)
      const marken = kampf.page.locator('.schlag')
      await expect(marken).toHaveCount(4)
      for (let i = 0; i < 4; i++) await ganzDa(kampf, i)
    })

    test('dreistelliger Schaden neben zweistelligem Nass: beides ganz zu sehen, keine Wolke', async ({
      kampf,
    }) => {
      await kampf.oeffne({
        held: 'yuki',
        hand: ['volleLadung', 'pfuetze'],
        gegner: ['toaster', 'drohne', 'toaster', 'drohne'],
        maschinen: [12, 11, 10, 12].map((n) => ({ kraft: 90, zustaende: { nass: n, matt: 1, biss: 3 } })),
      })
      await kampf.tippe(0)
      await expect(kampf.page.locator('.schlag')).toHaveText(Array(4).fill(/^alle\s*\d{3}$/))
      await expect(kampf.page.locator('.schlag img')).toHaveCount(0)
      for (let i = 0; i < 4; i++) await ganzDa(kampf, i)
    })

    test('Aufwischen: Der Schutz hängt am Ziel und steht als Spanne da', async ({ kampf }) => {
      await kampf.oeffne({
        held: 'yuki',
        hand: ['aufwischen', 'abschuetteln'],
        gegner: DREI,
        maschinen: nass(3, 5, 0),
      })
      const plus = kampf.page.locator('.schutz-plus')
      await kampf.tippe(1)
      await expect(plus).toHaveText(/^\+\d+$/)
      await kampf.tippe(0)
      await expect(plus).toHaveText('+3 bis 8')
      const [a, b] = [(await plus.boundingBox())!, (await kampf.lesekarte.boundingBox())!]
      expect(a.x + a.width).toBeLessThanOrEqual(b.x)
      const puste = (await kampf.page.locator('.k-puste').boundingBox())!
      expect(a.y + a.height).toBeLessThanOrEqual(puste.y + 1)
      const vorher = (await kampf.kampf()).schutz
      await kampf.gegner(1).locator('.balken').tap()
      await kampf.stimmt()
      expect((await kampf.kampf()).schutz).toBe(vorher + 8)
    })

    test('Gewitterfront braucht kein Ziel: Jede Maschine zeigt ihren Verlust, keine Marke', async ({
      kampf,
    }) => {
      await kampf.oeffne({ held: 'yuki', hand: ['gewitterfront'], gegner: DREI, maschinen: nass(1, 2, 0) })
      await kampf.tippe(0)
      await expect(kampf.page.locator('.schlag')).toHaveCount(0)
      await expect(kampf.page.locator('.k-funken.an')).toHaveCount(1)
      const g = await kampf.maschinen()
      await expect(kampf.gegner(0).locator('.balken-text')).toHaveText(`${g[0]!.kraft} → ${g[0]!.kraft - 6}`)
      await expect(kampf.gegner(1).locator('.balken-text')).toHaveText(`${g[1]!.kraft} → ${g[1]!.kraft - 6}`)
      await expect(kampf.gegner(2).locator('.balken-text')).toHaveText(`${g[2]!.kraft}/${g[2]!.maxKraft}`)
    })
  })

test('Das Fenster der Wolke unterscheidet zwei nasse Toaster', async ({ kampf }) => {
  await kampf.oeffne({ held: 'yuki', hand: ['funkenschlag'], gegner: DREI, maschinen: nass(3, 0, 2) })
  await kampf.page.locator('.k-zeichen').tap()
  const fenster = kampf.page.getByRole('dialog')
  await expect(fenster).toContainText('Toaster links: 3 Nass')
  await expect(fenster).toContainText('Toaster rechts: 2 Nass')
  await expect(fenster).toContainText(ZEICHEN.yuki.marke)
})

/** Erst nass machen, dann Kurzschluss auf die nasseste, dann alles Übrige */
function naechste(l: Lauf): { stelle: number; ziel: number | undefined } | null {
  const k = l.kampf!
  const befehle = erlaubtKampf(l).flatMap((b) => (b.art === 'spiele' ? [b] : []))
  const wert = (nr: number) => {
    const { id } = k.hand.find((c) => c.nr === nr)!
    return id === 'funkenschlag' ? 1 : karte(id).tu.some((b) => b.t === 'zustand' && b.z === 'nass') ? 2 : 0
  }
  const [b] = befehle.sort((a, z) => wert(z.nr) - wert(a.nr) || nassVon(k, z.ziel) - nassVon(k, a.ziel))
  return b ? { stelle: k.hand.findIndex((c) => c.nr === b.nr), ziel: b.ziel } : null
}
const nassVon = (k: Kampf, nr: number | undefined) => k.gegner.find((g) => g.nr === nr)?.zustaende.nass ?? 0

async function schritt(kampf: Kampfseite): Promise<void> {
  const { page } = kampf
  await kampf.ruhe()
  const l = await page.evaluate(() => window.muster.lauf)
  const vorher = (await kampf.befehle()).length
  const zug = naechste(l)
  if (!zug) {
    await page.waitForTimeout(460)
    await kampf.zugEnde.tap()
  } else {
    await kampf.tippe(zug.stelle)
    const stehen = l.kampf!.gegner.filter((g) => g.kraft > 0)
    if (zug.ziel !== undefined && stehen.length > 1)
      await page.locator(`.gegner[data-nr="${zug.ziel}"] .balken`).tap()
    else {
      await page.waitForTimeout(60)
      await kampf.tippe(zug.stelle)
    }
  }
  await expect.poll(async () => (await kampf.befehle()).length).toBe(vorher + 1)
}

test('ein ganzer Kampf nur mit Tippen, mittendrin neu geladen', async ({ kampf }) => {
  test.setTimeout(150_000)
  const { page } = kampf
  const deck = [
    'nassePfote',
    'nassePfote',
    'abschuetteln',
    'abschuetteln',
    'funkenschlag',
    'funkenschlag',
    'pfuetze',
  ]
  await kampf.oeffne({
    held: 'yuki',
    kraft: 70,
    relikte: ['giesskanne'],
    gegner: DREI,
    hand: deck.slice(2, 7),
    zug: deck,
    ablage: [],
    schnell: true,
  })
  // Kampfbeginn: Die Giesskanne macht alle nass, die Wolke zählt sie.
  expect((await kampf.maschinen()).map((g) => g.zustaende.nass)).toEqual([2, 2, 2])
  await expect(page.locator('.k-zeichen .zahlschild b')).toHaveText('3')
  // Nach dem Neuladen beginnt die Liste der Ereignisse von vorn.
  const kurzschluesse = async () => (await kampf.ereignisse()).filter((e) => e.art === 'kurzschluss').length
  let vorDemLaden = 0
  let geladen = false
  const laeuft = () => page.evaluate(() => window.muster.lauf.phase === 'kampf')
  for (let i = 0; await laeuft(); i++) {
    expect(i, 'Der Kampf nimmt kein Ende').toBeLessThan(80)
    await schritt(kampf)
    if (i === 3) {
      const vorher = await kampf.kampf()
      vorDemLaden = await kurzschluesse()
      await page.reload()
      await kampf.ruhe()
      expect(await kampf.kampf()).toEqual(vorher)
      await kampf.stimmt()
      const n = vorher.gegner.filter((g) => g.kraft > 0 && g.zustaende.nass).length
      await expect(page.locator('.k-zeichen .zahlschild b')).toHaveText(String(n))
      geladen = true
    }
  }
  expect(geladen).toBe(true)
  expect(vorDemLaden + (await kurzschluesse())).toBeGreaterThan(1)
  expect(await page.evaluate(() => window.muster.lauf.phase)).toBe('lohn')
  await expect.poll(kampf.beendet).toBe(1)
})
