// Bildschirmfotos zum Durchsehen von Hand: node tools/schau.mjs <Zielordner> [Filter ...]
// Filter sind Teile von Dateinamen wie «titel-390x844», alle müssen passen. Ohne Filter kommt alles.
// BLECH_URL nimmt eine laufende Seite statt eines eigenen Baus, BLECH_BROWSER=webkit den Browser des iPhones,
// BLECH_PORT legt den Port fest.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, webkit } from '@playwright/test'
import { build, preview } from 'vite'
import * as DATEN from '../src/daten/index.ts'

const GROESSEN = [
  [360, 640],
  [390, 844],
  [430, 932],
  [1280, 800],
]

/** Neuer Lauf mit festem Seed auf dem Weg, ohne Aktbild. `teil` überschreibt Felder. */
const lauf = (page, teil = {}) =>
  page.evaluate((mehr) => {
    const l = window.__blech.neu({ seed: 'SCHAU7', stufe: mehr.stufe, held: mehr.held })
    if (Object.keys(mehr).length) window.__blech.setze({ ...l, ...mehr })
  }, teil)
const weiter = async (page) => {
  await ruhe(page)
  await page.locator('.aktbild .knopf').click()
  await ruhe(page)
}
/** Wartet Übergänge und die Sperre gegen Doppeltipps ab. */
const ruhe = (page) => page.waitForTimeout(420)

/** Geht an einen Ort dieser Art. */
async function an(page, art, teil = {}) {
  await lauf(page, teil)
  await weiter(page)
  await page.evaluate((was) => {
    const l = window.__blech.lauf()
    for (const k of l.weg.knoten) if (k.reihe === 1) k.art = was
    window.__blech.setze(l)
    const k = l.weg.knoten.find((x) => x.reihe === 1)
    window.__blech.tu({ art: 'gehe', reihe: 1, spalte: k.spalte })
  }, art)
  await ruhe(page)
}
const RELIKTE = [
  ...['kuscheldecke', 'tennisball', 'trinknapf', 'quietschball', 'halsband', 'zeckenzange', 'futtersack'],
  ...['discokugel', 'megafon', 'werkzeugkasten'],
].map((id) => ({ id, stand: 0 }))
/** Ein Relikt je Stufe */
const STUFEN = ['kuscheldecke', 'tennisball', 'discokugel', 'goldzahn', 'batterie'].map((id) => ({
  id,
  stand: 0,
}))
const VOLL = { knochen: 1234, relikte: RELIKTE, leckerli: ['klette', null, 'wurstzipfel'], kraft: 41 }
const GROSSES_DECK = [
  ...['schnapper', 'schnapper', 'ducken', 'pirouette', 'anlauf', 'doppelschnapper', 'ausVollemLauf'],
  ...[
    'imVorbeirennen',
    'wadenbeisser',
    'rueckwaertsdreh',
    'nichtZuBremsen',
    'kuschelkoenigin',
    'rufTschiggi',
  ],
  ...['zugluft', 'deckenburg', 'schlechtesGewissen', 'verfilzt', 'letzteRunde'],
].map((id, i) => ({ nr: i + 1, id, plus: i % 5 === 1 }))

const spur = (id, teil) => async (page) => {
  await an(page, 'kiste')
  await page.evaluate(
    ([was, mehr]) => {
      const l = window.__blech.lauf()
      window.__blech.setze({ ...l, kiste: null, phase: 'spur', spur: { id: was, ergebnis: null }, ...mehr })
    },
    [id, teil],
  )
  await ruhe(page)
}
const HUNDE = ['ronja', 'gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi']
const ALLES = {
  karten: Object.keys(DATEN.KARTEN),
  relikte: Object.keys(DATEN.RELIKTE),
  maschinen: Object.keys(DATEN.MASCHINEN),
}
const BOSSE = ['bossSchnitter', 'bossKehrmaschine', 'bossWerk']
/** Weg in diesem Akt, einige Reihen weit gegangen */
const unterwegs = (akt, reihen) => async (page) => {
  await an(page, 'kiste', { ...VOLL, akt })
  await page.evaluate(
    ([n, boss]) => {
      const { __blech: b } = window
      const start = b.lauf()
      start.weg.boss = boss
      b.setze(start)
      b.tu({ art: 'weiter' })
      for (let i = 1; i < n; i++) {
        const l = b.lauf()
        const hier = l.weg.knoten.find((k) => k.reihe === l.reihe && k.spalte === l.spalte)
        const ziel = l.weg.knoten.find((k) => k.reihe === l.reihe + 1 && k.spalte === hier.nach.at(-1))
        const art = ziel.art
        ziel.art = 'kiste'
        b.setze(l)
        b.tu({ art: 'gehe', reihe: ziel.reihe, spalte: ziel.spalte })
        b.tu({ art: 'weiter' })
        const da = b.lauf()
        da.weg.knoten.find((k) => k.reihe === ziel.reihe && k.spalte === ziel.spalte).art = art
        b.setze(da)
      }
    },
    [reihen, BOSSE[akt - 1]],
  )
  await ruhe(page)
}
const ende =
  (sieg, teil = {}) =>
  async (page) => {
    await lauf(page, { ...VOLL, deck: GROSSES_DECK, ...teil })
    await page.evaluate((s) => {
      const l = window.__blech.lauf()
      const zaehler = { ...l.zaehler, reihen: 24, harte: 3, bosse: s ? 3 : 2 }
      window.__blech.setze({
        ...l,
        akt: 3,
        reihe: 6,
        zaehler,
        phase: s ? 'sieg' : 'niederlage',
        ende: s ? null : 'waschmaschine',
      })
    }, sieg)
    await page.waitForTimeout(1200)
  }
const tippe = async (page, wahl) => {
  await page.locator(wahl).first().click()
  await ruhe(page)
}
const nachUnten = async (page) => {
  await page
    .locator('.platz .scroll')
    .last()
    .evaluate((e) => e.scrollTo(0, e.scrollHeight))
  await ruhe(page)
}

/**
 * Name → Handgriffe von der frisch geöffneten Seite (mit `?test`) bis zum Bild. `vorher` läuft vor dem Öffnen, etwa um
 * einen Spielstand einzulegen (`page.addInitScript`).
 */
const ANSICHTEN = {
  titel: {
    zeige: (page) =>
      page
        .locator('h1')
        .waitFor()
        .then(() => ruhe(page)),
  },
  'titel-offen': {
    async zeige(page) {
      await lauf(page)
      await tippe(page, '.aktbild .knopf')
      await page.goBack()
      await ruhe(page)
      await page.getByRole('button', { name: 'Zum Titel' }).click()
      await ruhe(page)
    },
  },
  neu: { zeige: (page) => tippe(page, '.titel-unten > .knopf') },
  'neu-unten': {
    async vorher(page) {
      await page.addInitScript(() => {
        const helden = { ronja: { laeufe: 9, siege: 4, beste: 700, gewonnen: 3 } }
        localStorage.setItem(
          'ronja-blechbeisser:test:fortschritt',
          JSON.stringify({ v: 1, helden, hunde: [], bosse: [] }),
        )
      })
    },
    async zeige(page) {
      await tippe(page, '.titel-unten > .knopf')
      await page.getByText('Eigene Seriennummer').click()
      await nachUnten(page)
    },
  },
  // Stand aus Etappe 1: stellt die neuen Hunde vor.
  'titel-hunde': {
    vorher: (page) => stand(page, { helden: SIEGER }),
    zeige: (page) =>
      page
        .locator('h1')
        .waitFor()
        .then(() => page.waitForTimeout(900)),
  },
  'neu-hund': {
    vorher: (page) => stand(page, { helden: SIEGER, hunde: ['gaius', 'hera'], bosse: [] }),
    async zeige(page) {
      await tippe(page, '.titel-unten > .knopf')
      await tippe(page, '[data-hund=gaius]')
    },
  },
  'neu-gesperrt': {
    async zeige(page) {
      await tippe(page, '.titel-unten > .knopf')
      await tippe(page, '[data-hund=gaius]')
    },
  },
  eigen: { zeige: (page) => modus(page, 'Eigene Regeln') },
  'eigen-schalter': {
    async zeige(page) {
      await modus(page, 'Eigene Regeln')
      await tippe(page, '[data-regel=schlaflos]')
      await page.locator('[data-regel=dachbodenfund]').scrollIntoViewIfNeeded()
      await ruhe(page)
    },
  },
  tag: { zeige: (page) => modus(page, /^Tageslauf/) },
  'ende-frei': {
    async zeige(page) {
      await ende(true, { bosse: ['bossSchnitter', 'bossKehrmaschine', 'bossWerk'], gebiete: [] })(page)
      await page.locator('[data-neuer-hund]').first().scrollIntoViewIfNeeded()
      await ruhe(page)
    },
  },
  'ende-frei-einer': { zeige: ende(false, { bosse: ['bossSchnitter'], gebiete: [] }) },
  ...Object.fromEntries(
    HUNDE.flatMap((held) => [
      ...[1, 2, 3].map((akt) => [
        `hund-akt${akt}-${held}`,
        { zeige: (page) => lauf(page, { held, akt }).then(() => ruhe(page)) },
      ]),
      [`hund-schlaf-${held}`, { zeige: ende(false, { held, eigenerSeed: true }) }],
    ]),
  ),
  ...Object.fromEntries(
    HUNDE.flatMap((held) => [
      [
        `neu-${held}`,
        {
          vorher: (page) => stand(page, { helden: SIEGER, hunde: HUNDE.slice(1), bosse: BOSSE }),
          async zeige(page) {
            await tippe(page, '.titel-unten > .knopf')
            await tippe(page, `[data-hund=${held}]`)
          },
        },
      ],
      [`stand-${held}`, { zeige: (page) => an(page, 'stand', { held, knochen: 400 }) }],
      [
        `lohn-${held}`,
        {
          async zeige(page) {
            await an(page, 'kampf', { held })
            await page.evaluate(() => window.__blech.gewinne())
            await ruhe(page)
          },
        },
      ],
      [
        `spiel-kampf-${held}`,
        {
          vorher: (page) => stand(page, { einfuehrung: true, hunde: [], bosse: [] }),
          zeige: (page) => an(page, 'kampf', { held }).then(() => page.waitForTimeout(900)),
        },
      ],
    ]),
  ),
  ...Object.fromEntries(
    [6, 7, 8, 9, 10].map((stufe) => [
      `neu-stufe${stufe}`,
      {
        vorher: (page) =>
          stand(page, {
            helden: { ronja: { laeufe: 30, siege: 20, beste: 900, gewonnen: 9 } },
            hunde: [],
            bosse: [],
          }),
        async zeige(page) {
          await tippe(page, '.titel-unten > .knopf')
          for (let i = 0; i < stufe; i++)
            await page.getByRole('button', { name: 'Eine Stufe höher' }).click({ delay: 20 })
          await page.locator('.stufenwahl').scrollIntoViewIfNeeded()
          await nachUnten(page)
        },
      },
    ]),
  ),
  ...Object.fromEntries(
    ['karten', 'relikte', 'maschinen'].flatMap((reiter) =>
      [false, true].map((unten) => [
        `sammlung-alle-${reiter}${unten ? '-unten' : ''}`,
        {
          vorher: (page) =>
            stand(page, { helden: SIEGER, hunde: HUNDE.slice(1), bosse: BOSSE, gesehen: ALLES }),
          async zeige(page) {
            await page.getByRole('button', { name: 'Sammlung' }).click()
            await ruhe(page)
            await tippe(page, `[data-reiter=${reiter}]`)
            if (unten) await nachUnten(page)
          },
        },
      ]),
    ),
  ),
  'ende-endlos': { zeige: ende(false, { modus: 'endlos', endlos: 3 }) },
  'endlos-akt': { zeige: (page) => lauf(page, { modus: 'endlos', endlos: 2 }).then(() => ruhe(page)) },
  'endlos-menue': {
    async zeige(page) {
      await lauf(page, { ...VOLL, modus: 'endlos', endlos: 2, schalter: ['schlaflos', 'gespartes'] })
      await weiter(page)
      await tippe(page, '[data-f=menue]')
    },
  },
  akt1: { zeige: (page) => lauf(page).then(() => ruhe(page)) },
  akt2: { zeige: (page) => lauf(page, { akt: 2 }).then(() => ruhe(page)) },
  akt3: { zeige: (page) => lauf(page, { akt: 3 }).then(() => ruhe(page)) },
  hilfe: {
    async zeige(page) {
      await page.getByRole('button', { name: 'Einstellungen' }).click()
      await page.getByRole('button', { name: 'So wird gespielt' }).click()
      await ruhe(page)
    },
  },
  'hilfe-karten': {
    async zeige(page) {
      await ANSICHTEN.hilfe.zeige(page)
      await page
        .locator('.hilfe h3')
        .nth(2)
        .evaluate((e) => e.scrollIntoView())
    },
  },
  'hilfe-schilder': {
    async zeige(page) {
      await ANSICHTEN.hilfe.zeige(page)
      await page.locator('.hilfe h3', { hasText: 'Schilder' }).evaluate((e) => e.scrollIntoView())
    },
  },
  weg: { zeige: (page) => lauf(page).then(() => weiter(page)) },
  'weg-mitte': { zeige: unterwegs(1, 5) },
  'weg-akt2': { zeige: unterwegs(2, 3) },
  'weg-akt3': { zeige: unterwegs(3, 8) },
  'weg-boss': {
    async zeige(page) {
      await unterwegs(1, 2)(page)
      await tippe(page, '.ort-boss')
    },
  },
  legende: {
    async zeige(page) {
      await unterwegs(1, 2)(page)
      await tippe(page, '.legende')
    },
  },
  lohn: {
    async zeige(page) {
      await an(page, 'hart', { ...VOLL, leckerli: ['klette', 'klette', 'drehwurm'] })
      await page.evaluate(() => {
        window.__blech.gewinne()
        const l = window.__blech.lauf()
        l.lohn.posten.push({ art: 'leckerli', id: 'wurstzipfel' })
        window.__blech.setze(l)
      })
      await ruhe(page)
    },
  },
  'lohn-frage': {
    async zeige(page) {
      await an(page, 'kampf')
      await page.evaluate(() => window.__blech.gewinne())
      await ruhe(page)
      await tippe(page, '[data-weiter]')
    },
  },
  'lohn-karte': {
    async zeige(page) {
      await an(page, 'kampf')
      await page.evaluate(() => window.__blech.gewinne())
      await ruhe(page)
      await tippe(page, '.raster .karte')
    },
  },
  'lohn-boss': {
    async zeige(page) {
      await an(page, 'boss', VOLL)
      await page.evaluate(() => window.__blech.gewinne())
      await ruhe(page)
    },
  },
  stand: { zeige: (page) => an(page, 'stand', { ...VOLL, knochen: 130 }) },
  'stand-unten': {
    zeige: (page) => an(page, 'stand', { ...VOLL, knochen: 130 }).then(() => nachUnten(page)),
  },
  'stand-kaufen': {
    async zeige(page) {
      await an(page, 'stand', { ...VOLL, knochen: 20 })
      await tippe(page, '[data-ware="0"] button')
    },
  },
  // Jede Seltenheit nebeneinander, dazu Ausgebautes: Rahmen, Schild und Namen auf einen Blick
  'lohn-seltenheit': {
    async zeige(page) {
      await an(page, 'boss', { ...VOLL, relikte: STUFEN })
      await page.evaluate(() => {
        window.__blech.gewinne()
        const l = window.__blech.lauf()
        const wahl = [
          { id: 'wadenbeisser', plus: true },
          { id: 'wirbelwind', plus: false },
          { id: 'nichtZuBremsen', plus: true },
        ]
        l.lohn.posten = [
          { art: 'karte', wahl },
          { art: 'reliktWahl', wahl: ['tennisball', 'discokugel', 'goldzahn'] },
          { art: 'relikt', id: 'batterie' },
        ]
        window.__blech.setze(l)
      })
      await ruhe(page)
    },
  },
  ...Object.fromEntries(
    [false, true].map((unten) => [
      `stand-seltenheit${unten ? '-unten' : ''}`,
      {
        async zeige(page) {
          await an(page, 'stand', { ...VOLL, relikte: STUFEN })
          await page.evaluate(() => {
            const l = window.__blech.lauf()
            const ids = ['tennisball', 'discokugel', 'goldzahn']
            const relikte = l.stand.waren.filter((w) => w.art === 'relikt')
            relikte.forEach((w, i) => (w.id = ids[i]))
            for (const [i, w] of l.stand.waren.entries()) if (w.art === 'karte') w.plus = i % 2 === 0
            window.__blech.setze(l)
          })
          await ruhe(page)
          const zu = page.getByRole('button', { name: 'Verstanden' })
          if (await zu.isVisible()) await zu.click()
          if (unten) await nachUnten(page)
          await ruhe(page)
        },
      },
    ]),
  ),
  rast: { zeige: (page) => an(page, 'rast', { ...VOLL, relikte: RELIKTE.slice(0, 3) }) },
  'rast-gesperrt': {
    zeige: (page) => an(page, 'rast', { ...VOLL, deck: GROSSES_DECK.map((k) => ({ ...k, plus: true })) }),
  },
  'rast-danach': {
    async zeige(page) {
      await an(page, 'rast', { ...VOLL, relikte: RELIKTE.slice(0, 3) })
      await tippe(page, '[data-f=schlafen]')
    },
  },
  deckwahl: {
    async zeige(page) {
      await an(page, 'rast', { deck: GROSSES_DECK })
      await tippe(page, '[data-f=ueben]')
    },
  },
  'deckwahl-vergleich': {
    async zeige(page) {
      await an(page, 'rast', { deck: GROSSES_DECK })
      await tippe(page, '[data-f=ueben]')
      await tippe(page, '[data-karte=imVorbeirennen]')
    },
  },
  kiste: { zeige: (page) => an(page, 'kiste', VOLL) },
  'kiste-leer': { zeige: (page) => an(page, 'kiste').then(() => tippe(page, '.fuss .haupt')) },
  spur: { zeige: spur('waschstrasse', { kraft: 5 }) },
  'spur-lang': { zeige: spur('warmerToaster', VOLL) },
  'spur-fluch': { zeige: spur('dorfbrunnen', { knochen: 12 }) },
  'spur-danach': {
    async zeige(page) {
      await spur('fliessband', {})(page)
      await tippe(page, '[data-option="1"]')
    },
  },
  relikt: { zeige: (page) => unterwegs(1, 1)(page).then(() => tippe(page, '[data-relikt=werkzeugkasten]')) },
  leckerli: { zeige: (page) => unterwegs(1, 1)(page).then(() => tippe(page, '[data-leckerli="0"]')) },
  deck: {
    async zeige(page) {
      await lauf(page, { deck: GROSSES_DECK })
      await weiter(page)
      await tippe(page, '[data-f=deck]')
    },
  },
  karte: {
    async zeige(page) {
      await lauf(page, { deck: GROSSES_DECK })
      await weiter(page)
      await tippe(page, '[data-f=deck]')
      await tippe(page, '[data-karte=wadenbeisser]')
    },
  },
  menue: { zeige: (page) => unterwegs(1, 1)(page).then(() => tippe(page, '[data-f=menue]')) },
  aufgeben: {
    async zeige(page) {
      await unterwegs(1, 1)(page)
      await tippe(page, '[data-f=menue]')
      await page.getByRole('button', { name: 'Lauf aufgeben' }).click()
      await ruhe(page)
    },
  },
  // Der Kampf im Ablauf, mit Einführung; einzelne Lagen stehen unten bei der Musterseite.
  'spiel-kampf': { zeige: (page) => an(page, 'kampf').then(() => page.waitForTimeout(900)) },
  'spiel-kampf-spaeter': {
    async vorher(page) {
      await page.addInitScript(() =>
        localStorage.setItem('ronja-blechbeisser:test:fortschritt', '{"v":1,"einfuehrung":true}'),
      )
    },
    zeige: (page) => an(page, 'kampf', { ...VOLL, knochen: 87 }).then(() => page.waitForTimeout(900)),
  },
  'spiel-kampf-menue': {
    async zeige(page) {
      await an(page, 'kampf')
      await tippe(page, '.k-kopf [aria-label=Menü]')
    },
  },
  'ende-sieg': { zeige: ende(true) },
  'ende-sieg-unten': { zeige: (page) => ende(true)(page).then(() => nachUnten(page)) },
  'ende-schlaf': { zeige: ende(false, { eigenerSeed: true }) },
  sammlung: { zeige: (page) => ende(true)(page).then(() => zumTitel(page, 'Sammlung')) },
  'sammlung-relikte': {
    async zeige(page) {
      await ende(true)(page)
      await zumTitel(page, 'Sammlung')
      await tippe(page, '[data-reiter=relikte]')
    },
  },
  'sammlung-maschinen': {
    async zeige(page) {
      await an(page, 'kampf')
      await page.evaluate(() => window.__blech.gewinne())
      await ruhe(page)
      await page.goBack()
      await ruhe(page)
      await page.getByRole('button', { name: 'Zum Titel' }).click()
      await ruhe(page)
      await page.getByRole('button', { name: 'Sammlung' }).click()
      await tippe(page, '[data-reiter=maschinen]')
    },
  },
  letzte: { zeige: (page) => ende(false)(page).then(() => zumTitel(page, 'Letzte Läufe')) },
  'letzte-lauf': {
    async zeige(page) {
      await ende(false)(page)
      await zumTitel(page, 'Letzte Läufe')
      await tippe(page, '[data-lauf]')
    },
  },
  einstellungen: {
    async zeige(page) {
      await page.getByRole('button', { name: 'Einstellungen' }).click()
      await ruhe(page)
    },
  },
  meldung: {
    vorher: (page) =>
      page.addInitScript(() =>
        localStorage.setItem('ronja-blechbeisser:test:lauf', '{"zaehler":1,"lauf":{"v":0}}'),
      ),
    zeige: (page) =>
      page
        .locator('.meldung')
        .waitFor()
        .then(() => ruhe(page)),
  },
}
const SIEGER = { ronja: { laeufe: 9, siege: 4, beste: 700, gewonnen: 3 } }
const stand = (page, teil) =>
  page.addInitScript(
    (f) => localStorage.setItem('ronja-blechbeisser:test:fortschritt', JSON.stringify({ v: 1, ...f })),
    teil,
  )
const modus = async (page, name) => {
  await page.getByRole('button', { name }).click()
  await ruhe(page)
}
async function zumTitel(page, dann) {
  await page.getByRole('button', { name: /^(Zum Titel|Schluss)$/ }).click()
  await ruhe(page)
  await page.getByRole('button', { name: dann }).click()
  await ruhe(page)
}

/** Einzelne Kämpfe von der Musterseite (tests/muster), immer aus einem eigenen Bau: Name → Aufstellung und Handgriffe. */
const FUENF = ['schnapper', 'ducken', 'pirouette', 'rempler', 'anlauf']
const ZEHN = [...FUENF, 'wadenbeisser', 'deckenburg', 'schnueffeln', 'doppelschnapper', 'rufHera']
const taste = (t) => (page) => page.keyboard.press(t)
const DREI = ['toaster', 'waschmaschine', 'toaster']
const BAELLE = {
  hand: ['pBall', 'pHolen', 'ducken'],
  gegner: DREI,
  baelle: [...[0, 0, 1].map((i) => ['pBall', i]), ...Array(5).fill(['pBall', 2])],
}
const NASS = {
  hand: ['pFunke', 'pNass'],
  gegner: DREI,
  maschinen: [{ zustaende: { nass: 3 } }, { zustaende: { nass: 12, matt: 2, markiert: 1 } }, {}],
}
const FROST = {
  hand: ['pFrost', 'schnapper'],
  gegner: DREI,
  maschinen: [
    { zustaende: { frost: 4, matt: 2, markiert: 1 } },
    { zustaende: { eingefroren: 1, frost: 2 }, schwelle: 12 },
    {},
  ],
}
const ECHOS = { hand: ['pEcho', 'ducken'], gegner: DREI, echos: Array(8).fill('pEcho') }
const GRUBEN = {
  hand: ['pGraben', 'pTief', 'ducken'],
  gegner: DREI,
  fund: [1],
  gruben: [1, 1, 2, 2].map((n) => ['pTief', n]),
}
/** Vier Tafeln, so voll es geht */
const VIER = {
  gegner: ['toaster', 'waschmaschine', 'toaster', 'drohne'],
  maschinen: [
    { schutz: 12, zustaende: { matt: 12, markiert: 11, nass: 12 } },
    { schutz: 15, zustaende: { matt: 2, markiert: 1, biss: 13, nass: 9 } },
    { zustaende: { eingefroren: 1, matt: 1, frost: 11, nass: 13 }, schwelle: 12 },
    { schutz: 24, zustaende: { matt: 2, frost: 14, markiert: 13, nass: 14 }, schwelle: 18 },
  ],
}
/** Attribute an einer, zwei und vier Maschinen; die längsten Wörter zu viert */
const ATTRIBUTE = {
  1: { gegner: ['waschmaschine'], attribute: [['verbeult', 'stumpf']] },
  2: { gegner: ['toaster', 'waschmaschine'], attribute: [['fuersorglich'], ['rostig', 'ueberhitzt']] },
  4: {
    gegner: VIER.gegner,
    attribute: [
      ['fuersorglich', 'gepanzert'],
      ['reparierend', 'ueberhitzt'],
      ['anfeuernd', 'schuetzend'],
      ['verbeult', 'stachlig'],
    ],
  },
}
const KAEMPFE = {
  ...Object.fromEntries(
    Object.entries(ATTRIBUTE).map(([n, m]) => [`attribute-${n}`, [{ hand: FUENF, ...m }]]),
  ),
  'attribute-eines': [{ hand: FUENF, gegner: ['toaster'], attribute: [['robust']] }],
  'attribute-voll': [{ hand: FUENF, ...VIER, ...ATTRIBUTE[4] }],
  'attribute-ivy': [{ held: 'ivy', hand: FROST.hand, ...VIER, ...ATTRIBUTE[4] }],
  'attribute-hera': [{ held: 'hera', ...BAELLE, ...ATTRIBUTE[4] }],
  'attribute-lesen': [{ hand: FUENF, ...ATTRIBUTE[4] }, taste('1')],
  'attribute-traege': [{ hand: FUENF, gegner: ['toaster', 'waschmaschine'], attribute: [['traege'], []] }],
  'attribute-fenster': [
    { hand: FUENF, gegner: ['waschmaschine', 'toaster'], attribute: [['fuersorglich', 'traege'], []] },
    (page) => page.locator('.gegner').first().click(),
  ],
  'attribute-impuls': [
    { hand: ['ducken'], gegner: DREI, attribute: [['traege'], ['traege', 'anfeuernd'], ['traege']] },
    async (page) => {
      await page.locator('.k-zugende').click()
      await page.waitForTimeout(400)
    },
    true,
  ],
  hand1: [{ hand: ['schnapper'], gegner: ['toaster'] }],
  hand5: [{ hand: FUENF, gegner: ['toaster', 'waschmaschine'], leckerli: ['kauknochen'] }],
  hand10: [{ hand: ZEHN, gegner: ['toaster', 'drohne', 'toaster'], schwung: 6 }],
  namen: [
    {
      hand: ['ausVollemLauf', 'imVorbeirennen', 'schlechtesGewissen', 'nichtZuBremsen', 'kuschelkoenigin'],
      gegner: ['waschmaschine'],
    },
  ],
  seltenheit: [
    {
      hand: ['schnapper+', 'wadenbeisser', 'wirbelwind+', 'nichtZuBremsen', 'kuschelkoenigin+'],
      gegner: ['waschmaschine'],
      relikte: STUFEN.map((r) => r.id),
    },
  ],
  'seltenheit-relikt': [
    { hand: FUENF, gegner: ['waschmaschine'], relikte: STUFEN.map((r) => r.id) },
    (page) => page.locator('[data-relikt=goldzahn]').click(),
  ],
  ...Object.fromEntries(
    [6, 8, 10].flatMap((n) => {
      const hand = ZEHN.toReversed()
        .slice(0, n)
        .map((id, i) => (i % 3 === 2 ? id : `${id}+`))
      const muster = { hand, gegner: ['waschmaschine'] }
      return [
        [`seltenheit${n}`, [muster]],
        [`seltenheit${n}-gewaehlt`, [muster, taste('4')]],
      ]
    }),
  ),
  'seltenheit-lesen': [
    { hand: ['schnapper', 'wadenbeisser', 'nichtZuBremsen+'], gegner: ['waschmaschine'] },
    taste('3'),
  ],
  vier: [{ hand: FUENF, gegner: ['toaster', 'toaster', 'toaster', 'toaster'], schwung: 3 }],
  boss: [{ hand: FUENF, gegner: ['schnitter'], art: 'boss' }],
  werk: [{ hand: FUENF, gegner: ['werk'], art: 'boss', akt: 3 }],
  lesekarte: [{ hand: FUENF, gegner: ['toaster', 'waschmaschine'] }, taste('4')],
  lesekarte10: [{ hand: ZEHN, gegner: ['toaster', 'toaster', 'toaster', 'toaster'] }, taste('6')],
  angriff: [
    { hand: FUENF, gegner: ['waschmaschine'] },
    async (page) => {
      await page.keyboard.press('1')
      await page.keyboard.press('1')
      await page.waitForTimeout(230)
    },
    'bewegt',
  ],
  wahl: [
    { hand: ['schnueffeln', 'schnapper', 'ducken', 'anlauf'], gegner: ['waschmaschine'] },
    async (page) => {
      await page.keyboard.press('1')
      await page.keyboard.press('1')
      await page.getByRole('dialog').waitFor()
    },
  ],
  stapel: [
    { hand: FUENF, gegner: ['waschmaschine'], zug: ZEHN },
    (page) => page.locator('.k-stapel.zug').click(),
  ],
  maschine: [
    { hand: FUENF, gegner: ['waschmaschine'], maschinen: [{ zustaende: { matt: 2, markiert: 1 } }] },
    (page) => page.locator('.gegner').click(),
  ],
  hinweis: [{ hand: FUENF, gegner: ['toaster', 'toaster'], hinweise: true }],
  ...Object.fromEntries(
    [2, 3, 4, 5, 6, 7].map((n) => [
      `hinweis${n}`,
      [
        { hand: FUENF, gegner: ['toaster'], hinweise: true },
        async (page) => {
          for (let i = 1; i < n; i++) await page.locator('.k-hinweis .knopf:not(.leise)').click()
        },
      ],
    ]),
  ),
  'hinweis-karte': [{ hand: FUENF, gegner: ['waschmaschine'], hinweise: true }, taste('1')],
  ...Object.fromEntries(
    ['droht', 'mehrere', 'schwung', 'pirouette', 'bedingt', 'attribut', 'zustand', 'leckerli', 'stapel'].map(
      (t) => [
        `tipp-${t}`,
        [
          {
            ...{ hand: FUENF, gegner: ['toaster', 'waschmaschine'], schwung: 4, leckerli: ['wurstzipfel'] },
            ...{ zug: [], ablage: ZEHN, maschinen: [{ zustaende: { matt: 2 } }], tipps: [t] },
            attribute: [['verbeult'], ['anfeuernd']],
          },
        ],
      ],
    ),
  ),
  toedlich: [{ hand: FUENF, gegner: ['waschmaschine', 'waschmaschine'], kraft: 6, schutz: 0 }],
  sieg: [
    { hand: ['schnapper'], gegner: ['toaster'], maschinen: [{ kraft: 3 }] },
    async (page) => {
      await page.keyboard.press('1')
      await page.keyboard.press('1')
      await page.waitForTimeout(520)
    },
    true,
  ],
  eigenheit: [
    {
      held: 'gaius',
      hand: ['schulterstoss', 'tuerEindruecken+', 'uebergewicht', 'anlehnen'],
      gegner: ['toaster'],
    },
    taste('1'),
  ],
  'eigenheit-wort': [
    { held: 'gaius', hand: ['schulterstoss', 'imWegStehen'], gegner: ['toaster'] },
    async (page) => {
      await page.keyboard.press('1')
      await page.locator('button.begriff').first().click()
    },
  ],
  'eigenheit-yuki': [
    {
      held: 'yuki',
      hand: ['kabelsalat', 'nasserLappen', 'aufwischen+', 'glatt', 'nassePfote'],
      gegner: ['toaster'],
    },
    taste('2'),
  ],
  gaius: [{ held: 'gaius', hand: ['pRempler', 'ducken'], gegner: ['waschmaschine'], schutz: 16 }],
  hera: [{ held: 'hera', ...BAELLE }],
  'hera-fenster': [{ held: 'hera', ...BAELLE }, (page) => page.locator('.k-zeichen').click()],
  'hera-vier': [{ held: 'hera', ...BAELLE, gegner: VIER.gegner }],
  yuki: [{ held: 'yuki', ...NASS }],
  'yuki-vier': [{ held: 'yuki', hand: NASS.hand, ...VIER }],
  'yuki-funken': [{ held: 'yuki', ...NASS }, taste('1')],
  ivy: [{ held: 'ivy', ...FROST }],
  'ivy-vier': [{ held: 'ivy', hand: FROST.hand, ...VIER }],
  'ivy-lesen': [{ held: 'ivy', ...FROST }, taste('2')],
  'ivy-fenster': [{ held: 'ivy', ...FROST }, (page) => page.locator('.k-tafel').click()],
  ava: [{ held: 'ava', ...ECHOS }],
  'ava-fenster': [{ held: 'ava', ...ECHOS }, (page) => page.locator('.k-zeichen').click()],
  tschiggi: [{ held: 'tschiggi', ...GRUBEN }],
  'tschiggi-fenster': [{ held: 'tschiggi', ...GRUBEN }, (page) => page.locator('.k-zeichen').click()],
  'tschiggi-lesen': [{ held: 'tschiggi', ...GRUBEN }, taste('2')],
}
for (const [name, [muster, zeige, bewegt]] of Object.entries(KAEMPFE)) {
  ANSICHTEN[`kampf-${name}`] = {
    muster,
    async zeige(page) {
      await page.locator('.kampf[data-spielt="nein"]').waitFor()
      await page.waitForTimeout(900)
      await zeige?.(page)
      if (!bewegt) await page.waitForTimeout(500)
    },
  }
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
const musterDir = mkdtempSync(join(tmpdir(), 'blechbeisser-muster-'))
let server
let musterServer
let browser
let fehler = 0
try {
  let url = process.env.BLECH_URL?.replace(/\/*$/, '/')
  if (!url && bilder.some((b) => !b.ansicht.muster)) {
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
  let musterUrl
  if (bilder.some((b) => b.ansicht.muster)) {
    const configFile = join(root, 'tests/muster/vite.config.ts')
    await build({ configFile, logLevel: 'error', build: { outDir: musterDir, emptyOutDir: true } })
    musterServer = await preview({
      configFile,
      logLevel: 'error',
      build: { outDir: musterDir },
      preview: { port: 0, host: '127.0.0.1' },
    })
    musterUrl = musterServer.resolvedUrls.local[0]
  }
  browser = await browserArt.launch()
  const offen = [...bilder]
  const arbeite = async () => {
    for (let b = offen.shift(); b; b = offen.shift()) await fotografiere(b)
  }
  const fotografiere = async ({ name, ansicht, width, height }) => {
    const kontext = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: width < 1000,
      serviceWorkers: 'block',
    })
    const page = await kontext.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => {
      fehler++
      console.error(`${name}: ${e}`)
    })
    try {
      await ansicht.vorher?.(page)
      await page.goto(
        ansicht.muster
          ? `${musterUrl}?m=${encodeURIComponent(JSON.stringify(ansicht.muster))}`
          : `${url}?test`,
      )
      await ansicht.zeige(page)
      await page.screenshot({ path: join(ziel, `${name}.png`) })
      console.log(join(ordner, `${name}.png`))
    } catch (e) {
      fehler++
      console.error(`${name}: ${e.message}`)
    }
    await kontext.close()
  }
  await Promise.all([1, 2, 3].map(arbeite))
} finally {
  await browser?.close()
  await server?.close()
  await musterServer?.close()
  for (const d of [outDir, musterDir]) rmSync(d, { recursive: true, force: true })
}
process.exit(fehler ? 1 : 0)
