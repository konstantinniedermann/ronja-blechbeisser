// Ein eigener kleiner Server liefert eine Kopie von dist/ aus: Er lässt sich abschalten (das ist «offline», und zwar in
// beiden Browsern gleich; `setOffline` sperrt in Playwright-WebKit auch Antworten aus dem Service Worker) und auf eine
// neue Fassung umstellen.
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { expect, test as basis, type Page } from '@playwright/test'

const ARTEN: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

export interface Ablage {
  url: string
  /** Ordner, aus dem gerade ausgeliefert wird */
  ordner: string
  /** Kopie von dist/, die sich ändern lässt */
  kopie(): Promise<string>
  anfragen: string[]
  /** `cache-control` der Antworten */
  zwischenspeicher: string
  /** Datei → so oft antwortet der Server noch mit 503 */
  ausfall: Record<string, number>
  /** Pfade, die der Server vorerst hängen lässt, bis das Versprechen erfüllt ist */
  warte: { trifft(pfad: string): boolean; bis: Promise<void> } | null
  stoppe(): Promise<void>
}

/** Sammelt Fehler der Seite. Fehlende App-Symbole meldet tools/pages-check.mjs. */
export function lausche(page: Page): string[] {
  const fehler: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.location().url.includes('/icons/')) fehler.push(m.text())
  })
  page.on('pageerror', (e) => fehler.push(String(e)))
  return fehler
}

export const test = basis.extend<{ ablage: Ablage; konsole: string[] }>({
  // eslint-disable-next-line no-empty-pattern
  ablage: async ({}, use) => {
    const kopien: string[] = []
    const kopie = async () => {
      const ziel = await mkdtemp(join(tmpdir(), 'blechbeisser-offline-'))
      kopien.push(ziel)
      await cp('dist', ziel, { recursive: true })
      return ziel
    }
    const ablage = {
      ordner: await kopie(),
      kopie,
      anfragen: [] as string[],
      // Wie GitHub Pages: zehn Minuten im Zwischenspeicher des Browsers.
      zwischenspeicher: 'max-age=600',
      ausfall: {},
      warte: null,
    } as unknown as Ablage
    const server: Server = createServer(async (anfrage, antwort) => {
      const pfad =
        new URL(anfrage.url!, 'http://x').pathname.replace(/^\/ronja-blechbeisser\//, '') || 'index.html'
      ablage.anfragen.push(pfad)
      if (ablage.ausfall[pfad]) {
        ablage.ausfall[pfad]--
        return void antwort.writeHead(503).end()
      }
      if (ablage.warte?.trifft(pfad)) await ablage.warte.bis
      readFile(join(ablage.ordner, pfad)).then(
        (inhalt) => {
          antwort.writeHead(200, {
            'content-type': ARTEN[extname(pfad)] ?? 'application/octet-stream',
            'cache-control': ablage.zwischenspeicher,
          })
          antwort.end(inhalt)
        },
        () => antwort.writeHead(404).end(),
      )
    })
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
    ablage.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/ronja-blechbeisser/`
    ablage.stoppe = () =>
      new Promise<void>((ok) => {
        if (!server.listening) return ok()
        server.close(() => ok())
        server.closeAllConnections()
      })
    await use(ablage)
    await ablage.stoppe()
    await Promise.all(kopien.map((k) => rm(k, { recursive: true })))
  },
  konsole: async ({ page }, use) => {
    const fehler = lausche(page)
    await use(fehler)
    expect(fehler).toEqual([])
  },
})
export { expect }
