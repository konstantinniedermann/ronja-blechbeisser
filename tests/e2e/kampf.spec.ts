// Der Kampfschirm mit der echten Simulation, auf der Musterseite mit fester Hand.
import type { Locator } from '@playwright/test'
import { KARTEN } from '../../src/daten/index.ts'
import { KAMPF } from '../../src/ui/texte.ts'
import { expect, test } from './muster.ts'

const FUENF = ['schnapper', 'ducken', 'pirouette', 'rempler', 'anlauf']
const ZEHN = [...FUENF, 'wadenbeisser', 'deckenburg', 'schnueffeln', 'doppelschnapper', 'rufHera']
const GROESSEN = [
  [360, 640],
  [390, 844],
  [430, 932],
  [1280, 800],
] as const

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

test.describe('Spielen', () => {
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
    await expect(kampf.page.locator('.k-meldung')).toHaveText(KAMPF.zielNoetig)
    // Die Lesekarte ist noch offen, die Tafel über der Maschine bleibt trotzdem antippbar.
    const p = await kampf.mitte(kampf.gegner(1).locator('.absicht'))
    await kampf.page.touchscreen.tap(p.x, p.y)
    const [, zweite] = await kampf.maschinen()
    expect(await kampf.befehle()).toMatchObject([{ art: 'spiele', ziel: zweite!.nr }])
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

test.describe('Lesekarte', () => {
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
          for (const a of [page.locator('.k-puste'), kampf.zugEnde]) {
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

  test('jeder echte Kartentext passt auf 360x640 ganz auf die Karte', async ({ kampf }) => {
    test.setTimeout(120_000)
    const { page } = kampf
    await page.setViewportSize({ width: 360, height: 640 })
    const alle = Object.keys(KARTEN).flatMap((id) => [id, `${id}+`])
    const zuLang: string[] = []
    for (let i = 0; i < alle.length; i += 10) {
      const hand = alle.slice(i, i + 10)
      await page.evaluate(() => sessionStorage.clear()).catch(() => {})
      await kampf.oeffne({ hand, gegner: ['waschmaschine'] })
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
        await page.keyboard.press('Escape')
      }
    }
    expect(zuLang).toEqual([])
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
      else await page.touchscreen.tap(355, 585)
    }
    const befehle = await kampf.befehle()
    expect(befehle.length).toBeGreaterThan(8)
    expect(await kampf.abgelehnt()).toEqual([])
    if ((await kampf.beendet()) === 0) {
      const zu = page.locator('.vorhang .kreuz')
      if (await zu.count()) await zu.first().click()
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
  test('fünf Hinweise, je höchstens zehn Wörter', async ({ kampf }) => {
    const texte = Object.values(KAMPF.hinweise)
    expect(texte).toHaveLength(5)
    for (const t of texte) expect(t.split(/\s+/).length).toBeLessThanOrEqual(10)
    await kampf.oeffne({ hand: FUENF, gegner: ['waschmaschine'], hinweise: true })
    const hinweis = kampf.page.locator('.k-hinweis')
    await expect(hinweis).toContainText(KAMPF.hinweise.lesen)
    await kampf.tippe(0)
    await expect(hinweis).toContainText(KAMPF.hinweise.spielen)
    await kampf.tippe(0)
    for (const h of ['absicht', 'schutz', 'zugEnde'] as const) {
      await expect(hinweis).toContainText(KAMPF.hinweise[h])
      if (h !== 'zugEnde') await hinweis.getByRole('button', { name: KAMPF.hinweisWeiter }).click()
    }
    await kampf.zugEnde.click()
    await expect(hinweis).toHaveCount(0)
    expect(await kampf.hinweiseErledigt()).toBe(1)
  })

  test('lässt sich überspringen', async ({ kampf }) => {
    await kampf.oeffne({ gegner: ['waschmaschine'], hinweise: true })
    await kampf.page.getByRole('button', { name: KAMPF.hinweisWeg }).click()
    await expect(kampf.page.locator('.k-hinweis')).toHaveCount(0)
    expect(await kampf.hinweiseErledigt()).toBe(1)
    expect(await kampf.befehle()).toEqual([])
  })
})

test.describe('Masse und Bewegung', () => {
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

  for (const wie of ['system', 'einstellung'] as const) {
    test(`weniger Bewegung über ${wie}: kein Wackeln, kein Blitz, kein Atmen`, async ({ kampf }) => {
      const { page } = kampf
      if (wie === 'system') await page.emulateMedia({ reducedMotion: 'reduce' })
      await kampf.oeffne({
        hand: ['schnapper'],
        gegner: ['waschmaschine'],
        ...(wie === 'einstellung' ? { wenigerBewegung: 'an' as const } : {}),
      })
      await expect(page.locator('.kampf')).toHaveClass(/ruhig/)
      expect(
        await page.evaluate(
          () =>
            document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
              .length,
        ),
      ).toBe(0)
      await kampf.tippe(0)
      await kampf.tippe(0)
      await kampf.stimmt()
    })
  }
})
