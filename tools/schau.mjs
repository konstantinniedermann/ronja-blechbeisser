// Bildschirmfotos zum Durchsehen von Hand: node tools/schau.mjs <Zielordner> [Filter ...]
// Filter sind Teile von Dateinamen wie «titel-390x844», alle müssen passen. Ohne Filter kommt alles.
// BLECH_URL nimmt eine laufende Seite statt eines eigenen Baus, BLECH_BROWSER=webkit den Browser des iPhones,
// BLECH_PORT legt den Port fest.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from '@playwright/test'
import { build, preview } from 'vite'

const GROESSEN = [
  [360, 640],
  [390, 844],
  [430, 932],
  [1280, 800],
]

/**
 * Name → Handgriffe von der frisch geöffneten Seite bis zum Bild. `vorher` läuft vor dem Öffnen, etwa um einen
 * Spielstand einzulegen (`page.addInitScript`).
 */
const ANSICHTEN = {
  titel: { zeige: (page) => page.locator('h1').waitFor() },
}

const [ordner, ...filter] = process.argv.slice(2)
const browserName = process.env.BLECH_BROWSER || 'chromium'
const browserArt = { chromium, webkit }[browserName]
if (!ordner || !browserArt) {
  console.error('Aufruf: [BLECH_BROWSER=chromium|webkit] node tools/schau.mjs <Zielordner> [Filter ...]')
  process.exit(1)
}
const bilder = Object.entries(ANSICHTEN)
  .flatMap(([name, ansicht]) =>
    GROESSEN.map(([width, height]) => ({ name: `${name}-${width}x${height}`, ansicht, width, height })),
  )
  .filter((b) => filter.every((f) => b.name.includes(f)))
if (!bilder.length) {
  console.error(`Kein Bild passt. Ansichten: ${Object.keys(ANSICHTEN).join(', ')}`)
  process.exit(1)
}

const root = resolve(import.meta.dirname, '..')
const ziel = resolve(ordner)
mkdirSync(ziel, { recursive: true })

// Eigener Ordner, damit `dist/` und laufende Tests unberührt bleiben.
const outDir = mkdtempSync(join(tmpdir(), 'blechbeisser-schau-'))
let server
let browser
let fehler = 0
try {
  let url = process.env.BLECH_URL?.replace(/\/*$/, '/')
  if (!url) {
    await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } })
    const port = Number(process.env.BLECH_PORT) || 0
    server = await preview({
      root,
      logLevel: 'error',
      build: { outDir },
      preview: { port, strictPort: port !== 0, host: '127.0.0.1' },
    })
    url = server.resolvedUrls.local[0]
  }
  browser = await browserArt.launch()
  for (const { name, ansicht, width, height } of bilder) {
    const kontext = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: width < 1000,
      serviceWorkers: 'block',
    })
    const page = await kontext.newPage()
    page.on('pageerror', (e) => {
      fehler++
      console.error(`${name}: ${e}`)
    })
    try {
      await ansicht.vorher?.(page)
      await page.goto(url)
      await ansicht.zeige(page)
      await page.screenshot({ path: join(ziel, `${name}.png`) })
      console.log(join(ordner, `${name}.png`))
    } catch (e) {
      fehler++
      console.error(`${name}: ${e.message}`)
    }
    await kontext.close()
  }
} finally {
  await browser?.close()
  await server?.close()
  rmSync(outDir, { recursive: true, force: true })
}
process.exit(fehler ? 1 : 0)
