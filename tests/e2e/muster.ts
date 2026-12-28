// Kämpfe mit fester Hand auf der Musterseite (tests/muster). Jeder Arbeiter liefert sie auf einem eigenen, freien Port aus.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'
import { expect, test as basis, type CDPSession, type Locator, type Page } from '@playwright/test'
import type { Befehl, Ereignis, Gegner, Kampf } from '../../src/sim/typen.ts'
import type { Muster } from '../muster/lauf.ts'
import type { Musterfenster } from '../muster/muster.ts'
import { lausche } from './ablage.ts'

const ORDNER = 'test-results/muster'
const ARTEN: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
}

interface Punkt {
  x: number
  y: number
}

/** Handgriffe auf dem Kampfschirm */
export class Kampfseite {
  constructor(
    readonly page: Page,
    private readonly url: string,
  ) {}

  async oeffne(m: Muster = {}): Promise<void> {
    await this.page.goto(`${this.url}?m=${encodeURIComponent(JSON.stringify(m))}`)
    await this.steht()
  }
  /** Zeigt nach `oeffne` einen anderen Kampf auf derselben Seite. Viel schneller als neu laden. */
  async wechsle(m: Muster): Promise<void> {
    await this.page.evaluate((neu) => window.muster.zeige(neu), m)
    await this.steht()
  }
  /** Spult den Einstieg vor, sonst wartet jeder Aufbau 0,7 s auf die Balken. Am Ende steht dasselbe da. */
  private async steht(): Promise<void> {
    await this.page.evaluate(async () => {
      // Ohne Bild rechnet die Bühne mit Ersatzmassen. Fehlende Bilder meldet `lausche`.
      const laedt = () =>
        [...document.querySelectorAll<HTMLImageElement>('.kampf img')].filter((b) => !b.complete)
      for (let offen = laedt(); offen.length; offen = laedt())
        await Promise.all(
          offen.map(
            (b) =>
              new Promise((ok) => {
                b.addEventListener('load', ok, { once: true })
                b.addEventListener('error', ok, { once: true })
              }),
          ),
        )
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      for (const a of document.getAnimations())
        if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish()
    })
    await this.ruhe()
  }
  /** Bis die Karten liegen und nichts mehr vorgeführt wird */
  async ruhe(): Promise<void> {
    await expect(this.page.locator('.kampf')).toHaveAttribute('data-spielt', 'nein')
    await this.page.evaluate(async () => {
      const laeuft = () =>
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity && a.playState === 'running')
      while (laeuft().length) await Promise.allSettled(laeuft().map((a) => a.finished))
    })
  }
  karte(stelle: number): Locator {
    return this.page.locator('.k-hand .karte').nth(stelle)
  }
  gegner(stelle: number): Locator {
    return this.page.locator('.gegner').nth(stelle)
  }
  get lesekarte(): Locator {
    return this.page.locator('.k-lese .karte')
  }
  get zugEnde(): Locator {
    return this.page.locator('.k-zugende')
  }
  /** Punkt auf dem sichtbaren Streifen einer Handkarte, sobald sie an ihrem Platz liegt */
  async punkt(stelle: number): Promise<{ x: number; y: number }> {
    const p = await this.karte(stelle).evaluate(async (karte) => {
      // Auch die Nachbarinnen müssen liegen, sonst verdecken sie den Streifen noch.
      const hand = karte.closest('.k-hand')!
      await Promise.allSettled(hand.getAnimations({ subtree: true }).map((a) => a.finished))
      const r = karte.getBoundingClientRect()
      const y = r.y + r.height * 0.55
      const frei: number[] = []
      for (let x = Math.max(0, r.x); x < r.right; x += 2) {
        const oben = document.elementFromPoint(x, y)?.closest('.karte') === karte
        if (oben) frei.push(x)
        else if (frei.length) break
      }
      return { x: frei[Math.floor(Math.min(frei.length, 20) / 2)] ?? -1, y }
    })
    expect(p.x, `Handkarte ${stelle} ist nirgends zu sehen`).toBeGreaterThan(-1)
    return p
  }
  /** Tipp mit der Breite eines echten Fingers: Chromium sucht sich dann selbst ein Ziel in der Nähe. */
  async finger(x: number, y: number): Promise<void> {
    if (this.page.context().browser()?.browserType().name() !== 'chromium')
      return this.page.touchscreen.tap(x, y)
    this.cdp ??= this.page.context().newCDPSession(this.page)
    const cdp = await this.cdp
    const punkt = { x, y, id: 1, radiusX: 12, radiusY: 12 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punkt] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  private cdp?: Promise<CDPSession>
  /** Sichtbare Punkte aller Handkarten in einer Höhe über ihrer Unterkante (unter 1: Anteil der Kartenhöhe) */
  aufHoehe(
    hoehe: number,
  ): Promise<{ links: Punkt; mitte: Punkt; rechts: Punkt; alle: Punkt[]; nr: number }[]> {
    return this.page.locator('.k-hand .karte').evaluateAll((karten, hoehe) => {
      return karten.map((karte) => {
        const huelle = karte.closest<HTMLElement>('.k-huelle')!
        const { offsetWidth: b, offsetHeight: h } = huelle
        const r = huelle.offsetParent!.getBoundingClientRect()
        const lage = new DOMMatrix(getComputedStyle(huelle).transform)
        const frei: { x: number; y: number }[] = []
        for (let u = 0; u <= b; u++) {
          // Gedreht wird um die Mitte der Unterkante.
          const p = lage.transformPoint({ x: u - b / 2, y: -(hoehe < 1 ? hoehe * h : hoehe) })
          const [x, y] = [r.x + p.x + b / 2, r.y + p.y + h]
          if (document.elementFromPoint(x, y)?.closest('.karte') === karte) frei.push({ x, y })
        }
        if (frei.length < 7) throw new Error(`Handkarte in Höhe ${hoehe} kaum zu sehen: ${frei.length} px`)
        return {
          links: frei[3]!,
          mitte: frei[Math.floor(frei.length / 2)]!,
          rechts: frei.at(-4)!,
          alle: frei,
          nr: Number((karte as HTMLElement).dataset.nr),
        }
      })
    }, hoehe)
  }
  /** Rechtes Ende dessen, was von einer Handkarte jetzt zu sehen ist, auf dieser Höhe über der Unterkante der Reihe */
  randNebenan(stelle: number, hoehe: number): Promise<Punkt> {
    return this.karte(stelle).evaluate((karte, hoehe) => {
      const r = karte.getBoundingClientRect()
      const y = r.bottom - r.height * hoehe
      const gilt = (x: number) => document.elementFromPoint(x, y)?.closest('.karte') === karte
      let x = r.right
      while (x > r.left && !gilt(x)) x -= 0.25
      return { x, y }
    }, hoehe)
  }
  /** Streifenmitten aller Handkarten, so wie sie jetzt daliegen */
  streifen(): Promise<{ x: number; y: number; links: number; rechts: number; nr: number }[]> {
    return this.page.locator('.k-hand .karte').evaluateAll((karten) =>
      karten.map((karte) => {
        const r = karte.getBoundingClientRect()
        const y = r.y + r.height * 0.55
        const frei: number[] = []
        for (let x = Math.max(0, r.x); x < Math.min(innerWidth, r.right); x++) {
          if (document.elementFromPoint(x, y)?.closest('.karte') === karte) frei.push(x)
        }
        const [links, rechts] = [frei[0]!, frei.at(-1)!]
        return { x: (links + rechts) / 2, y, links, rechts, nr: Number((karte as HTMLElement).dataset.nr) }
      }),
    )
  }
  /** Derselbe Schirm auf einer weiteren Seite */
  auf = (page: Page) => new Kampfseite(page, this.url)
  async tippe(stelle: number): Promise<void> {
    const { x, y } = await this.punkt(stelle)
    await this.page.touchscreen.tap(x, y)
  }
  async zieheVon(stelle: number, ...weg: { x: number; y: number }[]): Promise<void> {
    const { x, y } = await this.punkt(stelle)
    await this.page.mouse.move(x, y)
    await this.page.mouse.down()
    for (const p of weg) await this.page.mouse.move(p.x, p.y, { steps: 8 })
  }
  async mitte(l: Locator): Promise<{ x: number; y: number }> {
    const r = (await l.boundingBox())!
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }

  private lies<T>(f: (m: Musterfenster) => T): Promise<T> {
    return this.page.evaluate(`(${f.toString()})(window.muster)`)
  }
  befehle = (): Promise<Befehl[]> => this.lies((m) => m.befehle)
  abgelehnt = (): Promise<Befehl[]> => this.lies((m) => m.abgelehnt)
  ereignisse = (): Promise<Ereignis[]> => this.lies((m) => m.ereignisse)
  beendet = (): Promise<number> => this.lies((m) => m.beendet)
  kampf = (): Promise<Kampf> => this.lies((m) => m.lauf.kampf as Kampf)
  hinweiseErledigt = (): Promise<number> => this.lies((m) => m.hinweiseErledigt)
  absichten = (): Promise<[number, number | null][]> => this.lies((m) => m.absichten())
  async maschinen(): Promise<Gegner[]> {
    return (await this.kampf()).gegner
  }

  /** Die Anzeige stimmt mit dem echten Zustand überein: Hand, Puste, Stapel, Maschinen, Ronja. */
  async stimmt(): Promise<void> {
    await this.ruhe()
    const k = await this.kampf()
    const { page } = this
    expect(
      await page
        .locator('.k-hand .karte')
        .evaluateAll((a) => a.map((e) => Number((e as HTMLElement).dataset.nr))),
    ).toEqual(k.hand.map((c) => c.nr))
    await expect(page.locator('.k-puste b')).toHaveText(String(k.puste))
    await expect(page.locator('.k-stapel.zug b')).toHaveText(String(k.zug.length))
    await expect(page.locator('.k-stapel.ablage b')).toHaveText(String(k.ablage.length))
    await expect(page.locator('.gegner')).toHaveCount(k.gegner.length)
    for (const [i, g] of k.gegner.entries()) {
      if (g.kraft > 0)
        await expect(this.gegner(i).locator('.balken-text')).toHaveText(`${g.kraft}/${g.maxKraft}`)
      else await expect(this.gegner(i)).toHaveClass(/aus/)
    }
    const kraft = await this.lies((m) => `${m.lauf.kraft}/${m.lauf.maxKraft}`)
    await expect(page.locator('.k-tafel .balken-text')).toHaveText(kraft)
    if ((await this.lies((m) => m.lauf.held)) === 'ronja')
      await expect(page.locator('.schwungleiste b')).toHaveText(String(k.schwung))
    else await expect(page.locator('.schwungleiste')).toHaveCount(0)
    for (const [i, g] of k.gegner.entries()) {
      const liegen = (k.baelle ?? []).filter((b) => b.ziel === g.nr).length
      await expect(this.gegner(i).locator('.g-baelle')).toHaveAttribute('data-n', String(liegen))
    }
  }
}

export const test = basis.extend<{ kampf: Kampfseite }, { musterUrl: string }>({
  musterUrl: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      if (!existsSync(join(ORDNER, 'index.html'))) {
        throw new Error('Die Musterseite fehlt: über «npm run e2e» starten, das baut sie.')
      }
      const server = createServer((anfrage, antwort) => {
        const pfad = normalize(new URL(anfrage.url!, 'http://x').pathname).replace(/^\/$/, '/index.html')
        readFile(join(ORDNER, pfad)).then(
          (inhalt) => {
            antwort.writeHead(200, { 'content-type': ARTEN[extname(pfad)] ?? 'application/octet-stream' })
            antwort.end(inhalt)
          },
          () => {
            antwort.writeHead(404)
            antwort.end()
          },
        )
      })
      await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
      await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`)
      server.closeAllConnections()
      server.close()
    },
    { scope: 'worker' },
  ],
  kampf: async ({ page, musterUrl }, use) => {
    basis.skip(Boolean(process.env.BLECH_URL), 'prüft nur den lokalen Stand')
    const fehler = lausche(page)
    await use(new Kampfseite(page, musterUrl))
    expect(fehler).toEqual([])
  },
})
export { expect }
