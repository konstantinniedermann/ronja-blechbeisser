// Tschiggi: ein ganzer Kampf mit seinen echten Karten, nur mit Tippen gespielt, samt Neuladen mittendrin
import type { Page } from '@playwright/test'
import { karte } from '../../src/daten/index.ts'
import { brauchtZiel, erlaubtKampf, kostenVon } from '../../src/sim/kampf.ts'
import type { Karte, Lauf } from '../../src/sim/typen.ts'
import { AKT, ZEICHEN } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { gespeichert, kampfseite } from './kampfhilfe.ts'
import { test as mustertest } from './muster.ts'
import { knopf, lauf, tippe } from './schirmhilfe.ts'

test.skip(...nurLokal)

/** Beginnt einen Lauf mit Tschiggi und geht in den ersten Kampf. */
async function inDenKampf(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (location.protocol === 'about:') return
    const k = 'ronja-blechbeisser:test:fortschritt'
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"v":1,"einfuehrung":true}')
  })
  await page.goto('./?test')
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.neu({ seed: 'TSCHIGGI', held: 'tschiggi' })
    for (const id of ['einbuddeln', 'umgraben', 'blechnapf', 'familienerbstueck'])
      l.deck.push({ nr: l.naechsteNr++, id, plus: false })
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
    // Zäh auf beiden Seiten: Vergrabenes braucht zwei Züge.
    b.setze({ ...l, kraft: 400, maxKraft: 400 })
  })
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.kampf')).toBeVisible()
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    for (const g of l.kampf!.gegner) g.kraft = g.maxKraft = 70
    b.setze(l)
  })
  await page.waitForTimeout(380)
}

/** Vergraben vor Fundstücken vor Ausbuddeln vor allem anderen */
function naechste(l: Lauf): Karte | undefined {
  const k = l.kampf!
  const spielbar = new Set(erlaubtKampf(l).flatMap((b) => (b.art === 'spiele' ? [b.nr] : [])))
  const rang = (c: Karte) => {
    const graebt = ['ausbuddeln', 'umgraben'].includes(c.id)
    if (graebt && !k.gruben?.length) return 9
    if (c.id === 'einbuddeln') return 0
    return c.fund ? 1 : graebt ? 2 : karte(c.id, c.plus).art === 'angriff' ? 3 : 4
  }
  return k.hand.filter((c) => spielbar.has(c.nr) && rang(c) < 9).sort((a, b) => rang(a) - rang(b))[0]
}

async function schritt(page: Page): Promise<void> {
  const s = kampfseite(page)
  await s.ruhe()
  const l = (await lauf(page))!
  const k = l.kampf!
  if (k.wahl) {
    const f = page.getByRole('dialog').last()
    for (const nr of k.wahl.nrn.slice(0, k.wahl.anzahl)) await f.locator(`.karte[data-nr="${nr}"]`).tap()
    await f.locator('.haupt').tap()
  } else {
    const c = naechste(l)
    const da = k.gegner.filter((g) => g.kraft > 0)
    if (c) {
      const { x, y } = await s.punkt(k.hand.indexOf(c))
      await page.touchscreen.tap(x, y)
      if (brauchtZiel(c) && da.length > 1) await page.locator(`.gegner[data-nr="${da[0]!.nr}"] .balken`).tap()
      else await page.touchscreen.tap(x, y)
    } else {
      await page.waitForTimeout(460)
      await s.zugEnde.tap()
    }
  }
  const vorher = JSON.stringify(l)
  await expect
    .poll(async () => JSON.stringify(await lauf(page)), { intervals: [20, 50, 100] })
    .not.toBe(vorher)
  expect(await gespeichert(page)).toEqual(await lauf(page))
}

/** Hügel, Fundstücke und Vorlesetext passen zum Lauf. */
async function zeigtBoden(page: Page): Promise<void> {
  await kampfseite(page).ruhe()
  const k = (await lauf(page))!.kampf!
  const gruben = k.gruben ?? []
  await expect(page.locator('.k-zeichen .huegel')).toHaveCount(Math.min(6, gruben.length))
  await expect(page.locator('.k-hand .karte.fund')).toHaveCount(k.hand.filter((c) => c.fund).length)
  if (!gruben.length) return
  await expect(page.locator('.k-zeichen')).toHaveAttribute(
    'aria-label',
    new RegExp(ZEICHEN.tschiggi.sagt(gruben.length)),
  )
}

test.describe('360x640', () => {
  test.use({ viewport: { width: 360, height: 640 } })
  test('ein ganzer Kampf: vergraben, ausbuddeln, auftauchen, neu laden', async ({ page, konsole }) => {
    void konsole
    test.setTimeout(180_000)
    await inDenKampf(page)
    const gesehen = new Set<string>()
    let geladen = 0
    for (let n = 0; (await lauf(page))!.phase === 'kampf'; n++) {
      expect(n, 'Der Kampf nimmt kein Ende').toBeLessThan(250)
      const l = (await lauf(page))!
      const k = l.kampf!
      if (k.gruben?.length) gesehen.add('vergraben')
      for (const c of k.hand.filter((h) => h.fund))
        gesehen.add(kostenVon(l, c) === 0 ? 'aufgetaucht' : 'ausgebuddelt')
      // Einmal mitten in der Wahl, einmal mit Karten im Boden
      if (geladen === 0 ? k.wahl : geladen === 1 && !k.wahl && k.gruben?.length) {
        geladen++
        await page.reload()
        expect(await lauf(page)).toEqual(l)
      }
      if (!k.wahl) await zeigtBoden(page)
      await schritt(page)
    }
    expect([...gesehen].sort()).toEqual(['aufgetaucht', 'ausgebuddelt', 'vergraben'])
    expect(geladen).toBe(2)
    expect((await lauf(page))!.phase).toBe('lohn')
  })
})

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  mustertest.describe(`Hügel ${breite}x${hoehe}`, () => {
    mustertest.use({ viewport: { width: breite, height: hoehe } })
    mustertest(
      'liegen in einer Reihe, zeigen die Restzüge und öffnen die Karten darunter',
      async ({ kampf }) => {
        const { page } = kampf
        await kampf.oeffne({
          held: 'tschiggi',
          gegner: ['toaster', 'waschmaschine', 'toaster'],
          hand: ['schaufelhieb', 'ausbuddeln'],
          gruben: [1, 1, 2, 2, 2, 2, 2].map((n) => ['dinoknochen', n]),
        })
        const huegel = page.locator('.k-zeichen .huegel')
        await expect(huegel.locator('b')).toHaveText(['1', '1', '2', '2', '2', '2'])
        await expect(page.locator('.dingreihe-mehr')).toHaveText('+1')
        const orte = await huegel.evaluateAll((e) => e.map((x) => x.getBoundingClientRect().toJSON()))
        expect(new Set(orte.map((r) => Math.round(r.y))).size).toBe(1)
        for (const [i, r] of orte.entries()) if (i) expect(r.x).toBeGreaterThanOrEqual(orte[i - 1].right)
        const knopfOrt = (await page.locator('.k-zeichen').boundingBox())!
        expect(knopfOrt.height).toBeGreaterThanOrEqual(44)
        expect(knopfOrt.x + knopfOrt.width).toBeLessThanOrEqual(breite)
        await page.locator('.k-zeichen').tap()
        const eintraege = page.getByRole('dialog').locator('.eintrag')
        await expect(eintraege.first()).toContainText('Dinoknochen, im nächsten Zug')
        // 30 × 1.5: Dort steht schon, was das Fundstück kann.
        await expect(eintraege.first()).toContainText('45')
        await expect(eintraege.filter({ hasText: 'Dinoknochen' })).toHaveCount(7)
      },
    )
  })
