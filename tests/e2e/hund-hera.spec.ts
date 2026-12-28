// Hera im echten Spiel: ein ganzer Kampf nur mit Tippen, dazu viele Bälle auf kleinem Schirm
import type { Page } from '@playwright/test'
import { MASCHINEN } from '../../src/daten/index.ts'
import type { Kampf } from '../../src/sim/typen.ts'
import { AKT, KAMPF } from '../../src/ui/texte.ts'
import { test as spiel } from './ablage.ts'
import { nurLokalAusser } from './fremd.ts'
import { kampfschritt } from './kampfhilfe.ts'
import { knopf, lauf, tippe } from './schirmhilfe.ts'
import { expect, test, type Kampfseite } from './muster.ts'

spiel.describe('Ganzer Kampf', () => {
  // eslint-disable-next-line no-empty-pattern
  spiel.beforeEach(({}, info) => spiel.skip(...nurLokalAusser(info)))
  spiel.use({ viewport: { width: 360, height: 640 } })

  const liegen = (k: Kampf | null | undefined) => k?.baelle ?? []
  /** Vor jeder Maschine liegen so viele Bälle wie im Zustand, im Korb steht die Summe. */
  async function zeigtBaelle(page: Page): Promise<void> {
    await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein')
    const k = (await lauf(page))!.kampf!
    for (const g of k.gegner)
      await expect(page.locator(`.gegner[data-nr="${g.nr}"] .g-baelle`)).toHaveAttribute(
        'data-n',
        String(liegen(k).filter((b) => b.ziel === g.nr).length),
      )
    await expect(page.locator('.k-zeichen .zahlschild b')).toHaveText(String(liegen(k).length))
  }

  spiel('werfen, neu laden, holen, gewinnen', async ({ page, konsole }) => {
    void konsole
    spiel.setTimeout(120_000)
    await page.goto('./?test')
    await page.evaluate(() => {
      const b = window.__blech!
      const l = b.neu({ seed: 'HERA1', held: 'hera' })
      for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
      b.setze(l)
    })
    await tippe(knopf(page, AKT.los))
    await tippe(page.locator('[data-lage=moeglich]').first())
    await expect(page.locator('.kampf')).toBeVisible()
    // Zähe Maschinen: So fliegen die Bälle oft genug, auch wenn sich die Zahlen der Karten ändern.
    await page.evaluate(() => {
      const b = window.__blech!
      const l = b.lauf()!
      for (const g of l.kampf!.gegner) g.kraft = g.maxKraft = 40
      l.kraft = l.maxKraft = 300
      b.setze(l)
    })
    await page.waitForTimeout(380)

    let geworfen = 0
    let geholt = 0
    let geladen = false
    for (let schritt = 0; schritt < 200; schritt++) {
      const vorher = (await lauf(page))!
      if (vorher.phase !== 'kampf') break
      const da = liegen(vorher.kampf)
      // Mitten im Kampf neu geladen, während Bälle liegen: Sie liegen danach am selben Ort.
      if (!geladen && da.length > 1) {
        geladen = true
        await page.reload()
        expect(await lauf(page)).toEqual(vorher)
        await zeigtBaelle(page)
      }
      await kampfschritt(page, da.length > 1 ? 'bring' : undefined)
      const nachher = (await lauf(page))!
      if (nachher.phase !== 'kampf') continue
      const nrn = new Set(da.map((b) => b.karte.nr))
      const jetzt = new Set(liegen(nachher.kampf).map((b) => b.karte.nr))
      geworfen += [...jetzt].filter((nr) => !nrn.has(nr)).length
      const zurueck = [...nrn].filter((nr) => !jetzt.has(nr))
      geholt += zurueck.length
      const hand = nachher.kampf!.hand.map((c) => c.nr)
      for (const nr of zurueck) expect(hand).toContain(nr)
      await zeigtBaelle(page)
    }
    expect((await lauf(page))!.phase).toBe('lohn')
    expect(geladen).toBe(true)
    expect(geworfen).toBeGreaterThan(2)
    expect(geholt).toBeGreaterThan(1)
  })
})

/** Vor jeder der ersten `n` Maschinen `je` Bälle */
const baelle = (n: number, je: number): [string, number][] =>
  Array.from({ length: n * je }, (_, i) => ['gelberBall', i % n])

const VIER = ['toaster', 'drohne', 'toaster', 'drohne']

/** Kein Ball liegt hinter dem Hund, einem anderen Knopf oder neben dem Schirm. Den Hund trifft kein Tipp, darum zählen
 * seine undurchsichtigen Bildpunkte. */
const verdeckte = ({ page }: Kampfseite): Promise<string[]> =>
  page.evaluate(() => {
    const hund = document.querySelector<HTMLImageElement>('.k-held img.an')!
    const r = hund.getBoundingClientRect()
    const flaeche = document.createElement('canvas')
    flaeche.width = Math.ceil(r.width)
    flaeche.height = Math.ceil(r.height)
    const stift = flaeche.getContext('2d')!
    stift.drawImage(hund, 0, 0, flaeche.width, flaeche.height)
    const vomHund = (x: number, y: number) => stift.getImageData(x - r.x, y - r.y, 1, 1).data[3]! > 40
    return [...document.querySelectorAll('.g-baelle > *')].flatMap((e) => {
      const b = e.getBoundingClientRect()
      const maschine = e.closest('.gegner')!
      const schlecht = [0.2, 0.5, 0.8].flatMap((u) =>
        [0.2, 0.5, 0.8].filter((v) => {
          const [x, y] = [b.x + b.width * u, b.y + b.height * v]
          const oben = document.elementFromPoint(x, y)
          return vomHund(x, y) || (oben?.closest('.gegner') ?? null) !== maschine
        }),
      )
      return schlecht.length
        ? [`${maschine.getAttribute('aria-label')}: ${schlecht.length} von 9 Punkten`]
        : []
    })
  })

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })
    test('ein bis vier Maschinen und ein Boss, je 1, 3 und 5 Bälle: alle zu sehen', async ({ kampf }) => {
      await kampf.oeffne()
      for (const gegner of [...[1, 2, 3, 4].map((n) => VIER.slice(0, n)), ['schnitter']])
        for (const je of [1, 3, 5]) {
          await kampf.wechsle({
            held: 'hera',
            gegner,
            hand: ['gelberBall', 'bring', 'wegducken'],
            baelle: baelle(gegner.length, je),
          })
          await kampf.stimmt()
          await expect(kampf.page.locator('.g-baelle:not(:empty)')).toHaveCount(gegner.length)
          expect(await verdeckte(kampf), `${gegner.join(', ')}, je ${je}`).toEqual([])
        }
    })
  })

/** Misst in der Seite, wie lange die Vorführung nach `los` dauert. */
async function vorfuehrung({ page }: Kampfseite, los: () => Promise<void>): Promise<number> {
  await page.evaluate(() => {
    const schirm = document.querySelector<HTMLElement>('.kampf')!
    const seit = (was: string) =>
      new Promise<number>((ok) => {
        const schau = () =>
          schirm.dataset.spielt === was ? ok(performance.now()) : requestAnimationFrame(schau)
        schau()
      })
    const w = window as unknown as { dauer: Promise<number> }
    w.dauer = seit('karte').then(async (von) => (await seit('nein')) - von)
  })
  await los()
  return page.evaluate(() => (window as unknown as { dauer: Promise<number> }).dauer)
}

for (const was of ['Bring!', 'Apportierholz'])
  test(`${was} mit zehn Bällen läuft flott, danach stimmt alles`, async ({ kampf }) => {
    const { page } = kampf
    await kampf.oeffne({
      held: 'hera',
      gegner: ['waschmaschine', 'waschmaschine', 'waschmaschine'],
      hand: was === 'Bring!' ? ['bring'] : [],
      zug: [],
      ablage: [],
      leckerli: ['apportierholz'],
      relikte: ['ballnetz', 'wurfarm'],
      baelle: baelle(3, 3).concat([['gelberBall', 0]]),
      maschinen: [0, 1, 2].map(() => ({ kraft: 60 })),
    })
    const los = page.getByRole('button', { name: 'Essen', exact: true })
    if (was === 'Bring!') await kampf.tippe(0)
    else await page.getByRole('button', { name: was }).tap()
    await page.waitForTimeout(400)
    const dauer = await vorfuehrung(kampf, () => (was === 'Bring!' ? kampf.tippe(0) : los.tap()))
    expect(dauer).toBeLessThan(1200)
    await kampf.stimmt()
    expect((await kampf.kampf()).hand).toHaveLength(10)
  })

test('Frechdachs: Auch nach dem Abwerfen laufen die Rückwege flott', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({
    held: 'hera',
    gegner: ['waschmaschine', 'waschmaschine', 'waschmaschine', 'waschmaschine'],
    hand: ['frechdachs+', 'wegducken', 'bring'],
    relikte: ['ballnetz', 'wurfarm', 'flutlicht'],
    baelle: [
      ['strandball', 0],
      ['goldenerBall', 1],
    ],
    maschinen: [0, 1, 2, 3].map(() => ({ kraft: 60 })),
  })
  await kampf.tippe(0)
  await page.waitForTimeout(400)
  await kampf.tippe(0)
  const dialog = page.getByRole('dialog', { name: KAMPF.wahl.abwerfen(1) })
  await dialog.locator('[data-nr]').first().tap()
  const dauer = await vorfuehrung(kampf, () =>
    dialog.getByRole('button', { name: KAMPF.wahlKnopf.abwerfen }).tap(),
  )
  expect(dauer).toBeLessThan(900)
  await kampf.stimmt()
  expect((await kampf.kampf()).baelle).toEqual([])
})

test('Der Ballkorb unterscheidet gleichnamige Maschinen nach ihrem Platz', async ({ kampf }) => {
  const { page } = kampf
  const orte = async (gegner: string[]) => {
    await kampf.oeffne({ held: 'hera', gegner, hand: ['bring'], baelle: baelle(gegner.length, 1) })
    await page.locator('.k-zeichen').tap()
    const titel = page.getByRole('dialog').locator('.eintrag strong')
    await expect(titel.first()).toBeVisible()
    return (await titel.allTextContents()).slice(0, gegner.length)
  }
  const ball = (...wo: string[]) => wo.map((w) => `Alter Ball (${w})`)
  expect(await orte(['toaster', 'drohne', 'toaster'])).toEqual(
    ball('Toaster links', MASCHINEN.drohne!.name, 'Toaster rechts'),
  )
  expect(await orte(['toaster', 'toaster', 'toaster'])).toEqual(
    ball('Toaster links', 'Toaster Mitte', 'Toaster rechts'),
  )
  expect(await orte(['toaster', 'toaster', 'toaster', 'toaster'])).toEqual(
    ball('Toaster ganz links', 'Toaster halb links', 'Toaster halb rechts', 'Toaster ganz rechts'),
  )
})

test('Ivys Fenster unterscheidet gleichnamige Maschinen ebenso', async ({ kampf }) => {
  await kampf.oeffne({ held: 'ivy', gegner: ['toaster', 'drohne', 'toaster'], hand: [] })
  await kampf.page.locator('.k-tafel').tap()
  const eintrag = kampf.page.getByRole('dialog').locator('.eintrag').first()
  for (const name of ['Toaster links: 0', 'Drohne: 0', 'Toaster rechts: 0'])
    await expect(eintrag).toContainText(name)
})

test('Der Ballkorb zeigt jeden Ball mit seiner Maschine und seinem Rückweg', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({
    held: 'hera',
    gegner: ['toaster', 'waschmaschine'],
    hand: ['bring'],
    relikte: ['wurfarm'],
    baelle: [
      ['gelberBall', 0],
      ['igelball', 1],
      ['strandball', 1],
    ],
  })
  const korb = page.locator('.k-zeichen')
  await expect(korb).toHaveAttribute('aria-label', '3 Bälle liegen')
  await korb.tap()
  const eintraege = page.getByRole('dialog').locator('.eintrag')
  await expect(eintraege.nth(0)).toContainText('Alter Ball')
  await expect(eintraege.nth(0)).toContainText('Rückweg: 6 Schaden.')
  await expect(eintraege.nth(1)).toContainText('Rückweg: 4 Schutz.')
  await expect(eintraege.nth(2)).toContainText('Rückweg: 8 Schaden an alle.')
})
