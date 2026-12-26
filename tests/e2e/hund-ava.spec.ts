// Ava im gebauten Spiel: ein ganzer Kampf nur mit Tippen, Echos warten, überstehen das Neuladen und hallen.
import type { Page } from '@playwright/test'
import { tu } from '../../src/sim/lauf.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { AKT, ZEICHEN } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { nurLokalAusser } from './fremd.ts'
import { gespeichert, kampfschritt, kampfseite, spieleKampf } from './kampfhilfe.ts'
import { test as muster } from './muster.ts'
import { fenster, knopf, lauf, tippe } from './schirmhilfe.ts'

// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, info) => test.skip(...nurLokalAusser(info)))

/** Neuer Lauf mit Ava, der gleich in den ersten Kampf geht; die Einführung ist schon gesehen. */
async function inDenKampf(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // Eine leere Seite hat keinen Speicher.
    if (location.protocol === 'about:') return
    const k = 'ronja-blechbeisser:test:fortschritt'
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"v":1,"einfuehrung":true}')
  })
  await page.goto('./?test')
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.neu({ seed: 'AVA1', held: 'ava' })
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
    b.setze(l)
  })
  await tippe(knopf(page, AKT.los))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 15_000 })
}
const echos = (l: Lauf | null) => l!.kampf!.echos ?? []

for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${breite}x${hoehe}`, () => {
    test.use({ viewport: { width: breite, height: hoehe } })

    test('ein ganzer Kampf: Echos warten, bleiben beim Neuladen und hallen im nächsten Zug', async ({
      page,
      konsole,
    }) => {
      void konsole
      test.setTimeout(150_000)
      await inDenKampf(page)
      expect((await lauf(page))!.held).toBe('ava')
      const zeichen = page.locator('.k-zeichen')
      await expect(zeichen).toBeHidden()

      while (echos(await lauf(page)).length < 2) await kampfschritt(page)
      await kampfseite(page).ruhe()
      await expect(zeichen).toBeVisible()
      const warten = echos(await lauf(page)).length
      await expect(zeichen).toHaveAttribute('aria-label', ZEICHEN.ava.sagt(warten))

      // Antippen sagt, was hallt: von 4 Schaden oder Schutz die Hälfte.
      await zeichen.tap()
      const eintraege = fenster(page).locator('.eintrag:has(.bildchen)')
      await expect(eintraege).toHaveCount(warten)
      await expect(eintraege.first().locator('p')).toHaveText(/^2 (Schaden|Schutz)\.$/)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)

      const vorher = (await lauf(page))!
      await page.reload()
      expect(await lauf(page)).toEqual(vorher)
      await kampfseite(page).ruhe()
      await expect(zeichen).toHaveAttribute('aria-label', ZEICHEN.ava.sagt(warten))

      const soll = tu(vorher, { art: 'zugEnde' })
      expect(soll.ereignisse.filter((e) => e.art === 'echoHallt')).toHaveLength(warten)
      await page.waitForTimeout(460)
      await kampfseite(page).zugEnde.tap()
      await expect.poll(() => lauf(page)).toEqual(soll.lauf)
      expect(await gespeichert(page)).toEqual(soll.lauf)
      await kampfseite(page).ruhe()
      await expect(zeichen).toBeHidden()

      expect(await spieleKampf(page)).toBeGreaterThan(3)
      expect((await lauf(page))!.phase).toBe('lohn')
    })
  })

muster('Fenster und Note: fertige Zahl bei «je Echo», Zugmarke bei zwei Zügen', async ({ kampf }) => {
  const { page } = kampf
  await kampf.oeffne({
    held: 'ava',
    hand: ['solo', 'summen', 'refrain'],
    gegner: ['waschmaschine'],
    puste: 9,
    zustaende: { vorsingen: 3, doppelecho: 1 },
    echos: ['refrain', 'summen'],
    relikte: ['grosseMuschel'],
  })
  const zeichen = page.locator('.k-zeichen')
  await expect(zeichen.locator('.note-zuege')).toHaveCount(0)
  // Gespielt, während Doppelecho gilt: hallt zwei Züge.
  await kampf.tippe(1)
  await page.waitForTimeout(60)
  await kampf.tippe(1)
  await kampf.ruhe()
  expect((await kampf.kampf()).echos!.map((e) => e.zuege)).toEqual([1, 1, 2])
  await expect(zeichen.locator('.note').last().locator('.note-zuege')).toHaveText('2')
  await expect(zeichen.locator('.note-zuege')).toHaveCount(1)
  await zeichen.tap()
  const eintraege = fenster(page).locator('.eintrag:has(.bildchen)')
  // 6 und je 2 für die zwei jüngeren, davon die Hälfte
  await expect(eintraege.first().locator('p')).toHaveText('5 Schaden.')
  await expect(eintraege.last().locator('strong')).toHaveText(`Summen${ZEICHEN.ava.mal(2)}`)
})

const ZEHN = 'anheulen luftAnhalten jaulen solo summen tonleiter katzenjammer arie wiegenlied anheulen'.split(
  ' ',
)
for (const [breite, hoehe] of [
  [360, 640],
  [390, 844],
] as const)
  muster(`${breite}x${hoehe}: zehn Echos, jede Note zu sehen, alle im Fenster`, async ({ kampf }) => {
    const { page } = kampf
    await page.setViewportSize({ width: breite, height: hoehe })
    await kampf.oeffne({ held: 'ava', hand: ['refrain'], echos: ZEHN, relikte: ['grosseMuschel'] })
    const zeichen = page.locator('.k-zeichen')
    const frei = await zeichen.locator('.bildchen').evaluateAll((alle) =>
      alle.map((e) => {
        const r = e.getBoundingClientRect()
        let [sichtbar, punkte] = [0, 0]
        for (let x = r.x + 1; x < r.right; x += 2)
          for (let y = r.y + 1; y < r.bottom; y += 2) {
            punkte++
            if (e.contains(document.elementFromPoint(x, y))) sichtbar++
          }
        return sichtbar / punkte
      }),
    )
    expect(frei).toHaveLength(6)
    expect(Math.min(...frei)).toBeGreaterThan(0.7)
    await expect(zeichen.locator('.dingreihe-mehr')).toHaveText('+4')
    // Auch die Marke am Rand öffnet das Fenster.
    await zeichen.locator('.dingreihe-mehr').tap()
    const eintraege = fenster(page).locator('.eintrag:has(.bildchen)')
    await expect(eintraege).toHaveCount(ZEHN.length)
    await eintraege.last().scrollIntoViewIfNeeded()
    await expect(eintraege.last()).toBeInViewport()
  })
