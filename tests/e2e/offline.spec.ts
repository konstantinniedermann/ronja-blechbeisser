// Offline-Betrieb am gebauten Spiel, mit dem Server aus ablage.ts.
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { schreibeServiceWorker } from '../../tools/offline-plugin.ts'
import { HUNDEFOLGE } from '../../src/ui/fortschritt.ts'
import { AKT, ENDE, HUNDENAME, KOPF, MENUE, TITEL } from '../../src/ui/texte.ts'
import { expect, test, type Ablage } from './ablage.ts'
import { AUCH_LIVE, nurLokalAusser } from './fremd.ts'
import { gespeichert, kampfschritt } from './kampfhilfe.ts'
import { an, fenster, knopf, lauf, tippe, verliere } from './schirmhilfe.ts'

test.use({ serviceWorkers: 'allow' })
// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, info) => test.skip(...nurLokalAusser(info)))

const PRAEFIX = 'ronja-blechbeisser-offline-'
const FRIST = { timeout: 30_000 }
const BILD = 'assets/orte/garten.webp'
const LIED = 'assets/musik/garten.m4a'

interface Stand {
  version: string
  kern: [string, string][]
  rest: [string, string][]
}
const liesStand = (sw: string): Stand => JSON.parse(/^const STAND = (.*)$/m.exec(sw)![1]!)
const standIn = async (ordner: string) => liesStand(await readFile(join(ordner, 'sw.js'), 'utf8'))
/** Pfade im Cache der Fassung, die gerade in `ordner` liegt */
const gesichert = async (page: Page, ordner: string) => imCache(page, await standIn(ordner))
async function imCache(page: Page, { version }: Stand): Promise<string[]> {
  return page.evaluate(async (name) => {
    if (!(await caches.has(name))) return []
    const basis = new URL('./', location.href).href
    return (await (await caches.open(name)).keys())
      .map((k) => k.url.slice(basis.length).split('?')[0]!)
      .sort()
  }, PRAEFIX + version)
}
const vollstaendig = async (page: Page, ordner: string) => allesDa(page, await standIn(ordner))
async function allesDa(page: Page, stand: Stand, frist = FRIST) {
  const alle = [...stand.kern, ...stand.rest].map(([p]) => p).sort()
  await expect.poll(() => imCache(page, stand), frist).toEqual(alle)
}
const uebernommen = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, FRIST)
const titel = (page: Page) => expect(page.getByRole('heading', { level: 1 })).toBeVisible()
const fassung = (page: Page) =>
  page.evaluate(() => document.querySelector('meta[name=fassung]')?.getAttribute('content') ?? '1')
const hole = (page: Page, pfad: string) =>
  page.evaluate(async (p) => (await (await fetch(p)).arrayBuffer()).byteLength, pfad)
const suchNeues = (page: Page) =>
  page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => void r!.update().catch(() => {})))
const eigeneCaches = (page: Page) =>
  page.evaluate(async (p) => (await caches.keys()).filter((n) => n.startsWith(p)), PRAEFIX)

/** Alles, was das Spiel im Browser abgelegt hat */
const spielstand = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      Object.entries({ ...localStorage })
        .filter(([k]) => k.startsWith('ronja-blechbeisser:test:'))
        .map(([k, v]) => [k.split(':').pop()!, JSON.parse(v as string)]),
    ),
  )

/** Neue Fassung: andere Startseite, ein anderes Bild, umbenanntes Codepaket; alles andere gleich. */
async function neueFassung(ablage: Ablage, nr: number): Promise<string> {
  const ordner = await ablage.kopie()
  const seite = await readFile(join(ordner, 'index.html'), 'utf8')
  const skript = /assets\/index-[\w-]+\.js/.exec(seite)![0]
  await rename(join(ordner, skript), join(ordner, `assets/neu-${nr}.js`))
  await writeFile(
    join(ordner, 'index.html'),
    seite
      .replace(skript, `assets/neu-${nr}.js`)
      .replace('</head>', `<meta name="fassung" content="${nr}" /></head>`),
  )
  await writeFile(join(ordner, BILD), 'x'.repeat(nr))
  schreibeServiceWorker(ordner, 'public/sw.js')
  return ordner
}

test('nach dem ersten Laden geht alles ohne Netz', async ({ page, ablage, konsole }) => {
  void konsole
  await page.goto(ablage.url)
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  await ablage.stoppe()
  await page.reload()
  await titel(page)
  expect(await hole(page, BILD)).toBeGreaterThan(1000)
  expect(await hole(page, LIED)).toBeGreaterThan(1000)
})

/** Jedes Bild auf dem Schirm ist wirklich geladen. */
const alleBilderDa = (page: Page, wo: string) =>
  expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.images]
            .filter((b) => b.src && !(b.complete && b.naturalWidth > 0))
            .map((b) => b.src.split('/').pop()),
        ),
      { message: wo },
    )
    .toEqual([])

test('ohne Netz neu gestartet: jeder andere Hund, von der Wahl bis er schläft, mit allen Bildern', async ({
  page,
  ablage,
  konsole,
}) => {
  void konsole
  test.setTimeout(180_000)
  await page.addInitScript(
    (f) => localStorage.setItem('ronja-blechbeisser:test:fortschritt', f),
    JSON.stringify({ v: 1, einfuehrung: true, hunde: HUNDEFOLGE, bosse: [] }),
  )
  await page.goto(ablage.url + '?test')
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  await ablage.stoppe()
  for (const held of HUNDEFOLGE)
    await test.step(held, async () => {
      await page.goto(ablage.url + '?test')
      await tippe(knopf(page, TITEL.neu))
      await tippe(page.locator(`[data-hund=${held}]`))
      await alleBilderDa(page, `${held}: Hundewahl`)
      await tippe(page.locator('.fuss .haupt'))
      await expect(page.locator('.aktbild')).toBeVisible()
      await alleBilderDa(page, `${held}: Aktbild`)
      await tippe(knopf(page, AKT.los))
      await alleBilderDa(page, `${held}: Weg`)
      await tippe(page.locator('[data-lage=moeglich]').first())
      await expect(page.locator('.kampf')).toBeVisible()
      expect((await lauf(page))!.held).toBe(held)
      await page.waitForTimeout(380)
      await kampfschritt(page)
      await alleBilderDa(page, `${held}: Kampf`)
      await verliere(page)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(HUNDENAME[held])
      await alleBilderDa(page, `${held}: Schlussbild`)
      // Sonst öffnet der nächste Start wieder das Schlussbild.
      await tippe(knopf(page, ENDE.zumTitel))
    })
})

test('der Start wartet nicht auf Bilder und Musik, auch nicht ohne Netz', async ({ page, ablage }) => {
  let weiter = () => {}
  // Alles ausser dem Kern hängt. Die Titelbilder gehören zum Kern.
  const { kern, rest } = await standIn(ablage.ordner)
  const haengt = new Set(rest.map(([p]) => p))
  expect(haengt).toContain(BILD)
  expect(haengt).toContain(LIED)
  ablage.warte = { trifft: (p) => haengt.has(p), bis: new Promise<void>((ok) => (weiter = ok)) }
  await page.goto(ablage.url)
  await titel(page)
  await uebernommen(page)
  expect(await gesichert(page, ablage.ordner)).toEqual(expect.arrayContaining(kern.map(([p]) => p)))
  expect(await gesichert(page, ablage.ordner)).not.toContain(BILD)
  await page.reload()
  await titel(page)
  await ablage.stoppe()
  await page.reload()
  await titel(page)
  weiter()
})

test('was beim Nachladen ausfällt, kommt beim nächsten Laden; nur das Fehlende', async ({ page, ablage }) => {
  ablage.zwischenspeicher = 'no-store'
  ablage.ausfall = { [BILD]: 99, [LIED]: 99 }
  await page.goto(ablage.url)
  await uebernommen(page)
  const { kern, rest } = await standIn(ablage.ordner)
  await expect
    .poll(async () => (await gesichert(page, ablage.ordner)).length, FRIST)
    .toBe(kern.length + rest.length - 2)
  await expect.poll(() => ablage.anfragen.includes(LIED)).toBe(true)
  ablage.ausfall = {}
  ablage.anfragen.length = 0
  await page.reload()
  await vollstaendig(page, ablage.ordner)
  expect(ablage.anfragen.filter((a) => a.startsWith('assets/')).sort()).toEqual([LIED, BILD].sort())
})

test('ein kurzer Aussetzer im Kern stört die Installation nicht', async ({ page, ablage }) => {
  // Die Seite selbst verlangt das Webmanifest nicht unbedingt, der Service Worker schon.
  ablage.ausfall['manifest.webmanifest'] = 2
  await page.goto(ablage.url)
  await uebernommen(page)
  expect(ablage.ausfall['manifest.webmanifest']).toBe(0)
  await vollstaendig(page, ablage.ordner)
})

test('neue Fassung: erst nach dem Neuladen, Spielstand bleibt, nur Geändertes geholt, nur eigene Caches gelöscht', async ({
  page,
  ablage,
  konsole,
}) => {
  test.setTimeout(90_000)
  void konsole
  const FREMDE = ['anderes-projekt', 'ronja-offline-seiten', 'ronja-td-offline-0123456789abcdef']
  // Ein verlorener Lauf steht im Fortschritt, der nächste ist mitten im Kampf, eine Einstellung ist geändert.
  const adresse = ablage.url + '?test'
  await an(page, 'kampf', {}, adresse)
  await verliere(page)
  await an(page, 'kampf', {}, adresse)
  await tippe(knopf(page, KOPF.menue))
  await tippe(fenster(page).locator('[data-schalter=schnell]'))
  await tippe(knopf(page, MENUE.weiter))
  await kampfschritt(page)
  const vorher = (await lauf(page))!
  expect(vorher.kampf!.gespieltImKampf).toBe(1)
  const stand = await spielstand(page)
  expect(stand.einstellungen.schnell).toBe(true)
  expect(stand.fortschritt.letzte).toHaveLength(1)
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  await page.evaluate(async (namen) => {
    for (const n of namen) await (await caches.open(n)).put('x', new Response('bleibt'))
  }, FREMDE)
  const alterCode = (await standIn(ablage.ordner)).kern.find(([p]) => p.endsWith('.js'))![0]

  ablage.ordner = await neueFassung(ablage, 2)
  ablage.zwischenspeicher = 'no-store'
  ablage.anfragen.length = 0
  await suchNeues(page)
  await vollstaendig(page, ablage.ordner)
  // Die offene Seite bleibt, wie sie ist, und bekommt ihren alten Code weiterhin.
  expect(await fassung(page)).toBe('1')
  expect(await hole(page, alterCode)).toBeGreaterThan(100)
  expect([...new Set(ablage.anfragen)].sort()).toEqual(
    [BILD, 'assets/neu-2.js', 'index.html', 'sw.js'].sort(),
  )

  await page.reload()
  expect(await fassung(page)).toBe('2')
  expect(await hole(page, BILD)).toBe(2)
  // Derselbe Lauf ist offen und geht weiter, Einstellungen und Fortschritt sind noch da.
  await expect(page.locator('.kampf')).toBeVisible()
  await expect(page.locator('.kampf')).toHaveCSS('--tempo', '0.5')
  expect(await lauf(page)).toEqual(vorher)
  expect(await gespeichert(page)).toEqual(vorher)
  expect(await spielstand(page)).toEqual(stand)
  await kampfschritt(page)
  expect(await lauf(page)).not.toEqual(vorher)
  await expect
    .poll(() => eigeneCaches(page), FRIST)
    .toEqual([PRAEFIX + (await standIn(ablage.ordner)).version])
  expect(
    await page.evaluate(
      (namen) => Promise.all(namen.map(async (n) => (await (await caches.open(n)).match('x'))?.text())),
      FREMDE,
    ),
  ).toEqual(FREMDE.map(() => 'bleibt'))
})

test('halb veröffentlicht: Die bisherige Fassung bleibt ganz, die nächste kommt an', async ({
  page,
  ablage,
}) => {
  test.setTimeout(90_000)
  await page.goto(ablage.url)
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  const halb = await neueFassung(ablage, 2)
  // Das neue Codepaket ist nicht das, was die Liste verspricht.
  await writeFile(join(halb, 'assets/neu-2.js'), 'halb')
  ablage.ordner = halb
  ablage.anfragen.length = 0
  await suchNeues(page)
  await expect.poll(() => ablage.anfragen).toContain('assets/neu-2.js')
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const r = await navigator.serviceWorker.getRegistration()
          return Boolean(r?.installing ?? r?.waiting)
        }),
      FRIST,
    )
    .toBe(false)
  await page.reload()
  expect(await fassung(page)).toBe('1')

  ablage.ordner = await neueFassung(ablage, 3)
  await suchNeues(page)
  await vollstaendig(page, ablage.ordner)
  await page.reload()
  expect(await fassung(page)).toBe('3')
})

test('eine zweite offene Seite behält die Dateien ihrer Fassung', async ({ page, ablage, context }) => {
  test.setTimeout(90_000)
  await page.goto(ablage.url)
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  const alt = await standIn(ablage.ordner)
  ablage.ordner = await neueFassung(ablage, 2)
  await suchNeues(page)
  await vollstaendig(page, ablage.ordner)
  const zweite = await context.newPage()
  await zweite.goto(ablage.url)
  expect(await fassung(zweite)).toBe('2')
  await zweite.waitForTimeout(1000)
  expect(await eigeneCaches(page)).toContain(PRAEFIX + alt.version)
  expect(await hole(page, alt.kern.find(([p]) => p.endsWith('.js'))![0])).toBeGreaterThan(100)
  await page.close()
  await zweite.reload()
  await expect.poll(async () => (await eigeneCaches(zweite)).length, FRIST).toBe(1)
})

test('eine verlorene Datei wird geholt und wieder gesichert', async ({ page, ablage }) => {
  await page.goto(ablage.url)
  await uebernommen(page)
  await vollstaendig(page, ablage.ordner)
  await page.evaluate(async (d) => {
    for (const name of await caches.keys())
      await (await caches.open(name)).delete(new URL(d, location.href).href, { ignoreSearch: true })
  }, BILD)
  const laenge = await hole(page, BILD)
  expect(laenge).toBeGreaterThan(1000)
  await ablage.stoppe()
  expect(await hole(page, BILD)).toBe(laenge)
})

// Ohne den Server aus ablage.ts, damit es auch gegen die veröffentlichte Seite geht. `setOffline` taugt nur in Chromium.
test(
  'die ausgelieferte Seite: alles gesichert, und in Chromium geht der Kampf ohne Netz weiter',
  AUCH_LIVE,
  async ({ page, context, browserName, konsole }) => {
    void konsole
    test.setTimeout(120_000)
    await an(page, 'kampf')
    await kampfschritt(page)
    const vorher = await lauf(page)
    await uebernommen(page)
    await allesDa(page, liesStand(await (await page.request.get('sw.js')).text()), { timeout: 60_000 })
    if (browserName !== 'chromium') return
    await context.setOffline(true)
    await page.reload()
    await expect(page.locator('.kampf')).toBeVisible()
    expect(await lauf(page)).toEqual(vorher)
    expect(await hole(page, BILD)).toBeGreaterThan(1000)
    expect(await hole(page, LIED)).toBeGreaterThan(1000)
    await kampfschritt(page)
  },
)
