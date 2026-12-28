// Gemeinsame Inhalte aus Etappe 2 im kleinsten Handyformat: die zwölf neuen Ereignisse, neue Karten und Relikte
import { karte, PAKETE, SPUREN } from '../../src/daten/index.ts'
import { alsText, moeglichkeitstext } from '../../src/daten/kartentext.ts'
import type { Page } from '@playwright/test'
import type { HeldId } from '../../src/sim/typen.ts'
import { DECKWAHL, ENDE, KAMPF, SPUR } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { kampfschritt } from './kampfhilfe.ts'
import { an, anSpur, fenster, lauf, tippe, titel, verliere } from './schirmhilfe.ts'

test.skip(...nurLokal)
test.use({ viewport: { width: 360, height: 640 } })

const NEU = [
  ...['briefkasten', 'kompost', 'vogelhaus', 'rasensprenger', 'fundbuero', 'altglas'],
  ...['tanzstunde', 'automat', 'schwarzesBrett', 'seilbahn', 'ersatzteile', 'nachtwaechter'],
]

/** Abgeschnittener oder seitlich hinausragender Text, Tippflächen unter 44 Pixeln */
const maengel = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main h1, main p, main small, main button')]
      .filter((e) => !e.closest('.nur-vorlesen') && e.checkVisibility())
      .flatMap((e) => {
        const r = e.getBoundingClientRect()
        const schrift = parseFloat(getComputedStyle(e).fontSize)
        const was = [
          r.left < -1 || r.right > innerWidth + 1 ? 'ragt hinaus' : '',
          e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible'
            ? 'abgeschnitten'
            : '',
          e.matches('.moeglichkeit') && r.height < 44 ? 'zu klein zum Tippen' : '',
          e.matches('p, small') && schrift < 12 ? `Schrift ${schrift}` : '',
        ].filter(Boolean)
        return was.length ? [`${was.join(', ')}: ${e.textContent}`] : []
      }),
  )

test('jedes neue Ereignis ist lesbar, mit Bild und allen Möglichkeiten', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(120_000)
  await an(page, 'kiste')
  for (const id of NEU)
    await test.step(id, async () => {
      const d = SPUREN[id]!
      await page.evaluate(
        ([was, akt]) => {
          const b = window.__blech!
          b.setze({
            ...{ ...b.lauf()!, akt, kiste: null, wahl: null, phase: 'spur', kraft: 40, knochen: 200 },
            spur: { id: was, ergebnis: null },
          })
        },
        [id, d.akte[0]!] as const,
      )
      await expect(titel(page)).toHaveText(d.name)
      await expect(page.getByText(d.text)).toBeVisible()
      const wahl = page.locator('[data-option]')
      await expect(wahl).toHaveCount(d.wahl.length)
      for (const [nr, m] of d.wahl.entries()) {
        await wahl.nth(nr).scrollIntoViewIfNeeded()
        await expect(wahl.nth(nr)).toBeEnabled()
        await expect(wahl.nth(nr)).toContainText(m.text)
        await expect(wahl.nth(nr)).toContainText(alsText(moeglichkeitstext(m)))
        await expect(wahl.nth(nr)).toBeInViewport({ ratio: 1 })
      }
      await expect
        .poll(() => page.locator('.ortsbild').evaluate((b) => (b as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0)
      expect(await maengel(page)).toEqual([])
    })
})

test('das Schwarze Brett ganz durchgetippt: zwei Karten verwandeln, bezahlen, weitergehen', async ({
  page,
  konsole,
}) => {
  void konsole
  await anSpur(page, 'schwarzesBrett', { knochen: 50, kraft: 40 })
  const vorher = (await lauf(page))!
  await tippe(page.locator('[data-option="0"]'))
  const offen = (await lauf(page))!
  expect(offen).toMatchObject({ knochen: 30, wahl: { tat: 'verwandeln', anzahl: 2 } })
  await expect(titel(page)).toHaveText(DECKWAHL.titel.verwandeln(2))
  const gewaehlt = offen.wahl!.nrn.slice(0, 2)
  for (const nr of gewaehlt) {
    await tippe(page.locator(`[data-f="karte-${nr}"]`))
    await tippe(fenster(page).getByRole('button', { name: DECKWAHL.waehlen }))
  }
  await tippe(page.locator('.fuss .haupt'))
  await expect(page.getByText(SPUREN.schwarzesBrett!.wahl[0]!.danach)).toBeVisible()
  const nachher = (await lauf(page))!
  expect(nachher.wahl).toBeNull()
  expect(nachher.deck).toHaveLength(vorher.deck.length)
  expect(nachher.deck.filter((k) => gewaehlt.includes(k.nr))).toEqual([])
  const neu = nachher.deck.slice(-2)
  for (const k of neu) await expect(page.locator('main')).toContainText(karte(k.id).name)
  expect(await maengel(page)).toEqual([])
  await tippe(page.getByRole('button', { name: SPUR.weiter }))
  await expect(page.locator('.wegschirm')).toBeVisible()
  expect((await lauf(page))!).toMatchObject({ phase: 'weg', spur: null })
})

test('eine Chance geht gut oder schief, und beides führt weiter', async ({ page, konsole }) => {
  void konsole
  const d = SPUREN.briefkasten!.wahl[0]!
  const gesehen = new Set<string>()
  for (let i = 0; i < 12 && gesehen.size < 2; i++) {
    await anSpur(page, 'briefkasten', {
      kraft: 40,
      zufall: { weg: i + 1, kampf: i + 1, lohn: i + 1, orte: (i + 1) * 7919 },
    })
    await tippe(page.locator('[data-option="0"]'))
    const l = (await lauf(page))!
    const satz = l.spur!.ergebnis!
    gesehen.add(satz)
    await expect(page.getByText(satz)).toBeVisible()
    expect([l.kraft, l.leckerli.filter(Boolean).length]).toEqual(satz === d.danach ? [40, 1] : [34, 0])
    await tippe(page.getByRole('button', { name: SPUR.weiter }))
    await expect(page.locator('.wegschirm')).toBeVisible()
  }
  expect([...gesehen].sort()).toEqual([d.danach, d.danachSonst!].sort())
})

/** Kampf dieses Hundes gegen zwei Maschinen, mit diesem Leckerli und dieser Hand */
async function kampfMit(page: Page, held: HeldId, leckerli: string, hand: string[]): Promise<void> {
  await page.goto('./?test')
  await page.evaluate((h) => window.__blech!.neu({ seed: 'ORTE1', held: h }), held)
  await tippe(page.locator('.aktbild .knopf'))
  await tippe(page.locator('[data-lage=moeglich]').first())
  await expect(page.locator('.kampf')).toBeVisible()
  await page.evaluate(
    ([id, karten]) => {
      const b = window.__blech!
      const l = b.lauf()!
      l.leckerli = [id, null, null]
      l.kampf!.puste = 5
      l.kampf!.hand = karten.map((k) => ({ nr: l.kampf!.naechsteNr++, id: k, plus: false }))
      // Zwei trockene Maschinen, ohne das Startrelikt, das selbst Nass oder Schutz gibt
      l.relikte = []
      const [g] = l.kampf!.gegner
      const neu = () => ({ ...g!, nr: l.kampf!.naechsteNr++, kraft: 60, maxKraft: 60, zustaende: {} })
      l.kampf!.gegner = [neu(), neu()]
      b.setze(l)
    },
    [leckerli, hand] as const,
  )
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein')
  // Der Schirm ist neu: So lange gilt ein Tipp an derselben Stelle noch als Doppeltipp.
  await page.waitForTimeout(380)
}
/** Öffnet das Leckerli, liest seinen Satz und isst es. */
async function iss(page: Page, id: string, satz: string): Promise<void> {
  await tippe(page.locator('.fach.voll'))
  const f = fenster(page)
  await expect(f).toContainText(satz)
  await expect
    .poll(() =>
      f
        .locator('.eintrag img')
        .first()
        .evaluate((b) => (b as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0)
  await expect(f.locator('.eintrag img').first()).toHaveAttribute('src', new RegExp(`leckerli_${id}`))
  await tippe(f.getByRole('button', { name: KAMPF.essen, exact: true }))
  await expect(page.locator('.fach.voll')).toHaveCount(0)
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein')
}

test('Badesalz macht alle Maschinen nass', async ({ page, konsole }) => {
  void konsole
  await kampfMit(page, 'yuki', 'badesalz', ['funkenschlag'])
  await iss(page, 'badesalz', '4 Nass an alle.')
  const da = (await lauf(page))!.kampf!.gegner
  expect(da.map((g) => g.zustaende.nass)).toEqual([4, 4])
  await expect(page.locator('.zustand[data-z=nass]')).toHaveText(['4', '4'])
})

test('Hustenbonbon lässt alle wartenden Echos sofort wirken', async ({ page, konsole }) => {
  void konsole
  await kampfMit(page, 'ava', 'hustenbonbon', ['luftAnhalten', 'summen'])
  for (let i = 0; i < 2; i++) await kampfschritt(page)
  const vorher = (await lauf(page))!.kampf!
  expect(vorher.echos).toHaveLength(2)
  await iss(page, 'hustenbonbon', 'Alle Echos wirken sofort.')
  const nachher = (await lauf(page))!.kampf!
  expect([nachher.echos ?? [], nachher.schutz]).toEqual([[], vorher.schutz + 2 + 1])
})

test('das Ergebnis einer Spur verspricht keine Maschinen, nur einen Kampf', async ({ page, konsole }) => {
  void konsole
  await anSpur(page, 'werkstatt', { akt: 2, gebiet: 'bach', kraft: 40 })
  await tippe(page.locator('[data-option="0"]'))
  const zeile = page.locator('.spurschirm p.mitte')
  await expect(zeile).toHaveText('Kampf')
  await tippe(page.getByRole('button', { name: SPUR.kampf }))
  await expect(page.locator('.kampf')).toBeVisible()
})

test('im Ereignis steht der gespielte Hund, nicht immer Ronja', async ({ page, konsole }) => {
  void konsole
  for (const [id, held, pose] of [
    ['dorfbrunnen', 'gaius', 'wache'],
    ['schaltpult', 'ivy', 'sitz'],
    ['vogelhaus', 'tschiggi', 'sprung'],
    ['schwarzesBrett', 'ronja', 'wache'],
  ] as const) {
    await anSpur(page, id, { held })
    const b = page.locator('.ortsbild')
    await expect(b).toHaveAttribute('src', new RegExp(`${held}_${pose}`))
    await expect.poll(() => b.evaluate((x) => (x as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
})

test('«Alle Pakete sind offen» steht erst da, wenn auch die eigenen des Hundes offen sind', async ({
  page,
  konsole,
}) => {
  void konsole
  const ende = async (pakete: string[]) => {
    await page.goto('./?test')
    await page.evaluate((p) => {
      const stand = { v: 1, einfuehrung: true, punkte: 99_999, pakete: p, hunde: ['gaius'] }
      localStorage.setItem('ronja-blechbeisser:test:fortschritt', JSON.stringify(stand))
    }, pakete)
    await page.reload()
    await page.evaluate(() => void window.__blech!.neu({ seed: 'ORTE1', held: 'gaius' }))
    await tippe(page.locator('.aktbild .knopf'))
    await tippe(page.locator('[data-lage=moeglich]').first())
    await expect(page.locator('.kampf')).toBeVisible()
    await verliere(page)
    await expect(titel(page)).toHaveText('Gaius schläft ein')
  }
  const offen = page.getByText(ENDE.allesOffen)
  await ende(PAKETE.filter((p) => !p.held).map((p) => p.id))
  await expect(page.locator('p.fortgang')).toContainText('Gaius')
  await expect(offen).toHaveCount(0)
  await ende(PAKETE.map((p) => p.id))
  await expect(offen).toBeVisible()
})
