// Der echte Kampf im Ablauf des Spiels: Wiederaufnahme, Einführung, Menü, Ton, Übergänge, Aufräumen, ein ganzer Lauf.
import type { Page } from '@playwright/test'
import { KARTEN } from '../../src/daten/index.ts'
import { erlaubtKampf } from '../../src/sim/kampf.ts'
import { tu } from '../../src/sim/lauf.ts'
import { gebietVon } from '../../src/sim/orte.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { EINSTELLUNGEN, ENDE, KAMPF, KOPF, LOHN, MENUE, TITEL } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { AUCH_LIVE, nurLokalAusser } from './fremd.ts'
import { gespeichert, kampfschritt, kampfseite, schwaeche, spieleKampf } from './kampfhilfe.ts'
import { an, fenster, knopf, lauf, spieleLauf, tippe, titel, verliere } from './schirmhilfe.ts'

// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, info) => test.skip(...nurLokalAusser(info)))
test.use({ viewport: { width: 360, height: 640 } })

const nichtNeu = (page: Page) =>
  page.addInitScript(() => {
    // Eine leere Seite hat keinen Speicher.
    if (location.protocol === 'about:') return
    const k = 'ronja-blechbeisser:test:fortschritt'
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"v":1,"einfuehrung":true}')
  })

/** Legt eine Karte in die Hand, die eine Wahl öffnet, und gibt ihre Stelle zurück. */
async function mitWahlkarte(page: Page): Promise<number> {
  const l = (await lauf(page))!
  const c = l.kampf!.hand[0]!
  for (const d of Object.values(KARTEN).filter((k) => k.held === 'ronja' && k.kosten !== null)) {
    Object.assign(c, { id: d.id, plus: false })
    const b = erlaubtKampf(l).find((x) => x.art === 'spiele' && x.nr === c.nr)
    if (!b || !tu(l, b).lauf.kampf?.wahl) continue
    await page.evaluate((neu) => window.__blech!.setze(neu), l)
    return 0
  }
  throw new Error('Keine Karte öffnet eine Wahl')
}
const spieleStelle = async (page: Page, stelle: number) => {
  const s = kampfseite(page)
  await s.ruhe()
  await s.tippe(stelle)
  await s.tippe(stelle)
}
/** Was der Schirm zeigt, stimmt mit dem Lauf überein. */
async function zeigtKampf(page: Page, l: Lauf): Promise<void> {
  const k = l.kampf!
  await expect(page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein')
  const hand = page.locator('.k-hand .karte')
  await expect(hand).toHaveCount(k.hand.length)
  expect(await hand.evaluateAll((e) => e.map((x) => Number((x as HTMLElement).dataset.nr)))).toEqual(
    k.hand.map((c) => c.nr),
  )
  await expect(page.locator('.k-puste b')).toHaveText(String(k.puste))
}

test(
  'mitten im Kampf neu geladen: gleiche Hand, gleiche Maschinen, es geht weiter',
  AUCH_LIVE,
  async ({ page, konsole }) => {
    void konsole
    test.setTimeout(90_000)
    await nichtNeu(page)
    await an(page, 'kampf')
    await kampfschritt(page)
    const vorher = (await lauf(page))!
    expect(vorher.kampf!.gespieltImKampf).toBe(1)
    await page.reload()
    expect(await lauf(page)).toEqual(vorher)
    await zeigtKampf(page, vorher)
    // Auch im Zug der Maschinen: Gespeichert ist schon, was danach gilt.
    await page.waitForTimeout(460)
    await kampfseite(page).zugEnde.tap()
    await expect.poll(async () => (await lauf(page))!.kampf!.runde).toBe(2)
    await page.reload()
    await zeigtKampf(page, (await lauf(page))!)
    await kampfschritt(page)
  },
)

test('mit offener Wahl neu geladen: Die Wahl ist wieder da und lässt sich treffen', async ({
  page,
  konsole,
}) => {
  void konsole
  await nichtNeu(page)
  await an(page, 'kampf')
  await spieleStelle(page, await mitWahlkarte(page))
  await expect(page.getByRole('dialog')).toHaveCount(1)
  const vorher = await lauf(page)
  expect(vorher!.kampf!.wahl).not.toBeNull()
  expect(await gespeichert(page)).toEqual(vorher)
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  expect(await lauf(page)).toEqual(vorher)
  // «Zurück» schliesst die Wahl nicht, führt aber ins Menü und wieder zurück.
  await page.goBack()
  await expect(page.getByRole('dialog', { name: MENUE.titel })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await kampfschritt(page)
  expect((await lauf(page))!.kampf!.wahl).toBeNull()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Einführung: im ersten Kampf, auch nach dem Neuladen, danach nie mehr', async ({ page, konsole }) => {
  void konsole
  const hinweis = page.locator('.k-hinweis[data-hinweis]')
  await an(page, 'kampf')
  await expect(hinweis).toContainText(KAMPF.hinweise.ziel)
  await page.reload()
  await expect(hinweis).toContainText(KAMPF.hinweise.ziel)
  await tippe(knopf(page, KAMPF.hinweisWeg))
  await expect(hinweis).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.k-hand .karte').first()).toBeVisible()
  await expect(hinweis).toHaveCount(0)
  await an(page, 'hart')
  await expect(page.locator('.kampf')).toBeVisible()
  await expect(hinweis).toHaveCount(0)
})

test('Menü im Kampf: Schalter wirken sofort, Tasten bleiben im Menü, zum Titel und zurück, aufgeben', async ({
  page,
  konsole,
}) => {
  void konsole
  test.setTimeout(90_000)
  await nichtNeu(page)
  await an(page, 'kampf')
  await kampfseite(page).ruhe()
  const vorher = await lauf(page)
  await tippe(knopf(page, KOPF.menue))
  await expect(page.getByRole('dialog', { name: MENUE.titel })).toBeVisible()
  for (const t of ['1', '1', 'e']) await page.keyboard.press(t)
  expect(await lauf(page)).toEqual(vorher)
  await tippe(fenster(page).locator('[data-schalter=schnell]'))
  await expect(page.locator('.kampf')).toHaveCSS('--tempo', '0.5')
  await tippe(knopf(page, MENUE.weiter))
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await tippe(knopf(page, KOPF.menue))
  await tippe(knopf(page, MENUE.zumTitel))
  await expect(titel(page)).toContainText(TITEL.name)
  await expect(page.locator('.kampf')).toHaveCount(0)
  await page.keyboard.press('e')
  await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
  await expect(page.locator('.kampf')).toBeVisible()
  expect(await lauf(page)).toEqual(vorher)

  await tippe(knopf(page, KOPF.menue))
  await tippe(knopf(page, MENUE.aufgeben))
  await tippe(fenster(page).getByRole('button', { name: MENUE.frageJa, exact: true }))
  await expect(titel(page)).toHaveText(ENDE.aufgegeben)
  await expect(page.locator('.kampf')).toHaveCount(0)
})

test('«Zurück» während der Niederlage zeigt das Schlussbild, statt es zu überspringen', async ({
  page,
  konsole,
}) => {
  void konsole
  await nichtNeu(page)
  await an(page, 'kampf')
  await page.evaluate(() => {
    const b = window.__blech!
    const l = b.lauf()!
    l.relikte = []
    l.kraft = 1
    for (const g of l.kampf!.gegner) g.zustaende = {}
    b.setze(l)
  })
  // So lange die Züge beenden, bis eine Maschine trifft.
  const s = kampfseite(page)
  for (let i = 0; i < 6 && (await lauf(page))!.phase === 'kampf'; i++) {
    await s.ruhe()
    await page.waitForTimeout(460)
    const vorher = await lauf(page)
    await s.zugEnde.tap()
    await expect.poll(() => lauf(page)).not.toEqual(vorher)
  }
  expect((await lauf(page))!.phase).toBe('niederlage')
  await expect(page.locator('.kampf')).toBeVisible()
  await page.goBack()
  await expect(titel(page)).toHaveText(ENDE.schlaf)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Ton: Geräusche im Kampf, eigene Musik für Boss und Akt, Schalter', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(90_000)
  await nichtNeu(page)
  await page.addInitScript(() => {
    const w = window as unknown as { __klaenge: number; __stuecke: string[] }
    w.__klaenge = 0
    w.__stuecke = []
    // Jedes Geräusch braucht einen Oszillator oder Rauschen aus einem Puffer.
    for (const was of ['createOscillator', 'createBufferSource'] as const) {
      const echt = AudioContext.prototype[was] as () => AudioNode
      Object.defineProperty(AudioContext.prototype, was, {
        value(this: AudioContext) {
          w.__klaenge++
          return echt.call(this)
        },
      })
    }
    const hole = window.fetch.bind(window)
    window.fetch = (was, o) => {
      const stueck = /musik\/(\w+)/.exec(was instanceof Request ? was.url : String(was))?.[1]
      if (stueck) w.__stuecke.push(stueck)
      return hole(was, o)
    }
  })
  const zahl = () => page.evaluate(() => (window as unknown as { __klaenge: number }).__klaenge)
  const stuecke = () => page.evaluate(() => (window as unknown as { __stuecke: string[] }).__stuecke)
  await an(page, 'boss')
  await expect.poll(stuecke).toEqual(expect.arrayContaining(['garten', 'boss']))
  await kampfseite(page).ruhe()
  await page.waitForTimeout(600)
  const vorher = await zahl()
  await kampfschritt(page)
  await expect.poll(zahl).toBeGreaterThan(vorher)
  expect(await stuecke()).not.toContain('dorf')
  // Zweiter Akt: neue Musik, sobald der Bosslohn genommen oder liegen gelassen ist.
  await schwaeche(page)
  await spieleKampf(page)
  await expect(titel(page)).toBeVisible()
  await tippe(page.locator('.fuss [data-weiter]'))
  await tippe(fenster(page).getByRole('button', { name: LOHN.frageJa }))
  await expect(page.locator('.aktbild')).toBeVisible()
  await expect.poll(stuecke).toContain('dorf')

  // Über eine leere Seite, sonst gälte es als Neuladen und bliebe im Lauf.
  await page.goto('about:blank')
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.einstellungen))
  await tippe(page.locator('[data-schalter=klaenge]'))
  await tippe(page.locator('[data-schalter=musik]'))
  await expect(titel(page)).toHaveText(EINSTELLUNGEN.titel)
  await an(page, 'kampf')
  await kampfseite(page).ruhe()
  const still = await zahl()
  await kampfschritt(page)
  await kampfseite(page).ruhe()
  // Beim Aufwecken spielt der Ton eine stumme Quelle, sonst nichts.
  expect((await zahl()) - still).toBeLessThanOrEqual(2)
  expect(await stuecke()).toEqual([])
})

test('nach dem letzten Schlag: Trommeln und Ziehen nehmen nichts vom Lohn', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(120_000)
  await nichtNeu(page)
  // Der Lohn wartet auf Bilder: So lange steht noch der Kampf da.
  const letzterSchlag = async () => {
    await an(page, 'kampf')
    await schwaeche(page)
    await kampfseite(page).ruhe()
    while ((await lauf(page))!.phase === 'kampf') await kampfschritt(page)
  }
  // Wo der erste Posten liegen wird
  await letzterSchlag()
  await expect(titel(page)).toHaveText(LOHN.titel)
  const r = (await page.locator('main .liste button:enabled').first().boundingBox())!
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2]
  const unberuehrt = async () => {
    await expect(titel(page)).toHaveText(LOHN.titel)
    await page.waitForTimeout(500)
    const l = (await lauf(page))!
    expect(l.phase).toBe('lohn')
    expect(l.lohn!.posten.every((p) => p !== null)).toBe(true)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }

  await letzterSchlag()
  for (let i = 0; i < 12; i++) {
    await page.touchscreen.tap(x, y)
    await page.waitForTimeout(110)
  }
  await unberuehrt()

  // Der Finger liegt schon auf, wenn der Lohn erscheint.
  await letzterSchlag()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await expect(titel(page)).toHaveText(LOHN.titel)
  await page.mouse.up()
  await unberuehrt()

  // Eine Karte ziehen, während der Lohn auf seine Bilder wartet
  await letzterSchlag()
  await page.mouse.move(180, 600)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 6 })
  await page.mouse.up()
  await unberuehrt()
})

/** Tippt im Takt auf wechselnde Stellen. Gibt die längste Pause zwischen zwei Tipps zurück, gemessen auf der Seite. */
async function tippeReihum(page: Page, orte: { x: number; y: number }[], takt: number): Promise<number> {
  await page.evaluate(() => {
    const w = window as unknown as { __tipps?: number[] }
    if (!w.__tipps) addEventListener('pointerdown', () => w.__tipps!.push(performance.now()), true)
    w.__tipps = []
  })
  // Nach der Uhr, nicht nach jedem Tipp: Sonst kommt die Dauer des Tippens zur Pause dazu.
  const beginn = Date.now()
  for (const [i, { x, y }] of orte.entries()) {
    await page.waitForTimeout(Math.max(0, beginn + i * takt - Date.now()))
    await page.touchscreen.tap(x, y)
  }
  return page.evaluate(() => {
    const zeiten = (window as unknown as { __tipps: number[] }).__tipps
    return Math.max(...zeiten.slice(1).map((z, i) => z - zeiten[i]!))
  })
}
/** Unterkanten aller Handkarten und beide Stapel, jede Stelle doppelt: So tippt, wer zügig weiterspielt. */
const spielstellen = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.k-hand .karte'), ...document.querySelectorAll('.k-stapel:not([hidden])')]
      .map((e) => {
        const r = e.getBoundingClientRect()
        const karte = e.matches('.karte')
        return {
          x: karte ? r.x + 14 : r.x + r.width / 2,
          y: Math.min(innerHeight - 4, karte ? r.bottom - 6 : r.y + r.height / 2),
        }
      })
      .flatMap((o) => [o, o]),
  )
/** Führt `versuch` aus, bis der Rechner den Takt halten konnte: Eine lange Pause gibt den Schirm zu Recht frei. */
async function imTakt(versuch: () => Promise<number>): Promise<void> {
  for (let i = 0; i < 10; i++) if ((await versuch()) < 340) return
  throw new Error('Der Rechner ist zu langsam für diesen Takt')
}
/** Eine Karte, die den Kampf sofort gewinnt, liegt in der Hand; Stelle dieser Karte. */
async function vorDemSieg(page: Page): Promise<number> {
  await an(page, 'kampf')
  const l = (await lauf(page))!
  l.kampf!.gegner.forEach((g, i) => Object.assign(g, { kraft: i ? 0 : 1, schutz: 0, zustaende: {} }))
  const ziel = l.kampf!.gegner[0]!.nr
  const stelle = l.kampf!.hand.findIndex((c) =>
    [{ ziel }, {}].some((z) => tu(l, { art: 'spiele', nr: c.nr, ...z }).lauf.phase === 'lohn'),
  )
  expect(stelle).toBeGreaterThanOrEqual(0)
  await page.evaluate((neu) => window.__blech!.setze(neu), l)
  await page.waitForTimeout(400)
  await kampfseite(page).ruhe()
  return stelle
}
async function siegschlag(page: Page): Promise<void> {
  const { x, y } = await kampfseite(page).punkt(await vorDemSieg(page))
  await page.touchscreen.tap(x, y)
  await page.touchscreen.tap(x, y)
}

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [430, 932],
] as const)
  test(`zügig weitergetippt nach Sieg und Niederlage: nichts geht verloren, ${width}`, async ({
    page,
    konsole,
  }) => {
    void konsole
    test.setTimeout(240_000)
    page.setDefaultTimeout(20_000)
    await page.setViewportSize({ width, height })
    await nichtNeu(page)
    for (const takt of [80, 150, 220, 300])
      await test.step(`Takt ${takt}`, () =>
        imTakt(async () => {
          const { x, y } = await kampfseite(page).punkt(await vorDemSieg(page))
          const orte = await spielstellen(page)
          const pause = await tippeReihum(page, [{ x, y }, { x, y }, ...orte], takt)
          if (pause >= 340) return pause
          await expect(titel(page)).toHaveText(LOHN.titel)
          await page.waitForTimeout(500)
          const l = (await lauf(page))!
          expect(l.phase).toBe('lohn')
          expect(l.lohn!.posten.every((p) => p !== null)).toBe(true)
          await expect(page.getByRole('dialog')).toHaveCount(0)
          return pause
        }))

    await test.step('Niederlage', () =>
      imTakt(async () => {
        await an(page, 'kampf')
        const l = (await lauf(page))!
        // Der Zug, nach dem Ronja einschläft
        Object.assign(l, { kraft: 1, relikte: [] })
        Object.assign(l.kampf!, { schutz: 0, zustaende: {} })
        const zuEnde = (x: Lauf) => tu(x, { art: 'zugEnde' }).lauf
        let vorher = l
        for (let i = 0; i < 8 && zuEnde(vorher).phase === 'kampf'; i++) vorher = zuEnde(vorher)
        expect(zuEnde(vorher).phase).toBe('niederlage')
        await page.evaluate((neu) => window.__blech!.setze(neu), vorher)
        await page.waitForTimeout(400)
        await kampfseite(page).ruhe()
        const orte = await spielstellen(page)
        await kampfseite(page).zugEnde.tap()
        const pause = await tippeReihum(page, orte, 150)
        if (pause >= 340) return pause
        await expect(titel(page)).toHaveText(ENDE.schlaf)
        await expect(page.getByRole('dialog')).toHaveCount(0)
        return pause
      }))
  })

test('nach dem Sieg wirkt auch die Tastatur erst nach der Sperre, ein ruhiger Tipp dann sofort', async ({
  page,
  konsole,
}) => {
  void konsole
  await nichtNeu(page)
  await siegschlag(page)
  // Sobald der Knopf da ist, drückt ihn jemand mit der Tastatur; so nah am Wechsel, wie es nur geht.
  await page.evaluate(
    () =>
      new Promise<void>((ok) => {
        const druecke = () => {
          const k = document.querySelector<HTMLElement>('main .fuss [data-weiter]')
          if (!k) return void requestAnimationFrame(druecke)
          k.click()
          ok()
        }
        druecke()
      }),
  )
  await expect(titel(page)).toHaveText(LOHN.titel)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.waitForTimeout(1000)
  const r = (await page.locator('main .fuss [data-weiter]').boundingBox())!
  await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
  await expect(page.getByRole('dialog', { name: LOHN.frage })).toBeVisible()
})

test('fehlende Bilder: Ronja ohne kaputtes Symbol, der Menüknopf bleibt erkennbar', async ({ page }) => {
  await nichtNeu(page)
  await page.route(/ronja_ruhe|symbole\/menue/, (r) => r.abort())
  await an(page, 'kampf')
  const ronja = page.locator('.k-held .stand img[src*=ronja_ruhe]')
  await expect(ronja).toHaveClass(/fehlt/)
  await expect(ronja).toHaveCSS('visibility', 'hidden')
  const menue = page.locator('.k-kopf').getByRole('button', { name: KOPF.menue })
  await expect(menue.locator('.ersatz')).toBeVisible()
  await tippe(menue)
  await expect(page.getByRole('dialog', { name: MENUE.titel })).toBeVisible()
})

test('ein doppelter Tipp auf den Weg spielt im Kampf darunter keine Karte', async ({ page, konsole }) => {
  void konsole
  await nichtNeu(page)
  await an(page, 'kampf')
  const p = await kampfseite(page).punkt(2)
  await page.evaluate(() => {
    const b = window.__blech!
    b.neu({ seed: 'ORTE1' })
    const l = b.lauf()!
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
    b.setze(l)
  })
  await tippe(page.locator('.aktbild .knopf'))
  const ort = page.locator('[data-lage=moeglich]').first()
  await expect(ort).toBeVisible()
  // Den Ort dorthin rücken, wo im Kampf eine Karte liegt
  await ort.evaluate((e, ziel) => {
    const r = e.getBoundingClientRect()
    e.style.translate = `${ziel.x - r.x - r.width / 2}px ${ziel.y - r.y - r.height / 2}px`
    e.style.zIndex = '99'
  }, p)
  await page.waitForTimeout(400)
  for (let i = 0; i < 6; i++) {
    await page.touchscreen.tap(p.x, p.y)
    await page.waitForTimeout(90)
  }
  await expect(page.locator('.kampf')).toBeVisible()
  await page.waitForTimeout(500)
  expect((await lauf(page))!.kampf!.gespieltImKampf).toBe(0)
  await expect(page.locator('.k-hand .karte[aria-pressed=true]')).toHaveCount(0)
})

test('nach dem Kampf bleiben keine Lauscher, Uhren und Bewegungen zurück', async ({ page, konsole }) => {
  void konsole
  test.setTimeout(120_000)
  await nichtNeu(page)
  await page.addInitScript(() => {
    const w = window as unknown as { __lauscher: string[]; __bilder: number }
    w.__lauscher = []
    w.__bilder = 0
    const nr = new WeakMap<object, number>()
    let n = 0
    const kennung = (ziel: EventTarget, art: string, f: unknown, o: unknown) => {
      if (f && typeof f === 'object' && !nr.has(f)) nr.set(f, ++n)
      if (typeof f === 'function' && !nr.has(f)) nr.set(f, ++n)
      const fang = typeof o === 'object' && o ? Boolean((o as AddEventListenerOptions).capture) : Boolean(o)
      const wo = ziel === document ? 'document' : ziel === window ? 'window' : 'media'
      return `${wo} ${art} ${fang} ${nr.get(f as object)}`
    }
    const gilt = (z: unknown) =>
      z === document || z === window || z === undefined || z === null || z instanceof MediaQueryList
    const { addEventListener: dazu, removeEventListener: weg } = EventTarget.prototype
    EventTarget.prototype.addEventListener = function (art: string, f: never, o: never) {
      const ziel = (this ?? window) as EventTarget
      if (gilt(this)) {
        const k = kennung(ziel, art, f, o)
        if (!w.__lauscher.includes(k)) w.__lauscher.push(k)
      }
      return dazu.call(ziel, art, f, o)
    }
    EventTarget.prototype.removeEventListener = function (art: string, f: never, o: never) {
      const ziel = (this ?? window) as EventTarget
      if (gilt(this)) w.__lauscher = w.__lauscher.filter((k) => k !== kennung(ziel, art, f, o))
      return weg.call(ziel, art, f, o)
    }
    const bild = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => {
      w.__bilder++
      return bild(f)
    }
  })
  const stand = () =>
    page.evaluate(() => {
      const w = window as unknown as { __lauscher: string[]; __bilder: number }
      // Playwright hängt beim Tippen eigene Lauscher ans Fenster, alle mit derselben Funktion.
      const fremd = w.__lauscher
        .filter((k) => /touchcancel|playwright/.test(k))
        .map((k) => k.slice(k.lastIndexOf(' ')))
      const lauscher = w.__lauscher.filter((k) => !fremd.some((f) => k.endsWith(f))).sort()
      return { lauscher, bilder: w.__bilder }
    })
  const ruhig = async () => {
    await page.waitForTimeout(1500)
    const a = await stand()
    await page.waitForTimeout(500)
    const b = await stand()
    expect(b.bilder - a.bilder).toBe(0)
    expect(
      await page.evaluate(
        () =>
          document.getAnimations().filter((x) => !(x.effect as KeyframeEffect | null)?.target?.isConnected)
            .length,
      ),
    ).toBe(0)
    return b.lauscher
  }
  await an(page, 'kiste')
  const vorher = await ruhig()
  /** Im selben Dokument in einen Kampf, ohne neu zu laden */
  const inDenKampf = async () => {
    await page.evaluate(() => {
      const b = window.__blech!
      b.neu({ seed: 'ORTE1' })
      const l = b.lauf()!
      for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
      b.setze(l)
    })
    await tippe(page.locator('.aktbild .knopf'))
    await tippe(page.locator('[data-lage=moeglich]').first())
    await expect(page.locator('.kampf')).toBeVisible()
  }
  // Der Kampf hört wirklich zu, sonst prüfte der Vergleich nichts.
  await inDenKampf()
  expect((await stand()).lauscher.length).toBeGreaterThan(vorher.length)
  await schwaeche(page)
  await spieleKampf(page)
  await expect(titel(page)).toHaveText(LOHN.titel)
  expect(await ruhig()).toEqual(vorher)
  // Auch mitten aus der Bewegung und mit offenem Fenster verlassen
  await inDenKampf()
  await kampfschritt(page)
  await page.locator('.k-stapel.zug').tap()
  await verliere(page)
  await expect(titel(page)).toHaveText(ENDE.schlaf)
  expect(await ruhig()).toEqual(vorher)
})

test(
  'ein ganzer Lauf vom Titel bis zum Sieg mit echten Kämpfen, nur über Tippen und Ziehen',
  AUCH_LIVE,
  async ({ page, konsole }) => {
    void konsole
    test.setTimeout(1_500_000)
    page.setDefaultTimeout(20_000)
    const fehlt: string[] = []
    page.on('response', (r) => {
      if (r.status() >= 400) fehlt.push(`${r.status()} ${r.url()}`)
    })
    // Immer derselbe Lauf, und zwar einer mit Reserve: Auch wer immer nur angreift, behält über die Hälfte der Kraft.
    await page.addInitScript(() => (Math.random = () => 0.45))
    await page.goto('./?test')
    await tippe(knopf(page, TITEL.einstellungen))
    await tippe(page.locator('[data-schalter=schnell]'))
    await page.goBack()
    await tippe(knopf(page, TITEL.neu))
    await tippe(page.locator('.fuss .haupt'))
    await expect(page.locator('.aktbild')).toBeVisible()
    // Die einzige Hilfe: genug Kraft, damit Ronja sicher durchhält.
    await page.evaluate(() => {
      const b = window.__blech!
      b.setze({ ...b.lauf()!, kraft: 500, maxKraft: 500 })
    })
    expect(await lauf(page)).toMatchObject({ held: 'ronja', stufe: 0, eigenerSeed: false })
    const bosse: string[] = []
    const gebiete = new Set<string>()
    let kaempfe = 0
    const besucht = await spieleLauf(page, async () => {
      const l = (await lauf(page))!
      const { gruppe, art } = l.kampf!
      gebiete.add(gebietVon(l))
      kaempfe++
      if (art === 'boss') bosse.push(gruppe)
      expect(await spieleKampf(page, true)).toBeGreaterThan(0)
      expect((await lauf(page))!.phase).not.toBe('niederlage')
    })
    expect(new Set(bosse).size).toBe(3)
    expect(kaempfe).toBeGreaterThanOrEqual(6)
    for (const was of ['akt1', 'akt2', 'akt3', 'kampf', 'boss']) expect([...besucht]).toContain(was)
    // Beim ersten Mal sind es die gewohnten Gebiete; die neuen kommen in laeufe.spec.ts vor.
    expect([...gebiete]).toEqual(['garten', 'dorf', 'werk'])
    expect(await lauf(page)).toMatchObject({ phase: 'sieg', zaehler: { bosse: 3 } })
    const { helden } = await page.evaluate(
      () => JSON.parse(localStorage.getItem('ronja-blechbeisser:test:fortschritt')!) as { helden: object },
    )
    expect(helden).toMatchObject({ ronja: { laeufe: 1, siege: 1, gewonnen: 0 } })
    expect(fehlt).toEqual([])
  },
)
