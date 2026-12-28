// Abnahme Etappe 2 je Hund (Spec §13.2 und §13.7) und mit Ständen aus Etappe 1: neu laden mitten im Kampf mit der eigenen
// Mechanik auf dem Feld, Lesen spielt nie, alte Läufe gehen weiter. Ganze Läufe stehen in laeufe.spec.ts und zusammenspiel.spec.ts.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { HELDEN, KARTEN, MASCHINEN, RELIKTE } from '../../src/daten/index.ts'
import { tu } from '../../src/sim/lauf.ts'
import type { HeldId, Kampf, Lauf } from '../../src/sim/typen.ts'
import { AKT, TITEL } from '../../src/ui/texte.ts'
import { expect, test } from './ablage.ts'
import { AUCH_LIVE, nurLokalAusser } from './fremd.ts'
import { gespeichert, kampfschritt, kampfseite, planeSchritt, spieleKampf } from './kampfhilfe.ts'
import { test as mustertest } from './muster.ts'
import { knopf, lauf, spieleLauf, tippe } from './schirmhilfe.ts'

// eslint-disable-next-line no-empty-pattern
test.beforeEach(({}, info) => test.skip(...nurLokalAusser(info)))
test.use({ viewport: { width: 360, height: 640 } })
mustertest.use({ viewport: { width: 360, height: 640 } })

/** Einmal vor dem ersten Laden ins Testfach gelegt */
const lege = (page: Page, daten: Record<string, unknown>) =>
  page.addInitScript((d) => {
    if (location.protocol === 'about:' || sessionStorage.gelegt) return
    sessionStorage.gelegt = 'ja'
    for (const [k, w] of Object.entries(d))
      localStorage.setItem(k.replace('ronja-blechbeisser:', 'ronja-blechbeisser:test:'), JSON.stringify(w))
  }, daten)

// ---------- Neu laden mitten im Kampf ----------
const irgendwo = (k: Kampf, z: string) => k.gegner.some((g) => g.kraft > 0 && (g.zustaende[z] ?? 0) > 0)
/** Diese Hand wird der Reihe nach gespielt; danach muss die Mechanik des Hundes auf dem Feld sein. */
const MECHANIK: Record<HeldId, { hand: string[]; da: (k: Kampf) => boolean }> = {
  ronja: { hand: ['ducken', 'anlauf', 'schnapper'], da: (k) => k.schwung >= 3 && k.schutz > 0 },
  gaius: {
    hand: ['hinsetzen', 'winterspeck', 'schulterstoss'],
    da: (k) => k.schutz > 0 && (k.zustaende.erholung ?? 0) > 0,
  },
  hera: { hand: ['gelberBall', 'igelball', 'medizinball'], da: (k) => k.baelle?.length === 3 },
  yuki: { hand: ['pfuetze', 'nassePfote', 'undicht'], da: (k) => irgendwo(k, 'nass') },
  ivy: {
    hand: ['eiszeit', 'schneegestoeber', 'eishauch'],
    da: (k) => irgendwo(k, 'eingefroren') && irgendwo(k, 'frost'),
  },
  ava: { hand: ['anheulen', 'refrain', 'luftAnhalten'], da: (k) => k.echos?.length === 2 },
  tschiggi: { hand: ['einbuddeln', 'lochBuddeln', 'schaufelhieb'], da: (k) => (k.gruben?.length ?? 0) > 0 },
}

/** Alles, was der Kampfschirm sagt: Texte, Vorlesetexte, Zustände, Bilder der Dinge auf dem Feld */
const anzeige = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        [
          ...['.k-hand .karte', '.k-puste', '.k-stapel', '.k-tafel', '.k-tafel .zustand', '.schwungleiste'],
          ...['.k-zeichen', '.k-zeichen img', '.k-relikte > *', '.k-zugende', '.gegner', '.gegner .zustand'],
          ...['.gegner .absicht', '.gegner .balken', '.gegner .thermometer', '.g-baelle', '.g-baelle img'],
        ].join(),
      ),
    ].map((e) =>
      [
        e.className,
        e.getAttribute('aria-label'),
        e.getAttribute('data-n'),
        e.getAttribute('src'),
        (e as HTMLElement).hidden,
        e.textContent,
      ].join(' | '),
    ),
  )

for (const [held, { hand, da }] of Object.entries(MECHANIK) as [HeldId, (typeof MECHANIK)[HeldId]][])
  test(
    `${held}: mitten im Kampf neu geladen, gleicher Zustand, gleiche Anzeige, gleiches Ende`,
    AUCH_LIVE,
    async ({ page, konsole }) => {
      void konsole
      test.setTimeout(300_000)
      await lege(page, { 'ronja-blechbeisser:fortschritt': { v: 1, einfuehrung: true } })
      await page.goto('./?test')
      await page.evaluate((h) => {
        const b = window.__blech!
        const l = b.neu({ seed: 'NEULADEN', held: h })
        for (const k of l.weg.knoten) if (k.reihe === 1) k.art = 'kampf'
        b.setze({ ...l, kraft: 500, maxKraft: 500 })
      }, held)
      await tippe(knopf(page, AKT.los))
      await tippe(page.locator('[data-lage=moeglich]').first())
      await expect(page.locator('.kampf')).toBeVisible()
      // Feste Hand aus echten Karten; die Maschinen halten lange genug durch, dass alles zurückkommt.
      await page.evaluate((ids) => {
        const b = window.__blech!
        const l = b.lauf()!
        const k = l.kampf!
        k.hand = [...ids, ...ids].map((id) => ({ nr: k.naechsteNr++, id, plus: false }))
        k.puste = 9
        for (const g of k.gegner) g.kraft = g.maxKraft = 60
        b.setze(l)
      }, hand)
      await page.waitForTimeout(380)
      for (const id of hand) {
        await kampfschritt(page, id)
        while ((await lauf(page))!.kampf!.wahl) await kampfschritt(page)
      }
      await kampfseite(page).ruhe()
      const vorher = (await lauf(page))!
      expect(da(vorher.kampf!), JSON.stringify(vorher.kampf)).toBe(true)
      const sah = await anzeige(page)
      expect(sah.length).toBeGreaterThan(8)

      await page.reload()
      await kampfseite(page).ruhe()
      expect(await lauf(page)).toEqual(vorher)
      expect(await gespeichert(page)).toEqual(vorher)
      expect(await anzeige(page)).toEqual(sah)

      // Ohne Neuladen gerechnet, mit denselben Befehlen: Es endet genau gleich.
      let soll: Lauf = vorher
      let befehle = 0
      for (; soll.phase === 'kampf'; befehle++) soll = tu(soll, planeSchritt(soll)).lauf
      expect(soll.phase).toBe('lohn')
      expect(await spieleKampf(page)).toBe(befehle)
      expect(await lauf(page)).toEqual(soll)
    },
  )

// ---------- Lesen spielt nie ----------
const LAGEN = {
  hera: { baelle: [['gelberBall', 0]] as [string, number][] },
  yuki: { maschinen: [{ zustaende: { nass: 3 } }] },
  ivy: { maschinen: [{ zustaende: { frost: 3 } }] },
  ava: { echos: ['anheulen'] },
  tschiggi: { gruben: [['schaufelhieb', 1]] as [string, number][], fund: [1] },
}
for (const held of Object.keys(HELDEN) as HeldId[])
  mustertest(
    `${held}: Ein Tipp auf jede eigene Karte und Gleiten über die Hand spielen nichts`,
    async ({ kampf }) => {
      mustertest.setTimeout(150_000)
      const { page } = kampf
      const karten = Object.values(KARTEN).filter((k) => k.held === held && k.kosten !== null)
      expect(karten.length).toBeGreaterThanOrEqual(29)
      for (let ab = 0; ab < karten.length; ab += 10) {
        const hand = karten.slice(ab, ab + 10).map((k) => k.id)
        await page.evaluate(() => sessionStorage.clear()).catch(() => {})
        await kampf.oeffne({
          held,
          hand,
          gegner: ['waschmaschine'],
          puste: 9,
          schutz: 12,
          ...(LAGEN as Record<string, object>)[held],
        })
        for (let i = 0; i < hand.length; i++) {
          await kampf.tippe(i)
          const { nr } = (await kampf.kampf()).hand[i]!
          await expect(kampf.lesekarte).toHaveAttribute('data-nr', String(nr))
        }
        const erste = await kampf.punkt(0)
        const letzte = await kampf.punkt(hand.length - 1)
        for (const schritte of [40, 6, 2]) {
          await page.mouse.move(erste.x, erste.y)
          await page.mouse.down()
          await page.mouse.move(letzte.x, letzte.y + 10, { steps: schritte })
          await page.mouse.move(erste.x, erste.y - 8, { steps: schritte })
          await page.mouse.up()
        }
        await page.waitForTimeout(400)
        expect(await kampf.befehle()).toEqual([])
        expect(await kampf.abgelehnt()).toEqual([])
      }
    },
  )

// ---------- Läufe aus Etappe 1 ----------
for (const [name, bis] of Object.entries({
  // Drei Orte weiter; vom Lohn weg; aus der offenen Wahl in Akt 3 bis zum Sieg
  weg: (l, start) => l.phase === 'weg' && l.zaehler.reihen >= start.zaehler.reihen + 3,
  lohn: (l, start) => l.phase === 'weg' && l.zaehler.reihen >= start.zaehler.reihen + 2,
  wahl: (l) => l.phase === 'sieg',
} satisfies Record<string, (l: Lauf, start: Lauf) => boolean>))
  test(
    `Lauf aus Etappe 1 (${name}): lädt unverändert und lässt sich weiterspielen`,
    AUCH_LIVE,
    async ({ page, konsole }) => {
      void konsole
      test.setTimeout(600_000)
      const daten = JSON.parse(readFileSync(`tests/fixtures/etappe-1/${name}.json`, 'utf8')) as Record<
        string,
        unknown
      >
      const alt = (daten['ronja-blechbeisser:lauf'] as { lauf: Lauf }).lauf
      await lege(page, { 'ronja-blechbeisser:fortschritt': { v: 1, einfuehrung: true }, ...daten })
      await page.goto('./?test')
      await tippe(page.getByRole('button', { name: new RegExp(`^${TITEL.weiter}`) }))
      expect(await lauf(page)).toEqual(alt)
      // Nur damit der Lauf sicher so weit kommt; geladen ist er schon unverändert.
      await page.evaluate(() => {
        const b = window.__blech!
        b.setze({ ...b.lauf()!, kraft: 900, maxKraft: 900 })
      })
      await page.waitForTimeout(380)
      await spieleLauf(
        page,
        () => spieleKampf(page),
        (l) => bis(l, alt),
      )
      expect((await lauf(page))!.zaehler.reihen).toBeGreaterThan(alt.zaehler.reihen)
    },
  )

// ---------- Alles gesehen ----------
test('Sammlung mit allen Hunden und Maschinen: Jeder Name bleibt in seiner Kachel', async ({
  page,
  konsole,
}) => {
  void konsole
  const gesehen = {
    karten: Object.keys(KARTEN),
    relikte: Object.keys(RELIKTE),
    maschinen: Object.keys(MASCHINEN),
  }
  await lege(page, { 'ronja-blechbeisser:fortschritt': { v: 1, einfuehrung: true, gesehen } })
  await page.goto('./?test')
  await tippe(knopf(page, TITEL.sammlung))
  // 430 breit sind es vier Spalten, die Kacheln also noch schmaler.
  for (const width of [360, 430]) {
    await page.setViewportSize({ width, height: 800 })
    for (const [art, alle] of Object.entries(gesehen)) {
      await tippe(page.locator(`[data-reiter=${art}]`))
      await expect(page.locator('.raster > *')).toHaveCount(alle.length)
      await expect(page.locator('.umriss')).toHaveCount(0)
      const zuBreit = await page.locator('.warending').evaluateAll((kacheln) =>
        kacheln
          .filter((k) => {
            const text = document.createRange()
            text.selectNodeContents(k.querySelector('span')!)
            const [t, r] = [text.getBoundingClientRect(), k.getBoundingClientRect()]
            return t.left < r.left + 4 || t.right > r.right - 4
          })
          .map((k) => k.textContent),
      )
      expect(zuBreit, `${art}, ${width} breit`).toEqual([])
    }
  }
})
