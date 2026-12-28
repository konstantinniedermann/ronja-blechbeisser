// Abnahme Etappe 2 (Spec §13.1): mit jedem Hund und in jedem Modus ein ganzer Lauf vom Titel an (Ronja: zusammenspiel.spec.ts), nur über Tippen und
// Ziehen, mit echten Kämpfen. Die einzige Hilfe ist mehr Kraft gleich nach dem Start (KRAFT), über den gespeicherten Stand.
import type { Page } from '@playwright/test'
import { tageswahl } from '../../src/sim/lauf.ts'
import { gebietVon } from '../../src/sim/orte.ts'
import { aktNummer } from '../../src/sim/punkte.ts'
import type { HeldId, Lauf } from '../../src/sim/typen.ts'
import { HUNDEFOLGE, tagSeed } from '../../src/ui/fortschritt.ts'
import { ENDE, ENDLOS, KOPF, MENUE, MODUS, TAG, TITEL, WAHL } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { AUCH_LIVE } from './fremd.ts'
import { spieleKampf } from './kampfhilfe.ts'
import { fenster, knopf, lauf, spieleLauf, tippe, titel } from './schirmhilfe.ts'

test.use({ viewport: { width: 360, height: 640 } })
test.describe.configure({ timeout: 1_500_000 })

const KRAFT = 2000
const FORTSCHRITT = 'ronja-blechbeisser:test:fortschritt'
const BOSSE = ['bossSchnitter', 'bossKehrmaschine', 'bossWerk']

/** Seite mit diesem Fortschritt und festem Würfel; meldet jede Antwort ab 400 am Ende des Tests. */
async function oeffneTitel(page: Page, wurf: number, stand: Record<string, unknown> = {}): Promise<string[]> {
  const fehlt: string[] = []
  page.setDefaultTimeout(20_000)
  page.on('response', (r) => {
    if (r.status() >= 400) fehlt.push(`${r.status()} ${r.url()}`)
  })
  await page.addInitScript(
    ([n, k, f]) => {
      Math.random = () => n
      if (location.protocol !== 'about:' && !localStorage.getItem(k)) localStorage.setItem(k, f)
    },
    [wurf, FORTSCHRITT, JSON.stringify({ v: 1, einfuehrung: true, hunde: [], bosse: [], ...stand })] as const,
  )
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.einstellungen))
  await tippe(page.locator('[data-schalter=schnell]'))
  await page.goBack()
  await expect(titel(page)).toContainText(TITEL.name)
  return fehlt
}
const fortschritt = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), FORTSCHRITT)

/** Der eben begonnene Lauf, zäh gemacht */
async function staerke(page: Page): Promise<Lauf> {
  await expect(page.locator('.aktbild')).toBeVisible()
  await page.evaluate((n) => {
    const b = window.__blech!
    b.setze({ ...b.lauf()!, kraft: n, maxKraft: n })
  }, KRAFT)
  return (await lauf(page))!
}

/** Spielt bis zum Sieg oder `bis`. Gibt die Gebiete und die besiegten Bosse der Reihe nach zurück. */
async function spiele(
  page: Page,
  bis?: (l: Lauf) => boolean,
): Promise<{ gebiete: string[]; bosse: string[] }> {
  const gebiete: string[] = []
  const bosse: string[] = []
  let kaempfe = 0
  let schritte = 0
  await spieleLauf(
    page,
    async () => {
      const l = (await lauf(page))!
      const wo = `${aktNummer(l)} ${gebietVon(l)}`
      if (!gebiete.includes(wo)) gebiete.push(wo)
      if (l.kampf!.art === 'boss') bosse.push(l.kampf!.gruppe)
      const n = await spieleKampf(page, true)
      expect(n).toBeGreaterThan(0)
      kaempfe++
      schritte += n
      expect((await lauf(page))!.phase).not.toBe('niederlage')
    },
    bis,
  )
  // Steht so in docs/nachweise.md.
  console.info(
    `${test.info().project.name}, ${test.info().title}: ${gebiete.join(', ')}; ${kaempfe} Kämpfe, ${schritte} Schritte`,
  )
  return { gebiete: gebiete.map((g) => g.split(' ')[1]!), bosse }
}

/**
 * Ronjas Lauf steht in zusammenspiel.spec.ts, Ava spielt unten den Endlos-Lauf.
 * `wurf` bestimmt den Lauf. `kommtVor`: Mit Ronjas Lauf sind das alle sechs Gebiete. Ändern sich Karten oder Maschinen, kann ein
 * Lauf anders verlaufen und später andere Gebiete treffen; dann hier einen passenden Wurf suchen.
 */
const HUNDE: Partial<Record<HeldId, { wurf: number; kommtVor: string[] }>> = {
  gaius: { wurf: 0.85, kommtVor: [] },
  hera: { wurf: 0.08, kommtVor: [] },
  yuki: { wurf: 0.28, kommtVor: ['wald', 'bach', 'pass'] },
  ivy: { wurf: 0.46, kommtVor: [] },
  tschiggi: { wurf: 0.13, kommtVor: [] },
}
for (const [held, { wurf, kommtVor }] of Object.entries(HUNDE) as [
  HeldId,
  { wurf: number; kommtVor: string[] },
][])
  test(`${held}: ein ganzer Lauf vom Titel bis zum Sieg`, AUCH_LIVE, async ({ page, konsole }) => {
    void konsole
    const fehlt = await oeffneTitel(page, wurf, { hunde: HUNDEFOLGE, bosse: BOSSE })
    await tippe(knopf(page, TITEL.neu))
    await tippe(page.locator(`[data-hund=${held}]`))
    await tippe(page.locator('.fuss .haupt'))
    expect(await staerke(page)).toMatchObject({ held, stufe: 0, eigenerSeed: false })
    const { gebiete, bosse } = await spiele(page)
    expect(gebiete).toHaveLength(3)
    expect(gebiete).toEqual(expect.arrayContaining(kommtVor))
    expect(bosse).toHaveLength(3)
    expect(await lauf(page)).toMatchObject({ held, phase: 'sieg', zaehler: { bosse: 3 } })
    expect((await fortschritt(page)).helden[held]).toMatchObject({ laeufe: 1, siege: 1, gewonnen: 0 })
    expect(fehlt).toEqual([])
  })

test(
  'Tageslauf bis zum Ende: Das Resultat zählt, der zweite Versuch ist Übung',
  AUCH_LIVE,
  async ({ page, konsole }) => {
    void konsole
    const tag = '2027-03-04'
    await page.clock.setFixedTime(new Date(2027, 2, 4, 12, 0))
    const fehlt = await oeffneTitel(page, 0.5)
    const beginne = async () => {
      await tippe(page.getByRole('button', { name: new RegExp(`^${MODUS.tag}`) }))
      await expect(page.locator(`[data-tag="${tag}"]`)).toBeVisible()
      await tippe(page.locator('.fuss .haupt'))
      return staerke(page)
    }
    expect(await beginne()).toMatchObject({ ...tageswahl(tagSeed(tag)), modus: 'tag', eigenerSeed: false })
    await spiele(page)
    await expect(page.getByText(TAG.gewertet)).toBeAttached()
    const gezaehlt = await fortschritt(page)
    expect(gezaehlt.punkte).toBeGreaterThan(300)
    expect(gezaehlt.tage).toEqual({ [tag]: gezaehlt.punkte })
    await tippe(knopf(page, ENDE.zumTitel))

    expect(await beginne()).toMatchObject({ modus: 'tag', eigenerSeed: true })
    await spiele(page, (l) => l.reihe >= 3 && l.phase === 'weg')
    await tippe(knopf(page, KOPF.menue))
    await tippe(knopf(page, MENUE.aufgeben))
    await tippe(fenster(page).getByRole('button', { name: MENUE.frageJa, exact: true }))
    await expect(titel(page)).toHaveText(ENDE.aufgegeben)
    await expect(page.getByText(TAG.uebungEnde)).toBeAttached()
    const { punkte, tage, helden } = await fortschritt(page)
    expect({ punkte, tage, helden }).toEqual({
      punkte: gezaehlt.punkte,
      tage: gezaehlt.tage,
      helden: gezaehlt.helden,
    })
    expect(fehlt).toEqual([])
  },
)

test(
  'Eigene Regeln: vier Schalter, Stufe 3, bis zum Sieg, ohne Punkte',
  AUCH_LIVE,
  async ({ page, konsole }) => {
    void konsole
    const fehlt = await oeffneTitel(page, 0.7)
    const vorher = await fortschritt(page)
    await tippe(knopf(page, MODUS.eigen))
    // Hier sind alle Hunde wählbar, auch die noch nicht freigeschalteten.
    await tippe(page.locator('[data-hund=tschiggi]'))
    for (let i = 0; i < 3; i++) await tippe(knopf(page, WAHL.schwerer))
    const regeln = ['schlechterTag', 'schlaflos', 'wuerfeldeck', 'dachbodenfund']
    for (const id of regeln) await tippe(page.locator(`[data-regel=${id}]`))
    await tippe(page.locator('.fuss .haupt'))
    const l = await staerke(page)
    expect(l).toMatchObject({ held: 'tschiggi', stufe: 3, modus: 'eigen', eigenerSeed: true })
    expect([...l.schalter!].sort()).toEqual([...regeln].sort())
    expect(l.relikte).toHaveLength(4)
    const { gebiete, bosse: besiegt } = await spiele(page)
    expect(gebiete).toHaveLength(3)
    expect(besiegt).toHaveLength(3)
    expect(await lauf(page)).toMatchObject({ held: 'tschiggi', phase: 'sieg', zaehler: { bosse: 3 } })
    await expect(page.locator('.fortgang')).toContainText(MODUS.eigen)
    await expect(knopf(page, ENDLOS.weiter)).toHaveCount(0)
    const { punkte, hunde, bosse, helden } = await fortschritt(page)
    expect({ punkte, hunde, bosse, helden }).toEqual({
      punkte: vorher.punkte ?? 0,
      hunde: [],
      bosse: [],
      helden: {},
    })
    expect(fehlt).toEqual([])
  },
)

test(
  'Endlos: nach dem Sieg weiter bis über den Boss von Akt 4, dann umkehren',
  AUCH_LIVE,
  async ({ page, konsole }) => {
    void konsole
    const fehlt = await oeffneTitel(page, 0.58, { hunde: HUNDEFOLGE, bosse: BOSSE })
    await tippe(knopf(page, TITEL.neu))
    await tippe(page.locator('[data-hund=ava]'))
    await tippe(page.locator('.fuss .haupt'))
    expect(await staerke(page)).toMatchObject({ held: 'ava', stufe: 0, eigenerSeed: false })
    const bisSieg = await spiele(page)
    expect(bisSieg.gebiete).toHaveLength(3)
    expect(bisSieg.bosse).toHaveLength(3)
    expect(await lauf(page)).toMatchObject({ held: 'ava', phase: 'sieg', zaehler: { bosse: 3 } })
    const gebucht = await fortschritt(page)
    expect(gebucht.helden.ava).toMatchObject({ laeufe: 1, siege: 1, gewonnen: 0 })
    await tippe(knopf(page, ENDLOS.weiter))
    await expect(page.locator('.lohn')).toBeVisible()
    const { bosse } = await spiele(page, (l) => l.endlos === 2 && l.reihe >= 1 && l.phase === 'weg')
    expect(bosse).toHaveLength(1)
    await tippe(knopf(page, KOPF.menue))
    await tippe(knopf(page, MENUE.aufgeben))
    await tippe(fenster(page).getByRole('button', { name: MENUE.frageJa, exact: true }))
    await expect(page.locator('[data-endlos="11"]')).toContainText(ENDLOS.rekord('Ava'))
    const nachher = await fortschritt(page)
    expect(nachher.punkte).toBe(gebucht.punkte)
    expect(nachher.helden.ava).toEqual({ ...gebucht.helden.ava, endlos: 11 })
    expect(fehlt).toEqual([])
  },
)
