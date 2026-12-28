// Attribute der Maschinen auf der Bühne: Schilder, Fenster, Pause der Trägen, Hinweis und Impuls am Rundenende
import type { Page } from '@playwright/test'
import { ATTRIBUTE } from '../../src/daten/index.ts'
import { attributtext, maschinenname } from '../../src/daten/kartentext.ts'
import { KAMPF } from '../../src/ui/texte.ts'
import type { Muster } from '../muster/lauf.ts'
import { expect, test } from './muster.ts'

const VIER = ['toaster', 'waschmaschine', 'toaster', 'drohne']
/** Volle Tafeln: Schutz, mehr Zustände, als Platz haben, und Frost */
const VOLL: Muster['maschinen'] = [
  { schutz: 12, zustaende: { matt: 12, markiert: 11, nass: 12 } },
  { schutz: 15, zustaende: { matt: 2, markiert: 1, biss: 13, nass: 9 } },
  { zustaende: { eingefroren: 1, matt: 1, frost: 11, nass: 13 }, schwelle: 12 },
  { schutz: 24, zustaende: { matt: 2, frost: 14, markiert: 13, nass: 14 }, schwelle: 18 },
]

/** Was an den Schildern nicht stimmt: über dem Rand, übereinander, auf einer anderen Anzeige oder zu klein */
const maengel = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const mist: string[] = []
    const hole = (was: string) =>
      [...document.querySelectorAll(was)]
        .map((e) => ({ e, r: e.getBoundingClientRect(), s: `${e.className} «${e.textContent}»` }))
        .filter(({ r }) => r.width > 0)
    const schilder = hole('.attribut')
    const andere = hole('.absicht, .balken, .balken-schutz, .zustand, .thermometer, .g-baelle, .k-zeichen')
    for (const [i, a] of schilder.entries()) {
      if (a.r.left < 0 || a.r.right > innerWidth) mist.push(`Rand: ${a.s}`)
      const wort = a.e.querySelector('b')!
      if (parseFloat(getComputedStyle(wort).fontSize) < 11) mist.push(`Schrift: ${a.s}`)
      const w = wort.getBoundingClientRect()
      if (w.left < a.r.left || w.right > a.r.right - 1) mist.push(`Wort ragt hinaus: ${a.s}`)
      for (const b of [...schilder.slice(i + 1), ...andere]) {
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        if (x > 0.5 && y > 0.5) mist.push(`${a.s} × ${b.s}: ${x.toFixed(1)}x${y.toFixed(1)}`)
      }
    }
    return mist
  })

for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })

    test('jedes Wort hat bei einer bis vier Maschinen Platz, auch neben vollen Tafeln', async ({ kampf }) => {
      const ids = Object.keys(ATTRIBUTE)
      await kampf.oeffne()
      for (const held of ['ronja', 'hera', 'ivy'] as const)
        // Bälle und Thermometer brauchen den Platz erst zu viert.
        for (const n of held === 'ronja' ? [1, 2, 3, 4] : [4])
          for (let i = 0; i < ids.length; i += 2 * n) {
            const paar = (j: number) => [0, 1].map((k) => ids[(i + 2 * j + k) % ids.length]!)
            const attribute = Array.from({ length: n }, (_, j) => paar(j))
            await kampf.wechsle({
              held,
              hand: ['ducken'],
              gegner: VIER.slice(0, n),
              attribute,
              maschinen: VOLL!.slice(0, n),
              ...(held === 'hera'
                ? { baelle: Array.from({ length: n * 3 }, (_, b) => ['pBall', b % n]) }
                : {}),
            })
            await expect(kampf.page.locator('.attribut')).toHaveCount(2 * n)
            expect(await maengel(kampf.page), `${held}, ${attribute.join(' / ')}`).toEqual([])
          }
    })
  })

test('ohne Attribut kein Schild, der Name bleibt', async ({ kampf }) => {
  await kampf.oeffne({ hand: ['ducken'], gegner: ['toaster', 'toaster'], attribute: [['verbeult'], []] })
  await expect(kampf.gegner(0).locator('.attribut')).toHaveText(['verbeult'])
  await expect(kampf.gegner(1).locator('.attribut')).toHaveCount(0)
  await expect(kampf.gegner(1)).toHaveAttribute('aria-label', /^Toaster, Kraft/)
})

test('Vorlesename und Fenster nennen den vollen Namen und erklären jedes Attribut', async ({ kampf }) => {
  const attribute = ['verbeult', 'stumpf']
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], attribute: [attribute] })
  const name = maschinenname('waschmaschine', attribute)
  expect(name).toBe('Verbeulte, stumpfe Waschmaschine')
  await expect(kampf.gegner(0)).toHaveAttribute('aria-label', new RegExp(`^${name}, Kraft`))
  await kampf.gegner(0).locator('.attribut').first().tap()
  const fenster = kampf.page.getByRole('dialog', { name })
  await expect(fenster.locator('.attributzeile')).toHaveText(
    attribute.map((id) => new RegExp(`^${id}${attributtext(id)}$`)),
  )
})

test('eine träge Maschine zeigt in Runde 1 die Pause, danach ihre Handlung', async ({ kampf }) => {
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], attribute: [['traege']] })
  await expect(kampf.gegner(0).locator('.attribut')).toHaveText(['träge'])
  const g = kampf.gegner(0)
  await expect(g.locator('.absicht img')).toHaveAttribute('src', /absicht_pause/)
  await expect(g.locator('.absicht b')).toHaveCount(0)
  await expect(g).toHaveAttribute('aria-label', new RegExp(KAMPF.wartetNoch))
  await g.locator('.balken').tap()
  const vor = kampf.page.getByRole('dialog').locator('.eintrag', { hasText: KAMPF.hatVor })
  await expect(vor.locator('img')).toHaveAttribute('src', /absicht_pause/)
  await expect(vor).toContainText('kommt erst nächste Runde')
  await kampf.page.keyboard.press('Escape')
  await kampf.zugEnde.click()
  await kampf.ruhe()
  await expect(g.locator('.absicht img').first()).toHaveAttribute('src', /absicht_angriff/)
  await expect(g).not.toHaveAttribute('aria-label', new RegExp(KAMPF.wartetNoch))
})

test('der Hinweis kommt beim ersten Attribut, einmal, und zeigt auf das Schild', async ({ kampf }) => {
  const m: Muster = { hand: ['ducken'], gegner: ['toaster', 'toaster'], tipps: ['attribut'] }
  await kampf.oeffne(m)
  const tipp = kampf.page.locator('[data-tipp=attribut]')
  await expect(tipp).toHaveCount(0)
  await kampf.wechsle({ ...m, attribute: [[], ['robust']] })
  await expect(tipp).toContainText(KAMPF.tipps.attribut)
  await expect(kampf.gegner(1).locator('.g-attribute')).toHaveClass(/gemeint/)
  await tipp.getByRole('button', { name: KAMPF.tippVerstanden }).click()
  await kampf.wechsle({ ...m, attribute: [['robust'], []] })
  await expect(tipp).toHaveCount(0)
})

for (const ruhig of [false, true])
  test(`Hilfe am Rundenende: ${ruhig ? 'mit weniger Bewegung still' : 'kurzer Impuls nur am Geber'}`, async ({
    kampf,
  }) => {
    const { page } = kampf
    if (ruhig) await page.emulateMedia({ reducedMotion: 'reduce' })
    await kampf.oeffne({
      hand: ['ducken'],
      gegner: ['toaster', 'toaster', 'toaster'],
      attribute: [['robust'], ['anfeuernd'], ['fuersorglich']],
    })
    // Hält fest, welches Schild sich wie lange bewegt.
    await page.evaluate(() => {
      const w = window as unknown as { impulse: [string, number][] }
      w.impulse = []
      const { animate } = Element.prototype
      Element.prototype.animate = function (bilder, o) {
        const id = (this as HTMLElement).dataset?.attribut
        if (id) w.impulse.push([id, Number((o as KeyframeAnimationOptions).duration)])
        return animate.call(this, bilder, o)
      }
    })
    await kampf.zugEnde.click()
    await kampf.ruhe()
    const impulse = await page.evaluate(() => (window as unknown as { impulse: [string, number][] }).impulse)
    expect(impulse.map(([id]) => id)).toEqual(ruhig ? [] : ['anfeuernd', 'fuersorglich'])
    for (const [, ms] of impulse) expect(ms).toBeLessThanOrEqual(450)
    await kampf.stimmt()
    expect((await kampf.maschinen()).map((g) => [g.schutz, g.zustaende.biss ?? 0])).toEqual([
      [5, 1],
      [5, 0],
      [0, 1],
    ])
  })

test('Impuls am Geber erst bei der Hilfe, nicht bei der eigenen Handlung der letzten Maschine', async ({
  kampf,
}) => {
  const { page } = kampf
  await kampf.oeffne({
    hand: ['ducken'],
    gegner: ['toaster', 'waschmaschine'],
    attribute: [['fuersorglich'], ['robust']],
    maschinen: [{}, { absicht: { zug: 'einweichen' } }],
  })
  // Merkt sich den Schutz auf der Tafel der Waschmaschine, sobald sich das Schild des Toasters bewegt.
  await page.evaluate(() => {
    const w = window as unknown as { schutz: string[] }
    w.schutz = []
    const { animate } = Element.prototype
    Element.prototype.animate = function (bilder, o) {
      if ((this as HTMLElement).dataset?.attribut)
        w.schutz.push(document.querySelectorAll('.gegner')[1]!.querySelector('.balken-schutz')!.textContent)
      return animate.call(this, bilder, o)
    }
  })
  await kampf.zugEnde.click()
  await kampf.ruhe()
  expect(await page.evaluate(() => (window as unknown as { schutz: string[] }).schutz)).toEqual(['8'])
  expect((await kampf.maschinen())[1]!.schutz).toBe(13)
})
