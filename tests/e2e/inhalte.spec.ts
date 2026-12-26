// Gemeinsame Inhalte aus Etappe 2 im kleinsten Handyformat: die zwölf neuen Ereignisse, neue Karten und Relikte
import { karte, SPUREN } from '../../src/daten/index.ts'
import { alsText, moeglichkeitstext } from '../../src/daten/kartentext.ts'
import type { Page } from '@playwright/test'
import { DECKWAHL, SPUR } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { nurLokal } from './fremd.ts'
import { an, anSpur, fenster, lauf, tippe, titel } from './schirmhilfe.ts'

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
