// Handgriffe für die Tests der Schirme
import { expect, type Locator, type Page } from '@playwright/test'
import type { Lauf, Ortsart } from '../../src/sim/typen.ts'
import { AKT, ALLG, DECKWAHL, ENDE, TITEL } from '../../src/ui/texte.ts'

export const knopf = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true }).filter({ visible: true })
export const titel = (page: Page) => page.locator('main h1')
export const fenster = (page: Page) => page.getByRole('dialog').last()

/** Tippt wie ein Mensch: nicht schneller, als der Schutz gegen Doppeltipps erlaubt. */
export async function tippe(ziel: Locator): Promise<void> {
  // Die Pause zählt ab dem Erscheinen: Kommt der Schirm spät, träfe der Tipp sonst in die Sperre gegen Doppeltipps.
  await ziel.waitFor()
  await ziel.page().waitForTimeout(380)
  await ziel.tap()
}
export const lauf = (page: Page) => page.evaluate(() => window.__blech!.lauf())
export const oeffne = async (page: Page, teil: Partial<Lauf> = {}, adresse = './?test') => {
  await page.goto(adresse)
  await page.evaluate((mehr) => {
    const b = window.__blech!
    b.setze({ ...b.neu({ seed: 'ORTE1' }), ...mehr })
  }, teil)
  await tippe(knopf(page, AKT.los))
  await expect(page.locator('.wegschirm')).toBeVisible()
}
/** Stellt Ronja an einen Ort dieser Art in der ersten Reihe. */
export async function an(
  page: Page,
  art: Ortsart,
  teil: Partial<Lauf> = {},
  adresse?: string,
): Promise<void> {
  await oeffne(page, teil, adresse)
  await page.evaluate((was) => {
    const b = window.__blech!
    const l = b.lauf()!
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = was
    b.setze(l)
  }, art)
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.wegschirm')).toHaveCount(0)
}
export async function anSpur(page: Page, id: string, teil: Partial<Lauf> = {}): Promise<void> {
  await an(page, 'kiste')
  await page.evaluate(
    ([was, mehr]) => {
      const b = window.__blech!
      b.setze({ ...b.lauf()!, kiste: null, phase: 'spur', spur: { id: was, ergebnis: null }, ...mehr })
    },
    [id, teil] as const,
  )
}
/** Beginnt vom Titel aus einen neuen Lauf. */
export async function losgehen(page: Page): Promise<void> {
  await tippe(knopf(page, TITEL.neu))
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.locator('.aktbild')).toBeVisible()
}
/** Der offene Kampf ist entschieden, am Kampfschirm vorbei. */
export async function gewinne(page: Page): Promise<void> {
  await page.evaluate(() => window.__blech!.gewinne())
  await expect(page.locator('.kampf')).toHaveCount(0)
}
export async function verliere(page: Page): Promise<void> {
  await page.evaluate(() => window.__blech!.verliere())
  await expect(page.locator('.kampf')).toHaveCount(0)
}
/**
 * Spielt den eben begonnenen Lauf bis zum Sieg, alles über Tippen; Kämpfe übernimmt `kaempfe`. Lieber dorthin, wo noch
 * niemand war, sonst um Kämpfe herum. Gibt zurück, was vorkam. `bis`: So weit, wenn nicht bis zum Sieg.
 */
export async function spieleLauf(
  page: Page,
  kaempfe: () => Promise<unknown>,
  bis: (l: Lauf) => boolean = (l) => l.phase === 'sieg',
): Promise<Set<string>> {
  const besucht = new Set<string>()
  const haupt = page.locator('.fuss [data-weiter]')
  let vomLohn = false
  for (let schritt = 0; schritt < 600; schritt++) {
    const l = (await lauf(page))!
    if (bis(l)) {
      if (l.phase === 'sieg') await expect(titel(page)).toHaveText(ENDE.sieg)
      return besucht
    }
    expect(l.phase).not.toBe('niederlage')
    const vorher = JSON.stringify(l)
    if (l.wahl) {
      besucht.add('wahl')
      const { anzahl, tat, nrn } = l.wahl
      for (const nr of nrn.slice(0, anzahl)) {
        await tippe(page.locator(`[data-f="karte-${nr}"]`))
        await tippe(
          fenster(page).getByRole('button', { name: anzahl > 1 ? DECKWAHL.waehlen : DECKWAHL.tat[tat] }),
        )
      }
      if (anzahl > 1) await tippe(page.locator('.fuss .haupt'))
    } else if (l.phase === 'weg') {
      // Der Zustand ist dem Bild voraus: Erst nachsehen, wenn der Schirm steht.
      await expect(page.locator('.aktbild, .wegschirm')).toBeVisible()
      // Nach dem letzten Stück Lohn geht es von selbst weiter, und der neue Schirm nimmt erst nichts an.
      if (vomLohn) await page.waitForTimeout(400)
      vomLohn = false
      if (await page.locator('.aktbild').count()) {
        besucht.add(`akt${l.akt}`)
        await tippe(knopf(page, AKT.los))
        await expect(page.locator('.wegschirm')).toBeVisible()
        continue
      }
      // Lieber dorthin, wo noch niemand war.
      const orte = page.locator('[data-lage=moeglich]')
      const arten = await orte.evaluateAll((e) => e.map((x) => /ort-(\w+)/.exec(x.className)![1]!))
      const neu = arten.findIndex((a) => !besucht.has(a))
      const ruhig = arten.findIndex((a) => a !== 'kampf' && a !== 'hart')
      const wohin = neu >= 0 ? neu : Math.max(0, ruhig)
      besucht.add(arten[wohin]!)
      await tippe(orte.nth(wohin))
    } else if (l.phase === 'kampf') await kaempfe()
    else if (l.phase === 'lohn') {
      vomLohn = true
      await expect(page.locator('.lohn')).toBeVisible()
      const offen = page.locator('main .liste button:enabled:not(.karte)')
      const karten = page.locator('main .raster .karte')
      const wahl = l.lohn!.posten.some((p) => p?.art === 'reliktWahl')
      if (await karten.count()) {
        await tippe(karten.first())
        await tippe(fenster(page).getByRole('button', { name: ALLG.nehmen }))
      } else if (await offen.count()) {
        await tippe(offen.first())
        if (wahl && (await page.getByRole('dialog').count()))
          await tippe(fenster(page).getByRole('button', { name: ALLG.nehmen }))
      } else await tippe(haupt)
    } else if (l.phase === 'rast' && !l.rast!.getan) {
      const ueben = page.locator('[data-f=ueben]:enabled')
      await tippe((await ueben.count()) ? ueben : page.locator('[data-f=schlafen]:enabled').or(haupt).first())
    } else if (l.phase === 'kiste' && l.kiste!.relikt) await tippe(knopf(page, ALLG.nehmen))
    else if (l.phase === 'spur' && l.spur!.ergebnis === null)
      await tippe(page.locator('[data-option]:enabled').or(haupt).first())
    else await tippe(haupt)
    await expect.poll(async () => JSON.stringify(await lauf(page))).not.toBe(vorher)
  }
  throw new Error('Der Lauf nimmt kein Ende')
}
