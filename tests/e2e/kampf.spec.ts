// Der Kampfschirm mit der echten Simulation, auf der Musterseite mit fester Hand.
import type { Locator, Page } from '@playwright/test'
import { KARTEN } from '../../src/daten/index.ts'
import { KAMPF } from '../../src/ui/texte.ts'
import { expect, test, type Kampfseite } from './muster.ts'

const FUENF = ['schnapper', 'ducken', 'pirouette', 'rempler', 'anlauf']
const ZEHN = [...FUENF, 'wadenbeisser', 'deckenburg', 'schnueffeln', 'doppelschnapper', 'rufHera']
const GROESSEN = [
  [360, 640],
  [390, 844],
  [430, 932],
  [1280, 800],
] as const

/** Alle Karten, je Hund eine Gruppe, dazu alles ohne Hund: So laufen die langen Prüfungen nebeneinander. */
const HUNDE = ['ronja', 'gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi'] as const
const jederKarte = Object.values(KARTEN)
const KARTENGRUPPEN = [
  ...HUNDE.map((held) => ({ wer: held, held, karten: jederKarte.filter((k) => k.held === held) })),
  {
    wer: 'ohne Hund',
    held: 'ronja' as const,
    karten: jederKarte.filter((k) => !HUNDE.some((h) => h === k.held)),
  },
]
/** Eine Hand nach der anderen auf derselben Seite, ohne Bewegung: Geprüft wird, was am Ende dasteht. */
async function jedeHand(
  kampf: Kampfseite,
  held: (typeof HUNDE)[number],
  haende: string[][],
  pruefe: (hand: string[]) => Promise<void>,
): Promise<void> {
  const m = { held, gegner: ['waschmaschine'], wenigerBewegung: 'an' as const }
  await kampf.oeffne({ ...m, hand: haende[0]! })
  for (const [i, hand] of haende.entries()) {
    if (i > 0) await kampf.wechsle({ ...m, hand })
    const da = await kampf.page
      .locator('.k-hand .karte')
      .evaluateAll((alle) =>
        alle.map((e) => (e as HTMLElement).dataset.karte! + (e.classList.contains('ausgebaut') ? '+' : '')),
      )
    expect(da).toEqual(hand)
    await pruefe(hand)
  }
}
test('jede Karte steht in genau einer Gruppe der langen Prüfungen', () => {
  const geprueft = KARTENGRUPPEN.flatMap((g) => g.karten.map((k) => k.id))
  expect(geprueft).toHaveLength(Object.keys(KARTEN).length)
  expect(new Set(geprueft)).toEqual(new Set(Object.keys(KARTEN)))
  for (const g of KARTENGRUPPEN) expect(g.karten.length, g.wer).toBeGreaterThan(5)
})

const kasten = async (l: Locator) => (await l.boundingBox())!
/** Kraft, die der Balken für danach ankündigt */
const versprochen = async (gegner: Locator) => {
  const text = gegner.locator('.balken-text')
  await expect(text).toHaveText(/→ \d+$/)
  return Number((await text.textContent())!.split('→')[1])
}
const schneidet = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

test.describe('Lesen spielt nie (Spec §13.7)', () => {
  for (const [name, hand] of [
    ['fünf', FUENF],
    ['zehn', ZEHN],
  ] as const) {
    test(`ein einzelner Tipp auf jede von ${name} Karten`, async ({ kampf }) => {
      await kampf.oeffne({ hand: [...hand], gegner: ['waschmaschine'] })
      for (let i = 0; i < hand.length; i++) {
        await kampf.tippe(i)
        const nr = (await kampf.kampf()).hand[i]!.nr
        await expect(kampf.lesekarte).toHaveAttribute('data-nr', String(nr))
      }
      await kampf.page.waitForTimeout(400)
      expect(await kampf.befehle()).toEqual([])
      expect(await kampf.abgelehnt()).toEqual([])
    })

    test(`Gleiten über ${name} Karten, langsam, schnell, hin und zurück`, async ({ kampf }) => {
      const { page } = kampf
      await kampf.oeffne({ hand: [...hand], gegner: ['waschmaschine'] })
      const erste = await kampf.punkt(0)
      const letzte = await kampf.punkt(hand.length - 1)
      for (const schritte of [40, 6, 2]) {
        await page.mouse.move(erste.x, erste.y)
        await page.mouse.down()
        await page.mouse.move(letzte.x, letzte.y + 10, { steps: schritte })
        await page.mouse.move(erste.x, erste.y - 8, { steps: schritte })
        await page.mouse.up()
      }
      // Beginnt auf der schon gewählten Karte und endet wieder dort: Das ist kein zweiter Tipp.
      await kampf.tippe(1)
      const p = await kampf.punkt(1)
      await page.mouse.move(p.x, p.y)
      await page.mouse.down()
      await page.mouse.move(p.x + 60, p.y, { steps: 5 })
      await page.mouse.move(p.x, p.y, { steps: 5 })
      await page.mouse.up()
      await page.waitForTimeout(400)
      expect(await kampf.befehle()).toEqual([])
    })
  }

  test('beim Gleiten zeigt die Lesekarte jede der zehn Karten', async ({ kampf }) => {
    const { page } = kampf
    await kampf.oeffne({ hand: ZEHN, gegner: ['waschmaschine'] })
    const orte = await Promise.all(ZEHN.map((_, i) => kampf.punkt(i)))
    const { hand } = await kampf.kampf()
    await page.mouse.move(orte[0]!.x, orte[0]!.y)
    await page.mouse.down()
    for (const [i, p] of orte.entries()) {
      await page.mouse.move(p.x, p.y, { steps: 3 })
      await expect(kampf.lesekarte).toHaveAttribute('data-nr', String(hand[i]!.nr))
    }
    await page.mouse.up()
    expect(await kampf.befehle()).toEqual([])
  })
})

/** Weg durch alle Paare (a, b) mit a ≠ b: Jeder Tipp ist der zweite des einen und der erste des nächsten Paars. */
function allePaare(n: number): number[] {
  const offen = Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => b).filter((b) => b !== a),
  )
  const stapel = [0]
  const weg: number[] = []
  while (stapel.length) {
    const naechste = offen[stapel.at(-1)!]!.pop()
    if (naechste === undefined) weg.unshift(stapel.pop()!)
    else stapel.push(naechste)
  }
  return weg
}

/** Über der Unterkante in Pixeln, unter 1 als Anteil der Kartenhöhe */
const HOEHEN = [2, 8, 13, 16, 22, 0.55, 0.96]

test.describe('Zwei Tipps auf verschiedene Karten spielen nie (vorab gemessene Punkte)', () => {
  test.describe.configure({ timeout: 900_000 })
  for (const width of [360, 390]) {
    test(`2 bis 10 Karten, alle Paare, 0 bis 1000 ms, ${width} breit`, async ({ kampf }) => {
      const teile = [2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((n) => {
        const weg = allePaare(n)
        // Lange Wege in Stücke mit gemeinsamem Rand, damit alles gleichzeitig laufen kann
        return Array.from({ length: Math.ceil((weg.length - 1) / 31) }, (_, i) => ({
          n,
          weg: weg.slice(i * 31, i * 31 + 32),
          erstes: i === 0,
        }))
      })
      const falsch: string[] = []
      let paare = 0
      await Promise.all(
        teile.map(async ({ n, weg, erstes }) => {
          const k = kampf.auf(await kampf.page.context().newPage())
          await k.page.setViewportSize({ width, height: width === 360 ? 640 : 844 })
          await k.oeffne({ hand: ZEHN.slice(0, n), gegner: ['waschmaschine'], puste: 99 })
          const orte = await Promise.all(HOEHEN.map((h) => k.aufHoehe(h)))
          // Alle Paare mit jeder Pause und wechselnder Höhe, dazu die Nachbarinnen hin und zurück in jeder Höhe
          const hin = Array.from({ length: n }, (_, i) => i)
          const laeufe = [
            ...[0, 150, 400, 1000].map((pause, j) => ({
              pause,
              weg,
              h: (i: number) => (i * 3 + j) % HOEHEN.length,
            })),
            ...(erstes ? [0, 150] : []).flatMap((pause) =>
              HOEHEN.map((_, h) => ({ pause, weg: [...hin, ...hin.toReversed().slice(1)], h: () => h })),
            ),
          ]
          for (const { pause, weg, h } of laeufe) {
            for (const [i, stelle] of weg.entries()) {
              const { mitte: p, nr } = orte[h(i)]![stelle]!
              await k.page.touchscreen.tap(p.x, p.y)
              const da = await k.page.evaluate(() => [
                window.muster.befehle.length,
                Number(document.querySelector<HTMLElement>('.k-lese:not([hidden]) .karte')?.dataset.nr),
              ])
              if (da[0] || da[1] !== nr) {
                falsch.push(
                  `${n} Karten, ${weg[i - 1]} → ${stelle}, Höhe ${HOEHEN[h(i)]}, ${pause} ms: ${da[0]} gespielt`,
                )
                return k.page.close()
              }
              if (i) paare++
              await k.page.waitForTimeout(pause)
            }
            await k.page.keyboard.press('Escape')
            await k.ruhe()
          }
          await k.page.close()
        }),
      )
      expect(falsch).toEqual([])
      expect(paare).toBe(4 * 330 + 2 * HOEHEN.length * 90)
    })

    test(`zweimal dieselbe Stelle spielt in jeder Höhe, ${width} breit`, async ({ kampf }) => {
      const offen = HOEHEN.flatMap((hoehe, h) =>
        (['links', 'mitte', 'rechts'] as const).flatMap((wo, w) =>
          [0, 150, 400].map((pause, p) => ({ hoehe, wo, pause, versatz: h + w + p })),
        ),
      )
      const falsch: string[] = []
      let gespielt = 0
      const arbeite = async () => {
        const k = kampf.auf(await kampf.page.context().newPage())
        await k.page.setViewportSize({ width, height: width === 360 ? 640 : 844 })
        for (let fall = offen.pop(); fall; fall = offen.pop()) {
          const { hoehe, wo, pause, versatz } = fall
          await k.page.evaluate(() => sessionStorage.clear()).catch(() => {})
          await k.oeffne({ hand: Array<string>(10).fill('anlauf'), gegner: ['waschmaschine'] })
          for (let n = 10; n > 0; n--) {
            const orte = await k.aufHoehe(hoehe)
            const stelle = [0, Math.floor(n / 2), n - 1][(versatz + n) % 3]!
            const { [wo]: p, nr } = orte[stelle]!
            await k.page.touchscreen.tap(p.x, p.y)
            await k.page.waitForTimeout(pause)
            // Ein Finger trifft nie genau gleich.
            await k.page.touchscreen.tap(
              p.x + (wo === 'links' ? 2 : -2),
              p.y + (hoehe > 8 || hoehe < 1 ? 3 : -3),
            )
            const befehle = await k.befehle()
            if (befehle.length !== 11 - n || (befehle.at(-1) as { nr?: number }).nr !== nr) {
              falsch.push(`${n} Karten, Karte ${stelle}, ${wo}, Höhe ${hoehe}, ${pause} ms`)
              break
            }
            gespielt++
            await k.ruhe()
          }
        }
        await k.page.close()
      }
      await Promise.all(Array.from({ length: 6 }, arbeite))
      expect(falsch).toEqual([])
      expect(gespielt).toBe(HOEHEN.length * 3 * 3 * 10)
    })
  }

  for (const width of [360, 390])
    test(`der Rand der linken Nachbarin gehört ihr, auch neben der gewählten Karte, ${width} breit`, async ({
      kampf,
    }) => {
      const falsch: string[] = []
      let geprueft = 0
      await Promise.all(
        [2, 3, 5, 6, 8, 10].map(async (n) => {
          const k = kampf.auf(await kampf.page.context().newPage())
          await k.page.setViewportSize({ width, height: width === 360 ? 640 : 844 })
          await k.oeffne({ hand: ZEHN.slice(0, n), gegner: ['waschmaschine'], puste: 99 })
          const orte = await k.aufHoehe(0.55)
          for (let rechte = 1; rechte < n; rechte++) {
            for (const hoehe of [0.1, 0.35, 0.55, 0.7, 0.8, 0.9]) {
              // Halbe Pixel bis drei Pixel neben dem Rand, wie er neben der gehobenen Karte zu sehen ist
              for (const innen of [0.5, 1.5, 3]) {
                const { mitte } = orte[rechte]!
                await k.page.touchscreen.tap(mitte.x, mitte.y)
                await k.ruhe()
                const p = await k.randNebenan(rechte - 1, hoehe)
                await k.page.touchscreen.tap(p.x - innen, p.y)
                const gewaehlt = await k.page
                  .locator('.k-hand .gewaehlt')
                  .evaluateAll((a) => a.map((e) => Number((e as HTMLElement).dataset.nr)))
                const gespielt = (await k.befehle()).length
                // Ganz unten rücken ab sechs Karten auch die übernächsten zur Seite. Dort zählt nur: nichts gespielt.
                const richtig = gewaehlt[0] === orte[rechte - 1]!.nr || (hoehe < 0.2 && n > 5)
                if (gespielt || !richtig) {
                  falsch.push(
                    `${n} Karten, ${rechte} dann ${rechte - 1}, Höhe ${hoehe}, ${innen} px: ${gespielt} gespielt, gewählt ${gewaehlt.join()}`,
                  )
                  if (gespielt) return k.page.close()
                }
                geprueft++
                await k.page.keyboard.press('Escape')
                await k.ruhe()
              }
            }
          }
          await k.page.close()
        }),
      )
      expect(falsch).toEqual([])
      expect(geprueft).toBe((1 + 2 + 4 + 5 + 7 + 9) * 6 * 3)
    })

  test('eine abgewählte Karte ist an ihrer Unterkante sofort wieder antippbar', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    const [erste] = await kampf.aufHoehe(2)
    await kampf.page.keyboard.press('1')
    await kampf.ruhe()
    // Sie sinkt so langsam, dass der Tipp sicher in die Bewegung fällt.
    await kampf.page.locator('.k-hand .k-huelle').evaluateAll((alle) => {
      for (const e of alle as HTMLElement[]) e.style.transitionDuration = '60s'
    })
    await kampf.page.keyboard.press('2')
    await kampf.finger(erste!.mitte.x, erste!.mitte.y)
    await expect(kampf.lesekarte).toHaveAttribute('data-nr', String(erste!.nr))
    expect(await kampf.befehle()).toEqual([])
  })

  test('zweimal dieselbe Stelle spielt immer, auch am Rand des Streifens und nach langem Lesen', async ({
    kampf,
  }) => {
    test.setTimeout(900_000)
    for (const [wo, pause, welche] of [
      ['links', 0, 'erste'],
      ['links', 200, 'letzte'],
      ['x', 0, 'mittlere'],
      ['x', 500, 'mittlere'],
      ['rechts', 0, 'erste'],
      ['rechts', 0, 'letzte'],
      ['rechts', 200, 'letzte'],
    ] as const) {
      await kampf.page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await kampf.oeffne({ hand: Array<string>(10).fill('anlauf'), gegner: ['waschmaschine'] })
      for (let n = 10; n > 0; n--) {
        const orte = await kampf.streifen()
        const p = orte[{ erste: 0, mittlere: Math.floor(n / 2), letzte: n - 1 }[welche]]!
        const x = p[wo] + (wo === 'links' ? 3 : wo === 'rechts' ? -3 : 0)
        await kampf.page.touchscreen.tap(x, p.y)
        await kampf.page.waitForTimeout(pause)
        // Ein Finger trifft nie genau gleich.
        await kampf.page.touchscreen.tap(x + 2, p.y + 4)
        expect((await kampf.befehle()).at(-1), `${n} Karten, ${welche}, ${wo}, ${pause} ms`).toEqual({
          art: 'spiele',
          nr: p.nr,
        })
        await kampf.ruhe()
      }
    }
  })
})

test.describe('Randkarten und Stapel liegen dicht beieinander', () => {
  test.describe.configure({ timeout: 900_000 })
  const STAPEL = ['.k-stapel.zug', '.k-stapel.ablage']
  for (const width of [360, 390]) {
    const seiten = async (kampf: Kampfseite, arbeite: (k: Kampfseite) => Promise<void>) => {
      await Promise.all(
        Array.from({ length: 5 }, async () => {
          const k = kampf.auf(await kampf.page.context().newPage())
          await k.page.setViewportSize({ width, height: width === 360 ? 640 : 844 })
          await arbeite(k)
          await k.page.close()
        }),
      )
    }
    const frisch = async (k: Kampfseite, n: number) => {
      await k.page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await k.oeffne({ hand: ZEHN.map(() => 'anlauf').slice(0, n), gegner: ['waschmaschine'], puste: 99 })
    }

    test(`Doppeltipp auf die unteren 20 px der Randkarten spielt, ${width} breit`, async ({ kampf }) => {
      const offen = [2, 5, 8, 11, 14, 17, 20].flatMap((hoehe, h) =>
        [0, 100, 400].flatMap((pause, p) =>
          [0, 1].flatMap((rechts) =>
            [0, 1].map((lauf) => ({ hoehe, pause, rechts, versatz: h + 2 * p + 4 * lauf })),
          ),
        ),
      )
      const falsch: string[] = []
      let gespielt = 0
      await seiten(kampf, async (k) => {
        for (let fall = offen.pop(); fall; fall = offen.pop()) {
          const { hoehe, pause, rechts, versatz } = fall
          await frisch(k, 10)
          for (let n = 10; n > 1; n--) {
            const { alle, nr } = (await k.aufHoehe(hoehe)).at(rechts ? -1 : 0)!
            // Sieben Stellen quer über den sichtbaren Streifen, reihum
            const { x, y } = alle[Math.round(1 + ((alle.length - 3) * ((versatz + n) % 7)) / 6)]!
            await k.finger(x, y)
            await k.page.waitForTimeout(pause)
            await k.finger(x, y)
            const befehle = await k.befehle()
            const fenster = await k.page.locator('.vorhang').count()
            const richtig = befehle.length === 11 - n && (befehle.at(-1) as { nr?: number }).nr === nr
            if (!richtig || fenster) {
              const statt = fenster ? 'Stapel offen' : 'nicht gespielt'
              falsch.push(
                `${n} Karten, ${rechts ? 'letzte' : 'erste'}, ${hoehe} px hoch, x ${Math.round(x)}, ${pause} ms: ${statt}`,
              )
              break
            }
            gespielt++
            await k.ruhe()
          }
        }
      })
      expect(falsch).toEqual([])
      expect(gespielt).toBe(7 * 3 * 2 * 2 * 9)
    })

    test(`die Mitte der Stapel öffnet immer, auch gleich nach einer Auswahl, ${width} breit`, async ({
      kampf,
    }) => {
      const offen = [2, 5, 8, 10].flatMap((n) =>
        STAPEL.flatMap((stapel, s) => [null, 0, 100, 400].map((pause) => ({ n, stapel, s, pause }))),
      )
      const falsch: string[] = []
      await seiten(kampf, async (k) => {
        for (let fall = offen.pop(); fall; fall = offen.pop()) {
          const { n, stapel, s, pause } = fall
          await frisch(k, n)
          const mitte = await k.mitte(k.page.locator(stapel))
          const karte = (await k.aufHoehe(8))[s ? n - 1 : 0]!
          if (pause !== null) {
            await k.finger(karte.mitte.x, karte.mitte.y)
            await k.page.waitForTimeout(pause)
          }
          await k.finger(mitte.x, mitte.y)
          const offenes = await k.page
            .locator('.vorhang')
            .waitFor({ timeout: 3000 })
            .then(() => true)
            .catch(() => false)
          if (!offenes || (await k.befehle()).length) falsch.push(`${n} Karten, ${stapel}, ${pause} ms`)
        }
      })
      expect(falsch).toEqual([])
    })
  }

  test('ein Klick ohne Finger zählt auch gleich nach einem Tipp auf die Hand', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    await kampf.tippe(2)
    // So klicken Hilfsmittel: kein Zeiger, aber detail 1
    await kampf.page
      .locator(STAPEL[0]!)
      .evaluate((e) =>
        e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })),
      )
    await expect(kampf.page.locator('.vorhang')).toBeVisible()
  })

  for (const ende of ['gezogen', 'abgebrochen'] as const)
    test(`ein Klick ohne Finger zählt auch gleich nach einer Berührung, die ${ende} endet`, async ({
      kampf,
    }) => {
      await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
      const { x, y } = await kampf.punkt(2)
      const beruehre = (wege: number, zuletzt: 'pointerup' | 'pointercancel') =>
        kampf.page.evaluate(
          ([x, y, wege, zuletzt]) => {
            // Playwright kann in WebKit keinen Finger ziehen. Einen nachgemachten Zeiger lässt sich nicht fangen.
            Element.prototype.setPointerCapture = () => {}
            const e = document.elementFromPoint(x, y)!
            for (const [art, weg] of [
              ['pointerdown', 0],
              ['pointermove', wege / 2],
              ['pointermove', wege],
              [zuletzt, wege],
            ] as const) {
              const wo = { clientX: x + weg, clientY: y, pointerId: 7, pointerType: 'touch', button: 0 }
              e.dispatchEvent(new PointerEvent(art, { ...wo, bubbles: true, cancelable: true }))
            }
          },
          [x, y, wege, zuletzt] as const,
        )
      const klicke = (l: Locator) =>
        l.evaluate((e) =>
          e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })),
        )
      const gewaehlt = kampf.page.locator('.k-hand .gewaehlt')

      await beruehre(ende === 'gezogen' ? 60 : 4, ende === 'gezogen' ? 'pointerup' : 'pointercancel')
      await klicke(kampf.karte(0))
      await expect(gewaehlt).toHaveAttribute('data-karte', FUENF[0]!)
      await beruehre(ende === 'gezogen' ? 60 : 4, ende === 'gezogen' ? 'pointerup' : 'pointercancel')
      await klicke(kampf.page.locator(STAPEL[0]!))
      await expect(kampf.page.locator('.vorhang')).toBeVisible()
      expect(await kampf.befehle()).toEqual([])
    })

  test('der Klick nach einem leicht verrutschten Finger bleibt wirkungslos', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    const { x, y } = await kampf.punkt(2)
    await kampf.page.evaluate(
      ([x, y]) => {
        Element.prototype.setPointerCapture = () => {}
        const e = document.elementFromPoint(x, y)!
        const wo = { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', button: 0 }
        const los = (art: string, weg: number) =>
          e.dispatchEvent(new PointerEvent(art, { ...wo, clientX: x + weg, bubbles: true, cancelable: true }))
        los('pointerdown', 0)
        los('pointermove', 13)
        los('pointerup', 13)
        e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
      },
      [x, y] as const,
    )
    expect(await kampf.befehle()).toEqual([])
    await expect(kampf.page.locator('.vorhang')).toHaveCount(0)
  })
})

test.describe('Spielen', () => {
  test('nach 60 Karten in einem Zug sagt das Spiel, warum er endet', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['anlauf', 'anlauf'], gegner: ['waschmaschine'], gespieltImZug: 59 })
    await kampf.tippe(0)
    await kampf.tippe(0)
    await expect(kampf.page.locator('.k-meldung')).toHaveText(KAMPF.zugObergrenze)
    expect(KAMPF.zugObergrenze).toContain('60 Karten')
  })

  test('zweiter Tipp spielt, wenn nur eine Maschine dasteht', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    const [vorher] = await kampf.maschinen()
    await kampf.tippe(0)
    const danach = await versprochen(kampf.gegner(0))
    expect(danach).toBeLessThan(vorher!.kraft)
    await kampf.tippe(0)
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele', ziel: vorher!.nr }])
    expect((await kampf.maschinen())[0]!.kraft).toBe(danach)
    await kampf.stimmt()
  })

  test('bei mehreren Maschinen braucht ein Angriff ein Ziel', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'] })
    await kampf.tippe(0)
    await kampf.tippe(0)
    expect(await kampf.befehle()).toEqual([])
    const satz = kampf.page.locator('.k-leitsatz')
    await expect(satz).toHaveText(KAMPF.zielNoetig)
    // Er bleibt stehen, und jede Maschine trägt eine Zielmarke, beides frei von der Lesekarte und den Absichten.
    await kampf.page.waitForTimeout(1700)
    await expect(satz).toBeVisible()
    await expect(kampf.page.locator('.zielmarke:visible')).toHaveCount(2)
    const lese = (await kampf.lesekarte.boundingBox())!
    const s = (await satz.boundingBox())!
    expect(s.y + s.height).toBeLessThan(lese.y)
    for (const i of [0, 1])
      expect((await kampf.gegner(i).locator('.absicht').boundingBox())!.y).toBeGreaterThan(s.y + s.height - 1)
    // Die Lesekarte ist noch offen, die Tafel über der Maschine bleibt trotzdem antippbar.
    const p = await kampf.mitte(kampf.gegner(1).locator('.absicht'))
    await kampf.page.touchscreen.tap(p.x, p.y)
    const [, zweite] = await kampf.maschinen()
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele', ziel: zweite!.nr }])
    // Die Aufforderung ist erfüllt und verschwindet sofort.
    expect(await satz.isVisible()).toBe(false)
    await expect(kampf.page.locator('.zielmarke:visible')).toHaveCount(0)
    await kampf.stimmt()
  })

  test('Karten ohne Ziel und an alle brauchen keine Wahl', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'], schwung: 3 })
    for (const stelle of [2, 1]) {
      await kampf.tippe(stelle)
      await kampf.tippe(stelle)
      await kampf.stimmt()
    }
    expect((await kampf.befehle()).map((b) => b.art)).toEqual(['spiele', 'spiele'])
  })

  test('Hochziehen auf eine Maschine trifft genau diese', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine', 'toaster'] })
    const ziel = await kampf.mitte(kampf.gegner(2))
    await kampf.zieheVon(0, ziel)
    await expect(kampf.page.locator('.k-linie')).toBeVisible()
    await expect(kampf.gegner(2)).toHaveClass(/ziel/)
    await expect(kampf.lesekarte).toBeHidden()
    expect(await kampf.befehle()).toEqual([])
    await kampf.page.mouse.up()
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele', ziel: (await kampf.maschinen())[2]!.nr }])
    await expect(kampf.page.locator('.k-linie')).toBeHidden()
    await kampf.stimmt()
  })

  test('Loslassen in der Handzone bricht ab, ebenso neben den Maschinen', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'] })
    const { page } = kampf
    const start = await kampf.punkt(1)
    const oben = await kampf.mitte(kampf.gegner(1))
    for (const stelle of [0, 1]) {
      await kampf.zieheVon(stelle, oben, start)
      await page.mouse.up()
      await expect(page.locator('.kampf')).not.toHaveClass(/zieht/)
      await expect(kampf.lesekarte).toBeHidden()
    }
    // Ohne Maschine unter dem Finger: auf Höhe von Ronja
    await kampf.zieheVon(0, { x: 200, y: 540 })
    await page.mouse.up()
    expect(await kampf.befehle()).toEqual([])
    await kampf.stimmt()
  })

  test('eine Karte ohne Ziel folgt dem Finger und wirkt beim Loslassen', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'] })
    await kampf.zieheVon(1, { x: 200, y: 400 })
    await expect(kampf.page.locator('.k-huelle.folgt')).toHaveCount(1)
    await kampf.page.mouse.up()
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele' }])
    await kampf.stimmt()
  })

  test('nicht Bezahlbares ist dunkler und lässt sich weder tippen noch ziehen', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['rempler', 'anlauf', 'schraube'], gegner: ['waschmaschine'], puste: 1 })
    await expect(kampf.karte(0)).toHaveClass(/gesperrt/)
    await expect(kampf.karte(1)).not.toHaveClass(/gesperrt/)
    await expect(kampf.karte(2)).toHaveClass(/gesperrt/)
    await kampf.tippe(0)
    await kampf.tippe(0)
    await expect(kampf.page.locator('.k-meldung')).toHaveText(KAMPF.zuWenigPuste)
    await kampf.zieheVon(0, { x: 200, y: 400 })
    await kampf.page.mouse.up()
    await kampf.tippe(2)
    await kampf.tippe(2)
    await expect(kampf.page.locator('.k-meldung')).toHaveText(KAMPF.unspielbar)
    expect(await kampf.befehle()).toEqual([])
    expect(await kampf.abgelehnt()).toEqual([])
  })

  test('zehn Karten: jede lässt sich wählen und spielen', async ({ kampf }) => {
    await kampf.page.setViewportSize({ width: 360, height: 640 })
    await kampf.oeffne({ hand: Array<string>(10).fill('anlauf'), gegner: ['waschmaschine'] })
    for (let n = 10; n > 0; n--) {
      const stelle = n % 3 === 0 ? 0 : n % 3 === 1 ? n - 1 : Math.floor(n / 2)
      const { nr } = (await kampf.kampf()).hand[stelle]!
      await kampf.tippe(stelle)
      await kampf.tippe(stelle)
      expect((await kampf.befehle()).at(-1)).toEqual({ art: 'spiele', nr })
      await kampf.ruhe()
    }
    await kampf.stimmt()
  })
})

test.describe('Namen in der Hand', () => {
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [430, 932],
  ] as const) {
    const pruefe = async (kampf: Kampfseite, held: (typeof HUNDE)[number], haende: string[][]) => {
      const { page } = kampf
      await page.setViewportSize({ width, height })
      const schlecht: string[] = []
      await jedeHand(kampf, held, haende, async () => {
        schlecht.push(
          ...(await page.locator('.k-hand .karte').evaluateAll((karten) =>
            karten.flatMap((karte) => {
              const name = karte.querySelector('.karte-name')!
              const da = (x: number, y: number) =>
                document.elementFromPoint(x, y)?.closest('.karte') === karte
              const sagt = (was: string) => [`${karten.length} Karten, ${name.textContent}: ${was}`]
              const marke = karte.querySelector('.karte-kosten')?.getBoundingClientRect()
              if (marke && marke.left < 0) return sagt('Kostenmarke abgeschnitten')
              const texte = document.createTreeWalker(name, NodeFilter.SHOW_TEXT)
              const alle: DOMRect[] = []
              while (texte.nextNode()) {
                const text = document.createRange()
                text.selectNodeContents(texte.currentNode)
                alle.push(...text.getClientRects())
              }
              const schild = name.getBoundingClientRect()
              const zeilen = alle.filter((r) => r.width > 1)
              if (karten.length > 5) {
                const r = zeilen[0]!
                return da(r.left + 1, r.top + r.height / 2) && da(r.left + 14, r.top + r.height / 2)
                  ? []
                  : sagt('Anfang verdeckt')
              }
              for (const r of zeilen) {
                const y = r.top + r.height / 2
                if (!da(r.left + 1, y) || !da(r.right - 1, y)) return sagt('verdeckt')
                if (r.top < schild.top - 3 || r.bottom > schild.bottom + 3) return sagt('zu hoch')
              }
              return parseFloat(getComputedStyle(name).fontSize) < 9 ? sagt('zu klein') : []
            }),
          )),
        )
      })
      expect(schlecht).toEqual([])
    }
    test(`${width} breit: Startkarten zu ein bis vier und zehn Karten`, async ({ kampf }) => {
      const start = ['schnapper', 'ducken', 'pirouette', 'anlauf']
      const zehn = jederKarte.slice(0, 10).map((k) => k.id)
      await pruefe(kampf, 'ronja', [start, start.slice(0, 1), start.slice(0, 2), start.slice(0, 3), zehn])
    })
    for (const { wer, held, karten } of KARTENGRUPPEN)
      test(`${width} breit, ${wer}: bei fünf Karten steht jeder Name ganz da`, async ({ kampf }) => {
        const zuFuenft = (ids: string[]) =>
          Array.from({ length: Math.ceil(ids.length / 5) }, (_, i) =>
            Array.from({ length: 5 }, (_, j) => ids[(i * 5 + j) % ids.length]!),
          )
        // Ausgebaut kommt ein Zeichen dazu.
        const ausbaubar = karten.filter((k) => k.art !== 'fluch' && k.art !== 'schrott')
        await pruefe(kampf, held, [
          ...zuFuenft(karten.map((k) => k.id)),
          ...zuFuenft(ausbaubar.map((k) => `${k.id}+`)),
        ])
      })
  }
})

for (const [width, height] of GROESSEN)
  test(`Namen in der Stapelliste sind lesbar und passen, ${width}`, async ({ page, kampf }) => {
    await page.setViewportSize({ width, height })
    const zug = Object.values(KARTEN).flatMap((k) =>
      k.art === 'fluch' || k.art === 'schrott' ? [k.id] : [k.id, `${k.id}+`],
    )
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], zug })
    await page.locator('.k-stapel.zug').tap()
    const namen = page.getByRole('dialog').locator('.karte-name')
    await expect(namen).toHaveCount(zug.length)
    // Beim Aufgehen ist das Fenster skaliert: Dann runden die Masse um Bruchteile daneben.
    await page.locator('.vorhang').evaluate(async (vorhang) => {
      await Promise.all(vorhang.getAnimations({ subtree: true }).map((a) => a.finished))
    })
    const schlecht = await namen.evaluateAll((alle) =>
      alle.flatMap((e) => {
        const text = document.createRange()
        text.selectNodeContents(e)
        const [t, s] = [text.getBoundingClientRect(), e.getBoundingClientRect()]
        // Die Messung rechnet Ober- und Unterlängen über die Zeile hinaus mit.
        const px = parseFloat(getComputedStyle(e).fontSize)
        const passt = t.left >= s.left && t.right <= s.right && t.height <= s.height + px * 0.4
        return passt && px >= 11
          ? []
          : [`${e.textContent} ${px} ${Math.round(t.width)}/${Math.round(s.width)}`]
      }),
    )
    expect(schlecht).toEqual([])
  })

test('ein Fenster, mit der Tastatur geöffnet: Der Titel hat den Fokus, aber keinen Rahmen', async ({
  page,
  kampf,
}) => {
  await kampf.oeffne({ hand: ['schnueffeln', 'schnapper', 'ducken'], gegner: ['waschmaschine'] })
  await page.keyboard.press('1')
  await page.keyboard.press('1')
  const titel = page.getByRole('dialog').getByRole('heading')
  await expect(titel).toBeFocused()
  await expect(titel).toHaveCSS('outline-style', 'none')
})

test.describe('Lesekarte', () => {
  test('ein Satzzeichen bleibt beim Fachwort davor und steht nur einmal da', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['letzteRunde'], gegner: ['waschmaschine'] })
    await kampf.tippe(0)
    const wort = kampf.lesekarte.locator('.beisammen').first()
    await expect(wort).toHaveText('Entladen:')
    await expect(wort.locator('.begriff')).toHaveText('Entladen')
    const zeilen = await wort.evaluate((e) => {
      const r = document.createRange()
      r.selectNodeContents(e.lastChild!)
      const [a, b] = [e.firstElementChild!.getBoundingClientRect(), r.getBoundingClientRect()]
      return { nah: Math.abs(b.left - a.right) < 3, umbruch: getComputedStyle(e).whiteSpace }
    })
    expect(zeilen).toEqual({ nah: true, umbruch: 'nowrap' })
    await expect(kampf.lesekarte).toContainText('Entladen:')
    await expect(kampf.lesekarte).not.toContainText(/Entladen:\s*:/)
  })

  test('ein Tipp auf die Lesekarte ist der zweite Tipp', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    await kampf.tippe(1)
    const { nr } = (await kampf.kampf()).hand[1]!
    const p = await kampf.mitte(kampf.lesekarte.locator('.karte-bild'))
    await kampf.page.touchscreen.tap(p.x, p.y)
    expect(await kampf.befehle()).toEqual([{ art: 'spiele', nr }])
    await kampf.stimmt()
  })

  test('Fachwörter haben 44 Pixel Tipphöhe, und ein Tipp am Rand davon spielt nicht', async ({ kampf }) => {
    const { page } = kampf
    await page.setViewportSize({ width: 360, height: 640 })
    await kampf.oeffne({
      hand: ['deckenburg', 'rufYuki', 'imVorbeirennen'],
      gegner: ['waschmaschine'],
      puste: 9,
    })
    for (let i = 0; i < 3; i++) {
      await kampf.tippe(i)
      for (const wort of await kampf.lesekarte.locator('button.begriff').all()) {
        const hoehe = await wort.evaluate((e) => parseFloat(getComputedStyle(e, '::after').height))
        expect(hoehe).toBeGreaterThanOrEqual(44)
        const r = await kasten(wort)
        // Mitte trifft das Wort selbst, 20 Pixel daneben immer noch ein Fachwort.
        for (const y of [0, -20, 20]) {
          const trifft = await page.evaluate(
            ([x, y]) => document.elementFromPoint(x!, y!)?.closest('button.begriff')?.textContent ?? null,
            [r.x + r.width / 2, r.y + r.height / 2 + y],
          )
          if (y === 0) expect(trifft).toBe(await wort.textContent())
          else expect(trifft).not.toBeNull()
        }
      }
    }
    const letztes = kampf.lesekarte.locator('button.begriff').last()
    const r = await kasten(letztes)
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2 + 19)
    await expect(page.locator('.karte-erklaerung')).toBeVisible()
    expect(await kampf.befehle()).toEqual([])
  })

  for (const [width, height] of GROESSEN) {
    test(`${width}x${height}: gross genug, verdeckt weder Absichten noch Finger`, async ({ kampf }) => {
      const { page } = kampf
      await page.setViewportSize({ width, height })
      for (const m of [
        { gegner: ['toaster', 'toaster', 'drohne', 'toaster'], hand: ZEHN },
        { gegner: ['waschmaschine', 'mikrowelle'], hand: FUENF },
        { gegner: ['kehrmaschine'], hand: ['deckenburg'], art: 'boss' as const, akt: 2 },
      ]) {
        await page.evaluate(() => sessionStorage.clear()).catch(() => {})
        await kampf.oeffne(m)
        const feld = await kasten(page.locator('.kampf'))
        for (const stelle of new Set([0, Math.floor(m.hand.length / 2), m.hand.length - 1])) {
          const finger = await kampf.punkt(stelle)
          await page.mouse.move(finger.x, finger.y)
          await page.mouse.down()
          const k = await kasten(kampf.lesekarte)
          expect(k.width).toBeGreaterThanOrEqual(220)
          expect(k.height).toBeGreaterThanOrEqual(300)
          expect(k.x).toBeGreaterThanOrEqual(feld.x)
          expect(k.x + k.width).toBeLessThanOrEqual(feld.x + feld.width)
          expect(finger.y).toBeGreaterThan(k.y + k.height)
          for (const a of await page.locator('.absicht:visible, .g-tafel .balken:visible').all()) {
            expect(schneidet(k, await kasten(a))).toBe(false)
          }
          const plus = page.locator('.schutz-plus:visible')
          for (const a of [page.locator('.k-puste'), kampf.zugEnde, ...(await plus.all())]) {
            expect(schneidet(k, await kasten(a))).toBe(false)
          }
          // Text ganz sichtbar und mindestens 16 Pixel gross
          const text = await kampf.lesekarte.locator('.karte-text').evaluate((e) => ({
            schrift: parseFloat(getComputedStyle(e).fontSize),
            zuHoch: e.scrollHeight - e.clientHeight,
            zuBreit: e.scrollWidth - e.clientWidth,
          }))
          expect(text.schrift).toBeGreaterThanOrEqual(16)
          expect(text.zuHoch).toBeLessThanOrEqual(0)
          expect(text.zuBreit).toBeLessThanOrEqual(0)
          await page.mouse.up()
        }
      }
      expect(await kampf.befehle()).toEqual([])
    })
  }

  for (const { wer, held, karten } of KARTENGRUPPEN)
    test(`jeder echte Kartentext passt auf 360x640 ganz auf die Karte, ${wer}`, async ({ kampf }) => {
      const { page } = kampf
      await page.setViewportSize({ width: 360, height: 640 })
      const alle = karten.flatMap((k) => [k.id, `${k.id}+`])
      const haende = Array.from({ length: Math.ceil(alle.length / 10) }, (_, i) =>
        alle.slice(i * 10, i * 10 + 10),
      )
      const zuLang: string[] = []
      let gelesen = 0
      await jedeHand(kampf, held, haende, async (hand) => {
        for (const [n, id] of hand.entries()) {
          await page.keyboard.press(String((n + 1) % 10))
          await expect(kampf.lesekarte).toHaveAttribute('data-karte', id.replace('+', ''))
          const [hoch, breit] = await kampf.lesekarte.evaluate((e) => {
            const text = e.querySelector('.karte-text')!
            const name = e.querySelector('.karte-name')!
            return [
              text.scrollHeight - text.clientHeight,
              Math.max(text.scrollWidth - text.clientWidth, name.scrollWidth - name.clientWidth),
            ] as const
          })
          if (hoch > 0 || breit > 0) zuLang.push(`${id}: ${hoch} zu hoch, ${breit} zu breit`)
          gelesen++
          await page.keyboard.press('Escape')
        }
      })
      expect(zuLang).toEqual([])
      expect(gelesen).toBe(2 * karten.length)
    })

  test('ein Tipp auf ein Fachwort erklärt es, ohne zu spielen', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    await kampf.tippe(1)
    await kampf.lesekarte.locator('button.begriff').first().click()
    await expect(kampf.page.locator('.karte-erklaerung')).toBeVisible()
    await kampf.page.locator('.karte-erklaerung').click()
    await expect(kampf.page.locator('.karte-erklaerung')).toBeHidden()
    await expect(kampf.lesekarte).toBeVisible()
    expect(await kampf.befehle()).toEqual([])
  })
})

test.describe('Vorschau und Anzeigen', () => {
  test('der Balken zeigt den Verlust, der dann wirklich kommt', async ({ kampf }) => {
    await kampf.oeffne({
      hand: ['schnapper'],
      gegner: ['waschmaschine', 'toaster'],
      zustaende: { biss: 2 },
      maschinen: [{ schutz: 3, zustaende: { markiert: 1 } }, { kraft: 5 }],
    })
    const [erste] = await kampf.maschinen()
    await kampf.tippe(0)
    const danach = await versprochen(kampf.gegner(0))
    expect(danach).toBeLessThan(erste!.kraft)
    await expect(kampf.gegner(1).locator('.balken-text')).toHaveText(KAMPF.ko)
    await kampf.zieheVon(0, await kampf.mitte(kampf.gegner(0)))
    // Jetzt steht ein Ziel fest: Die andere Maschine zeigt wieder ihre Kraft.
    await expect(kampf.gegner(1).locator('.balken-text')).toHaveText(/^5\//)
    await kampf.page.mouse.up()
    expect((await kampf.maschinen())[0]!.kraft).toBe(danach)
    await kampf.stimmt()
  })

  for (const [width, height] of GROESSEN) {
    test(`${width}x${height}: der kommende Schutz bleibt neben der Lesekarte sichtbar`, async ({ kampf }) => {
      await kampf.page.setViewportSize({ width, height })
      await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'] })
      await kampf.tippe(0)
      const plus = kampf.page.locator('.schutz-plus')
      await expect(plus).toHaveText(/^\+\d+$/)
      const r = await kasten(plus)
      expect(schneidet(r, await kasten(kampf.lesekarte))).toBe(false)
      expect(schneidet(r, await kasten(kampf.page.locator('.k-puste')))).toBe(false)
      const vorher = (await kampf.kampf()).schutz
      const n = Number((await plus.textContent())!.slice(1))
      await kampf.tippe(0)
      expect((await kampf.kampf()).schutz).toBe(vorher + n)
    })
  }

  test('die Absicht nennt den Schaden der Simulation', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine', 'tumbler'], zustaende: { markiert: 2 } })
    for (const [i, [, schaden]] of (await kampf.absichten()).entries()) {
      const zahl = kampf.gegner(i).locator('.absicht b')
      if (schaden === null) await expect(zahl).toHaveCount(0)
      else await expect(zahl).toHaveText(new RegExp(`(^|×)${schaden}$`))
    }
  })

  test('veränderte Zahlen tragen Farbe und Pfeil', async ({ kampf }) => {
    await kampf.oeffne({
      hand: ['schnapper', 'ducken'],
      gegner: ['waschmaschine'],
      zustaende: { biss: 2, zerzaust: 1 },
    })
    await expect(kampf.karte(0).locator('.karte-haupt .besser')).toBeVisible()
    await expect(kampf.karte(1).locator('.karte-haupt .schlechter')).toBeVisible()
    const pfeil = await kampf
      .karte(0)
      .locator('.karte-haupt .besser')
      .evaluate((e) => getComputedStyle(e, '::after').clipPath)
    expect(pfeil).toContain('polygon')
  })

  test('«Zug beenden» leuchtet erst, wenn nichts mehr spielbar ist', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['schnapper', 'schraube'], gegner: ['waschmaschine'], puste: 1 })
    await expect(kampf.zugEnde).not.toHaveClass(/haupt/)
    await kampf.tippe(0)
    await kampf.tippe(0)
    await expect(kampf.zugEnde).toHaveClass(/haupt/)
  })

  test('Maschine antippen zeigt Absicht und Zustände im Klartext', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine'], maschinen: [{ zustaende: { matt: 2 } }] })
    await kampf.gegner(0).click()
    const fenster = kampf.page.getByRole('dialog')
    await expect(fenster).toContainText('Matt 2')
    await expect(fenster).toContainText(KAMPF.hatVor)
    await kampf.page.keyboard.press('Escape')
    await expect(fenster).toBeHidden()
    expect(await kampf.befehle()).toEqual([])
  })

  test('Stapel und Deck lassen sich ansehen, ohne die Reihenfolge zu verraten', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['ducken'], zug: ['schnapper', 'ducken', 'anlauf'], ablage: ['pirouette'] })
    const { page } = kampf
    const dialog = page.getByRole('dialog')
    for (const [knopf, n] of [
      ['.k-stapel.zug', 3],
      ['.k-stapel.ablage', 1],
    ] as const) {
      await page.locator(knopf).click()
      await expect(dialog.locator('.karte')).toHaveCount(n)
      await dialog.getByRole('button', { name: KAMPF.schliessen }).click()
    }
    await page.locator('.k-stapel.zug').click()
    expect(
      await dialog.locator('.karte').evaluateAll((a) => a.map((e) => (e as HTMLElement).dataset.karte)),
    ).toEqual(['anlauf', 'ducken', 'schnapper'])
    await dialog.locator('.karte').first().click()
    await expect(page.locator('.nur-karte .karte.gross')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.nur-karte')).toHaveCount(0)
    await expect(dialog).toHaveCount(1)
  })

  test('Leckerli: ansehen, essen, wegwerfen', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['waschmaschine'], leckerli: ['kauknochen', 'knallerbse'] })
    const { page } = kampf
    const schutz = (await kampf.kampf()).schutz
    await page.locator('.fach').nth(0).click()
    expect(await kampf.befehle()).toEqual([])
    await page.getByRole('button', { name: KAMPF.essen, exact: true }).click()
    expect((await kampf.kampf()).schutz).toBeGreaterThan(schutz)
    await kampf.ruhe()
    await page.locator('.fach').nth(1).click()
    await page.getByRole('button', { name: KAMPF.wegwerfen }).click()
    expect(await kampf.befehle()).toEqual([
      { art: 'leckerli', platz: 0 },
      { art: 'leckerliWeg', platz: 1 },
    ])
    await expect(page.locator('.fach.voll')).toHaveCount(0)
  })
})

test.describe('Schnelles Tippen (Review Focus 2)', () => {
  test('ein Schlag auf eine inzwischen ausgefallene Maschine geschieht nicht', async ({ kampf }) => {
    await kampf.oeffne({
      hand: ['anlauf', 'schnapper', 'schnapper', 'schnapper'],
      gegner: ['toaster', 'waschmaschine'],
      maschinen: [{ kraft: 4 }],
    })
    const { page } = kampf
    const ziel = await kampf.mitte(kampf.gegner(0).locator('.absicht'))
    const [tot, lebt] = await kampf.maschinen()
    await kampf.tippe(3)
    await page.touchscreen.tap(ziel.x, ziel.y)
    // Die Anzeige führt den ersten Schlag noch vor.
    expect((await kampf.maschinen())[0]!.kraft).toBe(0)
    await kampf.tippe(2)
    await page.touchscreen.tap(ziel.x, ziel.y)
    await page.touchscreen.tap(ziel.x, ziel.y)
    const befehle = await kampf.befehle()
    expect(befehle.filter((b) => b.art === 'spiele' && b.ziel === tot!.nr)).toHaveLength(1)
    expect(await kampf.abgelehnt()).toEqual([])
    expect((await kampf.maschinen())[1]!.kraft).toBe(lebt!.kraft)
    await page.keyboard.press('Escape')
    await kampf.stimmt()
  })

  test('sofort nacheinander gespielte Karten wirken alle, jede einmal', async ({ kampf }) => {
    await kampf.oeffne({ hand: Array<string>(8).fill('anlauf'), gegner: ['toaster', 'toaster'], schwung: 0 })
    // Ohne jede Pause, auch zwischen zwei Bildern: getippt wird dorthin, wo die Karte hinwill.
    await kampf.page.evaluate(() => {
      const { setPointerCapture } = Element.prototype
      Element.prototype.setPointerCapture = () => {}
      const hand = document.querySelector('.k-hand')!
      const feld = document.querySelector('.kampf')!.getBoundingClientRect()
      for (let tipp = 0; tipp < 16; tipp++) {
        const huelle = hand.querySelector<HTMLElement>('.k-huelle')!
        const [x, y] = huelle.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number)
        const o = {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
          clientX: feld.x + x! + 8,
          clientY: feld.y + y! + 70,
        }
        huelle.firstElementChild!.dispatchEvent(new PointerEvent('pointerdown', o))
        hand.dispatchEvent(new PointerEvent('pointerup', o))
      }
      Element.prototype.setPointerCapture = setPointerCapture
    })
    const befehle = await kampf.befehle()
    expect(befehle).toHaveLength(8)
    expect(new Set(befehle.map((b) => (b.art === 'spiele' ? b.nr : 0))).size).toBe(8)
    expect(await kampf.abgelehnt()).toEqual([])
    await kampf.stimmt()
  })

  test('Trommeln auf «Zug beenden» beendet genau einen Zug', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'toaster'] })
    const p = await kampf.mitte(kampf.zugEnde)
    for (let i = 0; i < 5; i++) await kampf.page.touchscreen.tap(p.x, p.y)
    expect(await kampf.befehle()).toEqual([{ art: 'zugEnde' }])
    await kampf.stimmt()
  })

  test('ein Tipp während die Maschinen handeln springt nur vor', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine', 'toaster'] })
    await kampf.zugEnde.click()
    await expect(kampf.page.locator('.kampf')).toHaveAttribute('data-spielt', 'gegner')
    const p = await kampf.mitte(kampf.gegner(1))
    await kampf.page.touchscreen.tap(p.x, p.y)
    await expect(kampf.page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein', { timeout: 200 })
    await expect(kampf.page.getByRole('dialog')).toHaveCount(0)
    expect((await kampf.kampf()).runde).toBe(2)
    await kampf.stimmt()
  })

  test('wildes Tippen über mehrere Züge: nichts Doppeltes, die Anzeige holt ein', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine', 'drohne'], kraft: 72, schnell: true })
    const { page } = kampf
    const ende = await kampf.mitte(kampf.zugEnde)
    // Fester Zufall, damit ein Fehler wiederkehrt
    let s = 7
    const zufall = () => (s = (s * 48271) % 2147483647) / 2147483647
    for (let i = 0; i < 160 && (await kampf.beendet()) === 0; i++) {
      const wurf = zufall()
      const zu = page.locator('.vorhang .kreuz')
      if (await zu.count()) await zu.first().click()
      const n = (await kampf.kampf())?.hand.length ?? 0
      if (wurf < 0.55 && n) {
        const r = await kampf
          .karte(Math.floor(zufall() * n))
          .boundingBox({ timeout: 200 })
          .catch(() => null)
        if (!r) continue
        await page.touchscreen.tap(r.x + 14, r.y + 50)
        if (zufall() < 0.7) await page.touchscreen.tap(r.x + 14, r.y + 50)
      } else if (wurf < 0.9) await page.touchscreen.tap(40 + zufall() * 310, 215)
      else await page.touchscreen.tap(ende.x, ende.y)
    }
    const befehle = await kampf.befehle()
    expect(befehle.length).toBeGreaterThan(8)
    expect(await kampf.abgelehnt()).toEqual([])
    if ((await kampf.beendet()) === 0) {
      const zu = page.locator('.vorhang .kreuz')
      if (await zu.count()) await zu.first().click()
      // Eine gewählte Karte zeigt ihre Vorschau auf den Balken statt des Standes.
      await page.keyboard.press('Escape')
      await kampf.stimmt()
    }
  })

  test('Sieg wird genau einmal gemeldet, auch beim Weitertippen', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['schnapper', 'schnapper'], gegner: ['toaster'], maschinen: [{ kraft: 3 }] })
    const p = await kampf.punkt(1)
    for (let i = 0; i < 8; i++) await kampf.page.touchscreen.tap(p.x, p.y)
    await expect.poll(kampf.beendet).toBe(1)
    await kampf.page.waitForTimeout(900)
    expect(await kampf.beendet()).toBe(1)
    expect(await kampf.befehle()).toHaveLength(1)
  })

  test('Niederlage: Ronja legt sich hin, dann ist Schluss', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['schraube'], gegner: ['toaster', 'toaster'], kraft: 1, schutz: 0 })
    await kampf.zugEnde.click()
    await expect(kampf.page.locator('.k-meldung')).toHaveText(KAMPF.verloren)
    // Oben steht dieselbe Kraft wie auf dem Balken.
    await expect(kampf.page.getByLabel(KAMPF.kraft(0, 72), { exact: true })).toBeVisible()
    await expect.poll(kampf.beendet).toBe(1)
  })
})

test.describe('Offene Wahl und Neuladen', () => {
  test('Schnüffeln: wählen, Kampf ansehen, neu laden, bestätigen', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['schnueffeln', 'schnapper', 'ducken', 'anlauf'], gegner: ['waschmaschine'] })
    const { page } = kampf
    await kampf.tippe(0)
    await kampf.tippe(0)
    const dialog = page.getByRole('dialog', { name: KAMPF.wahl.abwerfen(1) })
    await expect(dialog).toBeVisible()
    const vorher = await kampf.kampf()
    expect(vorher.wahl).not.toBeNull()
    const bestaetige = dialog.getByRole('button', { name: KAMPF.wahlKnopf.abwerfen })
    await expect(bestaetige).toBeDisabled()
    // Escape lässt eine Pflichtwahl nicht verschwinden.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: KAMPF.kampfAnsehen }).click()
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: KAMPF.zurAuswahl }).click()

    await page.reload()
    await expect(dialog).toBeVisible()
    expect(await kampf.kampf()).toEqual(vorher)
    const { nr } = vorher.hand[1]!
    await dialog.locator(`[data-nr="${nr}"]`).click()
    await expect(dialog.locator('.wahltext')).not.toHaveText(KAMPF.wahlLesen)
    await bestaetige.click()
    expect(await kampf.befehle()).toEqual([{ art: 'waehle', nrn: [nr] }])
    await expect(dialog).toHaveCount(0)
    await kampf.stimmt()
  })

  test('Neuladen mitten in der Vorführung zeigt den echten Stand', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine'] })
    await kampf.zugEnde.click()
    const vorher = await kampf.kampf()
    await kampf.page.reload()
    expect(await kampf.kampf()).toEqual(vorher)
    await kampf.stimmt()
  })
})

test.describe('Tastatur und Vorlesen', () => {
  test('Zahlen, Pfeile, Enter, E und Escape', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'] })
    const { keyboard } = kampf.page
    const [, zweite] = await kampf.maschinen()
    await keyboard.press('1')
    await expect(kampf.lesekarte).toBeVisible()
    await keyboard.press('Escape')
    await expect(kampf.lesekarte).toBeHidden()
    await keyboard.press('1')
    await keyboard.press('ArrowRight')
    await keyboard.press('ArrowRight')
    await expect(kampf.gegner(1)).toHaveClass(/ziel/)
    expect(await kampf.befehle()).toEqual([])
    await keyboard.press('Enter')
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele', ziel: zweite!.nr }])
    // Die neue erste Karte ist Ducken: Sie braucht kein Ziel.
    await keyboard.press('1')
    await keyboard.press('1')
    expect(await kampf.befehle()).toHaveLength(2)
    await kampf.ruhe()
    await keyboard.press('e')
    expect((await kampf.befehle()).at(-1)).toEqual({ art: 'zugEnde' })
    await kampf.stimmt()
  })

  test('0 meint die zehnte Karte', async ({ kampf }) => {
    await kampf.oeffne({ hand: ZEHN, gegner: ['waschmaschine'] })
    await kampf.page.keyboard.press('0')
    await expect(kampf.lesekarte).toHaveAttribute('data-karte', ZEHN[9]!)
  })

  test('Karten sind Knöpfe und lassen sich auch ohne Finger auslösen', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    await kampf.karte(1).focus()
    await kampf.page.keyboard.press('Enter')
    await expect(kampf.lesekarte).toHaveAttribute('data-karte', 'ducken')
    expect(await kampf.befehle()).toEqual([])
    await kampf.page.keyboard.press('Enter')
    expect(await kampf.befehle()).toHaveLength(1)
  })
})

test.describe('Einführung', () => {
  test('führt Schritt für Schritt, je höchstens zwölf Wörter', async ({ kampf }) => {
    const alle = Object.keys(KAMPF.hinweise) as (keyof typeof KAMPF.hinweise)[]
    expect(alle).toEqual(['ziel', 'absicht', 'lesen', 'spielen', 'puste', 'schutz', 'zugEnde'])
    for (const t of Object.values(KAMPF.hinweise)) expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(12)
    for (const t of Object.values(KAMPF.tipps)) expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(20)
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], hinweise: true })
    const hinweis = kampf.page.locator('.k-hinweis')
    const weiter = hinweis.getByRole('button', { name: KAMPF.hinweisWeiter })
    for (const [i, h] of alle.entries()) {
      await expect(hinweis).toContainText(KAMPF.hinweise[h])
      await expect(hinweis.locator('small')).toHaveText(`${i + 1}/${alle.length}`)
      if (h === 'lesen' || h === 'spielen') await kampf.tippe(0)
      else if (h !== 'zugEnde') await weiter.click()
      // Solange die Karte offen ist, steht der nächste Schritt über den Maschinen und verdeckt sie nicht.
      if (h === 'lesen') {
        await expect(kampf.lesekarte).toBeVisible()
        await expect(hinweis).toBeHidden()
        await expect(kampf.page.locator('.k-leitsatz')).toHaveText(KAMPF.hinweise.spielen)
      }
      if (h === 'lesen') {
        // Schritt 4 geschieht auf der offenen Karte.
        await kampf.tippe(0)
        await kampf.ruhe()
        break
      }
    }
    for (const h of ['puste', 'schutz'] as const) {
      await expect(hinweis).toContainText(KAMPF.hinweise[h])
      await weiter.click()
    }
    await expect(hinweis).toContainText(KAMPF.hinweise.zugEnde)
    await expect(kampf.zugEnde).toHaveClass(/gemeint/)
    await kampf.zugEnde.click()
    await expect(hinweis).toHaveCount(0)
    expect(await kampf.hinweiseErledigt()).toBe(1)
  })

  test('jeder Hinweis behält seine Nummer, auch wenn ein späterer schon erledigt ist', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], hinweise: true })
    const nummer = kampf.page.locator('.k-hinweis small')
    await expect(nummer).toHaveText('1/7')
    await kampf.zugEnde.click()
    await kampf.ruhe()
    await expect(kampf.page.locator('.k-hinweis')).toContainText(KAMPF.hinweise.ziel)
    await expect(nummer).toHaveText('1/7')
  })

  test('verdeckt weder die offene Karte noch die Ziele', async ({ kampf }) => {
    await kampf.page.setViewportSize({ width: 360, height: 640 })
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'], hinweise: true })
    const hinweis = kampf.page.locator('.k-hinweis')
    await expect(hinweis).toContainText(KAMPF.hinweise.ziel)
    await kampf.tippe(0)
    await expect(kampf.lesekarte).toBeVisible()
    await expect(hinweis).toBeHidden()
    const p = await kampf.mitte(kampf.gegner(1).locator('.balken'))
    await kampf.page.touchscreen.tap(p.x, p.y)
    expect((await kampf.befehle()).map((b) => b.art)).toEqual(['spiele'])
    await expect(hinweis).toContainText(KAMPF.hinweise.ziel)
    await expect(hinweis).toBeVisible()
  })

  test('mit dem ersten Sieg ist sie vorbei, nach einer Niederlage kommt sie wieder', async ({ kampf }) => {
    await kampf.oeffne({
      hand: ['schnapper'],
      gegner: ['toaster'],
      maschinen: [{ kraft: 3 }],
      hinweise: true,
    })
    await kampf.tippe(0)
    await kampf.tippe(0)
    await expect.poll(kampf.beendet).toBe(1)
    expect(await kampf.hinweiseErledigt()).toBe(1)
    await kampf.page.evaluate(() => sessionStorage.clear())
    await kampf.oeffne({
      hand: ['schraube'],
      gegner: ['toaster', 'toaster'],
      kraft: 1,
      schutz: 0,
      hinweise: true,
    })
    await kampf.zugEnde.click()
    await expect.poll(kampf.beendet).toBe(1)
    expect(await kampf.hinweiseErledigt()).toBe(0)
  })

  test('lässt sich überspringen', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['waschmaschine'], hinweise: true })
    await kampf.page.getByRole('button', { name: KAMPF.hinweisWeg }).click()
    await expect(kampf.page.locator('.k-hinweis')).toHaveCount(0)
    expect(await kampf.hinweiseErledigt()).toBe(1)
    expect(await kampf.befehle()).toEqual([])
  })
})

/** Zeichnet ab jetzt jede Bewegung aus dem Code auf: Klasse des Ziels, Bilder, Dauer samt Warten. */
const zeichneAuf = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { bewegungen: Bewegt[] }
    w.bewegungen = []
    const { animate } = Element.prototype
    Element.prototype.animate = function (bilder, o) {
      const { duration, delay } = o as { duration: number; delay?: number }
      const held = this.closest('.k-held') ? 'held ' : ''
      w.bewegungen.push({
        wer: held + this.className,
        bilder: JSON.stringify(bilder),
        ms: duration + (delay ?? 0),
      })
      return animate.call(this, bilder, o)
    }
  })
interface Bewegt {
  wer: string
  bilder: string
  ms: number
}
const aufgezeichnet = (page: Page) =>
  page.evaluate(() => (window as unknown as { bewegungen: Bewegt[] }).bewegungen)

test.describe('Masse und Bewegung', () => {
  for (const [name, m] of Object.entries({
    'Pirouette auf vier': { hand: ['pirouette'], gegner: Array<string>(4).fill('toaster'), schwung: 3 },
    'Pirouette, alle fallen aus': {
      hand: ['pirouette', 'ducken'],
      gegner: Array<string>(4).fill('toaster'),
      schwung: 10,
    },
    'Ruf: Hera': { hand: ['rufHera'], gegner: ['toaster', 'waschmaschine', 'toaster'] },
    'Ruf: Yuki auf vier': { hand: ['rufYuki'], gegner: Array<string>(4).fill('waschmaschine') },
    'Wirbelwind mit zehn Treffern': {
      hand: ['wirbelwind'],
      gegner: ['waschmaschine', 'waschmaschine'],
      schwung: 10,
    },
    Doppelschnapper: { hand: ['doppelschnapper'], gegner: ['waschmaschine'] },
  })) {
    test(`${name}: die ganze Karte dauert höchstens 900 ms, eine Pirouette springt nicht nach`, async ({
      kampf,
    }) => {
      const { page } = kampf
      const dauer = async (schnell: boolean) => {
        await page.evaluate(() => sessionStorage.clear()).catch(() => {})
        await kampf.oeffne({ ...m, schnell })
        await zeichneAuf(page)
        await kampf.tippe(0)
        const p = await kampf.punkt(0)
        await page.evaluate(() => {
          const w = window as unknown as { dauer: number | null }
          w.dauer = null
          document.addEventListener(
            'pointerup',
            () => {
              const von = performance.now()
              const schau = () => {
                const laeuft = [...document.querySelectorAll('.stand')].some((e) =>
                  e.getAnimations().some((a) => !('animationName' in a) && a.playState === 'running'),
                )
                const { spielt } = document.querySelector<HTMLElement>('.kampf')!.dataset
                if (laeuft || spielt !== 'nein') requestAnimationFrame(schau)
                else w.dauer = performance.now() - von
              }
              requestAnimationFrame(schau)
            },
            { once: true },
          )
        })
        await page.touchscreen.tap(p.x, p.y)
        let ms: number | null = null
        await expect
          .poll(
            async () =>
              (ms = await page.evaluate(() => (window as unknown as { dauer: number | null }).dauer)),
          )
          .not.toBeNull()
        expect(await kampf.befehle()).toHaveLength(1)
        if ((await kampf.ereignisse()).some((e) => e.art === 'entladen')) {
          // Der Freudensprung nach dem Sieg gehört nicht zur Karte.
          const held = (await aufgezeichnet(page)).filter(
            (b) => b.wer.startsWith('held ') && !b.bilder.includes('-18px'),
          )
          expect(held).toHaveLength(1)
        }
        // Der Sieg danach hat seine eigene Pause.
        const sieg = (await kampf.ereignisse()).some((e) => e.art === 'kampfEnde')
        return ms! - (sieg ? (schnell ? 350 : 700) : 0)
      }
      expect(await dauer(false)).toBeLessThanOrEqual(900)
      expect(await dauer(true)).toBeLessThanOrEqual(470)
    })
  }

  test('der Schnellmodus halbiert jede Bewegung', async ({ kampf }) => {
    const { page } = kampf
    const spiele = async (schnell: boolean) => {
      await page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'], schwung: 2, puste: 9, schnell })
      await zeichneAuf(page)
      for (const taste of ['3', '3', '2', '2', '1', 'ArrowRight', 'ArrowRight', 'Enter', 'e']) {
        await page.keyboard.press(taste)
        await kampf.ruhe()
      }
      await page.locator('.k-stapel.zug').click()
      const fenster = await page
        .locator('.vorhang')
        .evaluate((e) =>
          [e, e.firstElementChild!].map((x) => parseFloat(getComputedStyle(x).animationDuration) * 1000),
        )
      const je: Record<string, number[]> = { fenster }
      for (const b of await aufgezeichnet(page)) (je[b.wer] ??= []).push(b.ms)
      for (const wer of ['.k-huelle', '.fuell', '.spur', '.absicht']) {
        je[wer] = await page
          .locator(wer)
          .first()
          .evaluate((e) => {
            const s = getComputedStyle(e)
            return [(parseFloat(s.transitionDuration) + parseFloat(s.transitionDelay)) * 1000]
          })
      }
      return je
    }
    const normal = await spiele(false)
    const schnell = await spiele(true)
    expect(Object.keys(normal).some((k) => k.startsWith('schwebt'))).toBe(true)
    expect(Object.keys(schnell)).toEqual(Object.keys(normal))
    for (const [wer, zeiten] of Object.entries(normal)) {
      expect(
        schnell[wer]!.map((ms) => Math.round(ms * 2)),
        wer,
      ).toEqual(zeiten.map(Math.round))
    }
  })

  test('ein Tipp spult auch die schwebenden Zahlen vor', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['toaster', 'waschmaschine', 'toaster'], schutz: 0 })
    await kampf.zugEnde.click()
    await expect(kampf.page.locator('.schwebt').first()).toBeVisible()
    await kampf.page.touchscreen.tap(200, 330)
    await expect(kampf.page.locator('.schwebt')).toHaveCount(0, { timeout: 150 })
  })

  test('weniger Bewegung und Tempo gelten sofort, auch mitten im Kampf', async ({ kampf }) => {
    const { page } = kampf
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'] })
    const feld = page.locator('.kampf')
    await expect(feld).not.toHaveClass(/ruhig/)
    // Wie ein Schalter in den Einstellungen: ein Knopf ändert das Objekt.
    await page.evaluate(() => {
      const k = document.createElement('button')
      k.id = 'schalter'
      k.textContent = 'x'
      k.onclick = () => Object.assign(window.muster.einstellungen, { wenigerBewegung: 'an', schnell: true })
      document.body.append(k)
      k.click()
    })
    await expect(feld).toHaveClass(/ruhig/, { timeout: 200 })
    expect(await feld.evaluate((e) => e.style.getPropertyValue('--tempo'))).toBe('0.5')
    await page.evaluate(() => {
      window.muster.einstellungen.wenigerBewegung = 'system'
      document.getElementById('schalter')!.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await expect(feld).not.toHaveClass(/ruhig/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(feld).toHaveClass(/ruhig/)
  })

  test('schliesse räumt Schirm, Fenster und ihre Tasten weg', async ({ kampf }) => {
    const { page } = kampf
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], zug: ['anlauf'] })
    await page.locator('.k-stapel.zug').click()
    await page.getByRole('dialog').locator('.karte').click()
    await expect(page.getByRole('dialog')).toHaveCount(2)
    const verschluckt = await page.evaluate(() => {
      window.muster.schliesse()
      let kam = false
      document.body.addEventListener('keydown', () => (kam = true), { once: true })
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return !kam
    })
    expect(verschluckt).toBe(false)
    await expect(page.locator('.kampf, .vorhang')).toHaveCount(0)
  })

  for (const [width, height] of GROESSEN) {
    test(`${width}x${height}: Tippflächen mindestens 44, nichts ausserhalb`, async ({ kampf }) => {
      const { page } = kampf
      await page.setViewportSize({ width, height })
      await kampf.oeffne({
        hand: FUENF,
        verbraucht: ['anlauf'],
        gegner: ['toaster', 'toaster', 'toaster', 'toaster'],
        leckerli: ['kauknochen'],
      })
      const feld = await kasten(page.locator('.kampf'))
      expect(feld.width).toBeLessThanOrEqual(520)
      for (const k of await page.locator('.kampf button:visible:not(.karte)').all()) {
        const r = await kasten(k)
        expect(
          Math.min(r.width, r.height),
          (await k.getAttribute('aria-label')) ?? '',
        ).toBeGreaterThanOrEqual(44)
        expect(r.x).toBeGreaterThanOrEqual(feld.x)
        expect(r.x + r.width).toBeLessThanOrEqual(feld.x + feld.width + 0.5)
        expect(r.y + r.height).toBeLessThanOrEqual(feld.height)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    })
  }

  test('ein Angriff dauert höchstens 450 ms, im Schnellmodus halb so lang', async ({ kampf }) => {
    const { page } = kampf
    const laengste = async (schnell: boolean) => {
      await page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await kampf.oeffne({ hand: ['pirouette', 'schnapper'], gegner: ['waschmaschine'], schwung: 4, schnell })
      let ms = 0
      for (let i = 0; i < 2; i++) {
        await kampf.tippe(0)
        await kampf.tippe(0)
        for (let j = 0; j < 4; j++) {
          ms = Math.max(
            ms,
            await page.evaluate(() =>
              Math.max(
                0,
                ...document
                  .getAnimations()
                  .filter(
                    (a) =>
                      (a.effect as KeyframeEffect).target?.classList.contains('stand') &&
                      !('animationName' in a),
                  )
                  .map((a) => Number(a.effect!.getTiming().duration)),
              ),
            ),
          )
          await page.waitForTimeout(50)
        }
        await kampf.ruhe()
      }
      return ms
    }
    const normal = await laengste(false)
    expect(normal).toBeGreaterThan(200)
    expect(normal).toBeLessThanOrEqual(450)
    expect(await laengste(true)).toBeLessThanOrEqual(225)
  })

  test('bewegt wird nur mit transform und opacity', async ({ kampf }) => {
    const { page } = kampf
    await kampf.oeffne({ hand: FUENF, gegner: ['toaster', 'waschmaschine'], schwung: 5 })
    await page.evaluate(() => {
      const w = window as unknown as { felder: Set<string> }
      w.felder = new Set()
      const sammle = () => {
        for (const a of document.getAnimations()) {
          for (const b of (a.effect as KeyframeEffect).getKeyframes()) {
            for (const k of Object.keys(b)) w.felder.add(k)
          }
        }
        requestAnimationFrame(sammle)
      }
      sammle()
    })
    await kampf.tippe(2)
    await kampf.tippe(2)
    await kampf.ruhe()
    await kampf.zugEnde.click()
    await kampf.ruhe()
    const felder = await page.evaluate(() => [...(window as unknown as { felder: Set<string> }).felder])
    const erlaubt = ['transform', 'opacity', 'offset', 'computedOffset', 'easing', 'composite']
    expect(felder.filter((f) => !erlaubt.includes(f))).toEqual([])
    expect(felder).toContain('transform')
  })

  for (const wie of ['normal', 'system', 'einstellung'] as const) {
    const ruhig = wie !== 'normal'
    test(`${ruhig ? `weniger Bewegung über ${wie}: kein` : 'normal: mit'} Wackeln, Blitz und Atmen`, async ({
      kampf,
    }) => {
      const { page } = kampf
      if (wie === 'system') await page.emulateMedia({ reducedMotion: 'reduce' })
      await kampf.oeffne({
        hand: ['schnapper', 'schnapper', 'rempler'],
        gegner: ['waschmaschine'],
        puste: 2,
        // Der erste Schlag prallt ab und lässt die Maschine wackeln, der zweite trifft und blitzt.
        maschinen: [{ schutz: 6 }],
        ...(wie === 'einstellung' ? { wenigerBewegung: 'an' as const } : {}),
      })
      await zeichneAuf(page)
      const endlos = await page.evaluate(
        () =>
          document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
            .length,
      )
      expect(endlos > 0).toBe(!ruhig)
      for (let i = 0; i < 2; i++) {
        await kampf.tippe(0)
        await kampf.tippe(0)
        await kampf.ruhe()
      }
      // Ohne Puste wackelt die Karte in der Hand.
      await kampf.tippe(0)
      await kampf.tippe(0)
      const alle = await aufgezeichnet(page)
      const wackelt = alle.filter((b) => /^\[\{"transform":"translateX/.test(b.bilder))
      const blitzt = alle.filter((b) => !b.bilder.includes('transform'))
      expect(wackelt.some((b) => b.wer === 'stand')).toBe(!ruhig)
      expect(wackelt.some((b) => b.wer.startsWith('karte'))).toBe(!ruhig)
      expect(blitzt.length > 0).toBe(!ruhig)
      expect(alle.length).toBeGreaterThan(3)
    })
  }
})

test.describe('Erklärungen bei Bedarf', () => {
  test('eine je Runde, das Dringendste zuerst, jede nur einmal', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine', 'waschmaschine'], kraft: 72, tipps: true })
    const tipp = kampf.page.locator('.k-hinweis')
    await expect(tipp).toContainText(KAMPF.tipps.droht)
    await tipp.getByRole('button', { name: KAMPF.tippVerstanden }).click()
    await expect(tipp).toHaveCount(0)
    await kampf.zugEnde.click()
    await kampf.ruhe()
    await expect(tipp).toContainText(KAMPF.tipps.mehrere)
    // Wer weiterspielt, statt zu bestätigen, hat sie auch gesehen.
    await kampf.zugEnde.click()
    await kampf.ruhe()
    expect(await kampf.page.evaluate(() => window.muster.tipps.slice(0, 2))).toEqual(['droht', 'mehrere'])
    expect(await kampf.befehle()).toHaveLength(2)
  })

  test('«Keine Hinweise» schaltet alles ab, auch die Einführung', async ({ kampf }) => {
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], tipps: true })
    await kampf.page.getByRole('button', { name: KAMPF.tippAus }).click()
    await expect(kampf.page.locator('.k-hinweis')).toHaveCount(0)
    expect(await kampf.page.evaluate(() => window.muster.tippsAn)).toBe(false)
    await kampf.zugEnde.click()
    await kampf.ruhe()
    await expect(kampf.page.locator('.k-hinweis')).toHaveCount(0)
  })

  test('andere Hunde stellen zuerst ihre Eigenheit vor', async ({ kampf }) => {
    await kampf.oeffne({ held: 'gaius', gegner: ['waschmaschine'], tipps: true })
    await expect(kampf.page.locator('[data-tipp=hund-gaius]')).toContainText('Rempler')
  })
})

test.describe('Was das Zugende kostet', () => {
  test('die Zahl über «Zug beenden» ist genau der Verlust', async ({ kampf }) => {
    for (const schutz of [0, 5, 60]) {
      await kampf.page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await kampf.oeffne({ hand: ['oelfleck'], gegner: ['waschmaschine', 'toaster'], kraft: 60, schutz })
      const droht = kampf.page.locator('.k-droht')
      const n = (await droht.isVisible()) ? Number((await droht.innerText()).replace('−', '')) : 0
      await kampf.zugEnde.click()
      await kampf.ruhe()
      expect(60 - (await kampf.page.evaluate(() => window.muster.lauf.kraft)), `Schutz ${schutz}`).toBe(n)
      if (schutz === 0) expect(n).toBeGreaterThan(0)
    }
  })

  test('eine gewählte Schutzkarte macht sie kleiner, tödlich warnt sie', async ({ kampf }) => {
    await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], kraft: 6, schutz: 0 })
    const droht = kampf.page.locator('.k-droht')
    await expect(droht).toHaveClass(/toedlich/)
    // 5 Schutz reichen gegen fünf Treffer zu 3 nicht: Die Warnung bleibt.
    await kampf.tippe(0)
    await expect(droht).toHaveClass(/toedlich/)
    // Ohne Puste hilft die Karte nicht.
    await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], kraft: 60, schutz: 0, puste: 0 })
    const ohne = await droht.innerText()
    await kampf.tippe(0)
    await expect(droht).toHaveText(ohne)
    await kampf.oeffne({ hand: ['ducken'], gegner: ['waschmaschine'], kraft: 60, schutz: 0 })
    const vorher = Number((await droht.innerText()).replace('−', ''))
    await kampf.tippe(0)
    await expect(droht).toHaveText(`−${vorher - 5}`)
  })
})
