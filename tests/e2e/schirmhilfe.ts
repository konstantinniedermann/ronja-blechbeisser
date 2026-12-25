// Handgriffe für die Tests der Schirme
import { expect, type Locator, type Page } from '@playwright/test'
import type { Lauf, Ortsart } from '../../src/sim/typen.ts'
import { AKT, TITEL } from '../../src/ui/texte.ts'

export const knopf = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true }).filter({ visible: true })
export const titel = (page: Page) => page.locator('main h1')
export const fenster = (page: Page) => page.getByRole('dialog').last()

/** Tippt wie ein Mensch: nicht schneller, als der Schutz gegen Doppeltipps erlaubt. */
export async function tippe(ziel: Locator): Promise<void> {
  await ziel.page().waitForTimeout(380)
  await ziel.tap()
}
export const lauf = (page: Page) => page.evaluate(() => window.__blech!.lauf())
export const oeffne = async (page: Page, teil: Partial<Lauf> = {}) => {
  await page.goto('./?test')
  await page.evaluate((mehr) => {
    const b = window.__blech!
    b.setze({ ...b.neu({ seed: 'ORTE1' }), ...mehr })
  }, teil)
  await tippe(knopf(page, AKT.los))
  await expect(page.locator('.wegschirm')).toBeVisible()
}
/** Stellt Ronja an einen Ort dieser Art in der ersten Reihe. */
export async function an(page: Page, art: Ortsart, teil: Partial<Lauf> = {}): Promise<void> {
  await oeffne(page, teil)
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
