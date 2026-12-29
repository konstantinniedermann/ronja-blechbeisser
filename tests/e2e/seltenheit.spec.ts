// Seltenheit und «+» auf einen Blick: Rahmen, Schild in Hand, Listen und Fenstern.
import { KARTEN, RELIKTE } from '../../src/daten/index.ts'
import { KARTE, RELIKTTEXT, TITEL } from '../../src/ui/texte.ts'
import { expect, test } from './muster.ts'
import { an, gewinne, knopf, tippe } from './schirmhilfe.ts'

const HAND = ['schnapper+', 'wadenbeisser', 'wirbelwind+', 'nichtZuBremsen', 'kuschelkoenigin+']
const STUFEN = ['kuscheldecke', 'tennisball', 'discokugel', 'goldzahn', 'batterie']

test('das Schild mit «+» steht genau auf ausgebauten Karten, klein und gross', async ({ kampf }) => {
  const { page } = kampf
  await page.setViewportSize({ width: 360, height: 640 })
  await kampf.oeffne({ hand: HAND, gegner: ['waschmaschine'] })
  for (const [i, wer] of HAND.entries()) {
    const id = wer.replace('+', '')
    const plus = wer.endsWith('+') ? 1 : 0
    const { selten } = KARTEN[id]!
    await expect(kampf.karte(i)).toHaveClass(new RegExp(`selten-${selten}\\b`))
    await expect(kampf.karte(i).locator('.karte-schild')).toHaveCount(plus)
    await page.keyboard.press(String(i + 1))
    await expect(kampf.lesekarte).toHaveAttribute('data-karte', id)
    await expect(kampf.lesekarte.locator('.karte-schild')).toHaveCount(plus)
    // Die Seltenheit zeigt nur der Rand, die Vorlesehilfe nennt sie.
    await expect(kampf.lesekarte).toHaveClass(new RegExp(`selten-${selten}\\b`))
    await expect(kampf.lesekarte).toHaveAttribute('aria-label', new RegExp(`, ${KARTE.selten[selten]}$`))
    await expect(kampf.lesekarte.locator('.karte-leiste')).toHaveText(KARTE.art[KARTEN[id]!.art])
    await expect(kampf.karte(i).locator('.karte-symbol')).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
})

test('das Schild verdeckt auf keiner Karte Kosten, Zahlen, Bildsymbol oder Artsymbol', async ({
  page,
  kampf,
}) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const zug = Object.values(KARTEN).flatMap((k) =>
    k.art === 'fluch' || k.art === 'schrott' ? [] : [`${k.id}+`],
  )
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], zug })
  await page.locator('.k-stapel.zug').tap()
  const karten = page.getByRole('dialog').locator('.karte')
  await expect(karten).toHaveCount(zug.length)
  const verdeckt = await karten.evaluateAll((alle) =>
    alle.flatMap((k) => {
      const s = k.querySelector('.karte-schild')!.getBoundingClientRect()
      return [
        ...k.querySelectorAll('.karte-kosten, .karte-wirkung, .karte-symbol, .karte-zeichen, .karte-name'),
      ].flatMap((e) => {
        const r = e.getBoundingClientRect()
        const breit = Math.min(s.right, r.right) - Math.max(s.left, r.left)
        const hoch = Math.min(s.bottom, r.bottom) - Math.max(s.top, r.top)
        // Ein Pixel Rand darf sich berühren.
        return breit > 1 && hoch > 1 ? [`${(k as HTMLElement).dataset.karte}: ${e.className}`] : []
      })
    }),
  )
  expect(verdeckt).toEqual([])
})

test('Relikte im Kampf tragen den Rahmen ihrer Stufe, das Fenster nennt sie', async ({ page, kampf }) => {
  await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], relikte: STUFEN })
  for (const id of STUFEN) {
    const { stufe } = RELIKTE[id]!
    const kachel = page.locator(`[data-relikt=${id}]`)
    await expect(kachel.locator(`.reliktrahmen.stufe-${stufe}`)).toHaveCount(1)
    await kachel.click()
    await expect(page.getByRole('dialog')).toContainText(RELIKTTEXT[stufe])
    await page.keyboard.press('Escape')
  }
})

const VOLL = [
  ...['wadenbeisser', 'schnapper', 'ducken', 'pirouette', 'rempler', 'imVorbeirennen', 'deckenburg'],
  ...['wirbelwind', 'doppelschnapper', 'rufHera'],
]
for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test(`Hand mit 3 bis 10 Karten: Schild frei und zum grössten Teil zu sehen, ${width}`, async ({
    kampf,
  }) => {
    const { page } = kampf
    await page.setViewportSize({ width, height })
    const fehler: string[] = []
    for (const n of [3, 5, 6, 8, 10]) {
      await kampf.oeffne({
        hand: VOLL.slice(0, n).map((id) => `${id}+`),
        gegner: ['waschmaschine'],
        puste: 99,
      })
      await expect(kampf.karte(0).locator('.karte-wirkung')).toHaveCount(3)
      // In Ruhe, dann die erste, eine mittlere und die letzte gewählt und angehoben
      for (const gewaehlt of [null, 0, Math.floor(n / 2), n - 1]) {
        if (gewaehlt !== null) await page.keyboard.press(String((gewaehlt + 1) % 10))
        await kampf.ruhe()
        const schlecht = await page.locator('.k-hand .karte').evaluateAll((karten) =>
          karten.flatMap((karte) => {
            /** Kasten in der ungedrehten Karte */
            const kasten = (e: HTMLElement) => {
              let [x, y] = [0, 0]
              for (
                let k: HTMLElement | null = e;
                k && k !== karte;
                k = k.offsetParent as HTMLElement | null
              ) {
                x += k.offsetLeft + (k === e ? 0 : k.clientLeft)
                y += k.offsetTop + (k === e ? 0 : k.clientTop)
              }
              return { x, y, r: x + e.offsetWidth, u: y + e.offsetHeight }
            }
            const schild = karte.querySelector<HTMLElement>('.karte-schild')!
            const s = kasten(schild)
            const ueber = [
              ...karte.querySelectorAll<HTMLElement>(
                '.karte-kosten, .karte-wirkung, .karte-symbol, .karte-zeichen, .karte-name',
              ),
            ].filter((e) => {
              const k = kasten(e)
              return (
                Math.min(s.r, k.r) - Math.max(s.x, k.x) > 1 && Math.min(s.u, k.u) - Math.max(s.y, k.y) > 1
              )
            })
            const r = schild.getBoundingClientRect()
            let da = 0
            for (let i = 0; i < 10; i++)
              for (let j = 0; j < 10; j++) {
                const oben = document
                  .elementsFromPoint(r.left + ((i + 0.5) * r.width) / 10, r.top + ((j + 0.5) * r.height) / 10)
                  .find((e) => e.closest('.k-hand .karte'))
                if (oben?.closest('.karte') === karte) da++
              }
            const wer = (karte as HTMLElement).dataset.karte
            return [
              ...ueber.map((e) => `${wer} über ${e.className}`),
              ...(da < 80 ? [`${wer} nur ${da} % zu sehen`] : []),
            ]
          }),
        )
        fehler.push(...schlecht.map((f) => `${n} Karten, gewählt ${gewaehlt}: ${f}`))
        if (gewaehlt !== null) await page.keyboard.press('Escape')
      }
    }
    expect(fehler).toEqual([])
  })

test('das Zeichen der Eigenheit bleibt in der vollen Hand auf jeder Karte sichtbar', async ({ kampf }) => {
  const { page } = kampf
  await page.setViewportSize({ width: 360, height: 640 })
  const funken = ['kabelsalat', 'nasserLappen', 'aufwischen+', 'glatt', 'funkenschlag']
  for (const hand of [funken, [...funken, ...funken]]) {
    await kampf.oeffne({ held: 'yuki', hand, gegner: ['waschmaschine'] })
    await kampf.ruhe()
    const oben = await page.locator('.k-hand .karte').evaluateAll((karten) =>
      karten.map((k) => {
        const r = k.querySelector('.eigenheit img')!.getBoundingClientRect()
        return [0.1, 0.5, 0.9].every((x) =>
          k.contains(
            document
              .elementsFromPoint(r.left + r.width * x, r.top + r.height / 2)
              .find((e) => e.closest('.k-hand .karte')) ?? null,
          ),
        )
      }),
    )
    expect(oben).toEqual(hand.map(() => true))
  }
})

const ALLE = Object.values(RELIKTE)
const JE_STUFE = ['tennisball', 'discokugel', 'goldzahn']

test('Marktstand, Lohn, Kiste und Sammlung zeigen Relikte im Rahmen ihrer Stufe', async ({ page }) => {
  const rahmen = (wo: string, id: string) =>
    page.locator(`${wo}.reliktrahmen.stufe-${RELIKTE[id]!.stufe}`).filter({
      has: page.locator(`img[src*="relikt_${id}."]`),
    })
  await page.addInitScript(
    (relikte) =>
      localStorage.setItem(
        'ronja-blechbeisser:test:fortschritt',
        JSON.stringify({ v: 1, gesehen: { karten: [], relikte, maschinen: [] } }),
      ),
    ALLE.map((d) => d.id),
  )
  // Zuerst die Sammlung: Mit offenem Lauf ginge die Seite gleich dort weiter.
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.sammlung))
  await tippe(page.locator('[data-reiter=relikte]'))
  await expect(page.locator('main .warending')).toHaveCount(ALLE.length)
  for (const d of ALLE) await expect(rahmen('main .warending', d.id)).toHaveCount(1)

  await an(page, 'stand')
  await page.evaluate((ids) => {
    const b = window.__blech!
    const l = b.lauf()!
    l.stand!.waren = ids.map((id) => ({ art: 'relikt', id, preis: 50, verkauft: false }))
    b.setze(l)
  }, JE_STUFE)
  for (const id of JE_STUFE) await expect(rahmen('.ware > .warending', id)).toHaveCount(1)

  await an(page, 'kampf')
  await gewinne(page)
  await page.evaluate((ids) => {
    const b = window.__blech!
    const l = b.lauf()!
    l.lohn!.posten = [
      { art: 'reliktWahl', wahl: ids },
      { art: 'relikt', id: 'batterie' },
    ]
    b.setze(l)
  }, JE_STUFE)
  for (const id of [...JE_STUFE, 'batterie']) await expect(rahmen('.lohn .zeile > ', id)).toHaveCount(1)

  await an(page, 'kiste')
  for (const id of JE_STUFE) {
    await page.evaluate((relikt) => {
      const b = window.__blech!
      b.setze({ ...b.lauf()!, kiste: { relikt } })
    }, id)
    await expect(rahmen('[data-f=relikt] > ', id)).toHaveCount(1)
  }
})
