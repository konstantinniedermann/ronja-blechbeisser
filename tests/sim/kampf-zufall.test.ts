// Viele Kämpfe mit zufälligen erlaubten Befehlen, das schnelle Kopieren und die Geschwindigkeit
import { describe, expect, it, vi } from 'vitest'
import { KARTEN, karte, LECKERLI, MASCHINEN, RELIKTE } from '../../src/daten/index.ts'
import { absichten, erlaubtKampf, probiere } from '../../src/sim/kampf.ts'
import { kopiere } from '../../src/sim/kopie.ts'
import type { Karte, Lauf } from '../../src/sim/typen.ts'
import { ganz, mische, stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { type Probe, probe } from './hilfe-kampf.ts'
import { frist, MINDESTTEMPO } from '../../tools/grenzen.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))

const alleKarten = (l: Lauf): Karte[] => {
  const k = l.kampf!
  return [
    ...[k.hand, k.zug, k.ablage, k.verbraucht].flat(),
    ...k.gegner.flatMap((g) => g.eingesaugt?.karten ?? []),
    ...[...(k.baelle ?? []), ...(k.gruben ?? [])].map((liegt) => liegt.karte),
    ...k.rest.flatMap((a) => (a.abschluss ? [a.abschluss.karte] : [])),
    ...k.rest.flatMap((a) => (a.schritt?.art === 'aufDieHand' ? [a.schritt.karte] : [])),
  ]
}

/** Prüft, was nach jedem Befehl gelten muss. `soll`: Nummern aller Karten, die es geben muss */
function pruefe(p: Probe, soll: Set<number>): void {
  const { l } = p
  const k = l.kampf!
  if (l.phase === 'kampf') {
    const nrn = alleKarten(l).map((c) => c.nr)
    expect(new Set(nrn).size).toBe(nrn.length)
    expect(new Set(nrn)).toEqual(soll)
    expect(erlaubtKampf(l).length).toBeGreaterThan(0)
    expect(p.g.length).toBeGreaterThan(0)
    expect(k.wahl !== null || k.rest.length === 0).toBe(true)
  }
  const zahlen = [l.kraft, k.puste, k.schwung, k.schutz, ...Object.values(k.zustaende)]
  for (const g of k.gegner) zahlen.push(g.kraft, g.schutz, ...Object.values(g.zustaende))
  for (const n of zahlen) expect(Number.isInteger(n) && n >= 0).toBe(true)
  expect(k.schwung).toBeLessThanOrEqual(10)
  expect(k.hand.length).toBeLessThanOrEqual(10)
  expect(p.g.length).toBeLessThanOrEqual(4)
  expect(l.kraft).toBeLessThanOrEqual(l.maxKraft)
  expect(JSON.parse(JSON.stringify(l))).toEqual(l)
}

it(
  '500 zufällige Kämpfe: keine Karte geht verloren, nichts wird negativ, jeder endet',
  { timeout: frist(120_000) },
  () => {
    const w = { zufall: stroeme('KAEMPFE') }
    const zieh = <T>(liste: readonly T[], n: number) =>
      Array.from({ length: n }, () => waehleAus(w, 'weg', liste))
    const karten = Object.keys(KARTEN).filter((id) => !id.startsWith('wucht'))
    // Nur Maschinen, die angreifen: Sonst kann ein Kampf ohne Angriffskarten wirklich ewig dauern.
    const maschinen = Object.values(MASCHINEN)
      .filter((m) => Object.values(m.zuege).some((zug) => zug.tu.some((b) => b.t === 'angriff')))
      .map((m) => m.id)
    const relikte = Object.keys(RELIKTE)
    const gesehen = new Set<string>()
    const enden = { lohn: 0, niederlage: 0 }
    for (let i = 0; i < 500; i++) {
      const p = probe({
        seed: `K${i}`,
        deck: zieh(karten, ganz(w, 'weg', 8, 25)).map((id) => (ganz(w, 'weg', 0, 2) === 0 ? `${id}+` : id)),
        gegner: zieh(maschinen, ganz(w, 'weg', 1, 4)),
        relikte: [...new Set(zieh(relikte, ganz(w, 'weg', 0, 5)))],
        leckerli: zieh(Object.keys(LECKERLI), 2),
        art: ganz(w, 'weg', 0, 1) ? 'normal' : 'boss',
        stufe: ganz(w, 'weg', 0, 10),
      })
      for (const g of p.g) g.kraft = Math.ceil(g.kraft / ganz(w, 'weg', 1, 8))
      const soll = new Set(alleKarten(p.l).map((c) => c.nr))
      let befehle = 0
      pruefe(p, soll)
      while (p.l.phase === 'kampf') {
        expect(++befehle).toBeLessThan(3000)
        const vorher = p.l
        const b = waehleAus(w, 'weg', erlaubtKampf(p.l))
        // Bots sehen denselben Zustand wie das Spiel.
        const ohneEreignisse = probiere(p.l, b)
        const talent = b.art === 'spiele' ? vorher.kampf!.hand.find((c) => c.nr === b.nr) : undefined
        expect(p.tu(b)).toBe(true)
        expect(ohneEreignisse).toEqual(p.l)
        if (talent && karte(talent.id, talent.plus).art === 'talent') soll.delete(talent.nr)
        for (const e of p.e) {
          gesehen.add(e.art)
          if (e.art === 'karteNeu') soll.add(e.karte.nr)
        }
        if (p.l.phase === 'kampf' && befehle % 5 === 0) {
          // Dieselbe sichtbare Lage: anderer Zufall, andere Reihenfolge im Nachziehstapel
          const gezeigt = [...absichten(p.l)]
          for (let v = 0; v < 3; v++) {
            const q = structuredClone(p.l)
            q.zufall.kampf = ganz(w, 'orte', 0, 0xffffffff)
            q.kampf!.zug = mische(w, 'orte', q.kampf!.zug)
            expect([...absichten(q)]).toEqual(gezeigt)
          }
        }
        pruefe(p, soll)
      }
      enden[p.l.phase as 'lohn' | 'niederlage']++
    }
    expect(enden.lohn).toBeGreaterThan(25)
    expect(enden.niederlage).toBeGreaterThan(25)
    // Belegt, dass die Kämpfe wirklich alles streifen.
    for (const art of ['wahlOffen', 'eingesaugt', 'karteZurueck', 'geplatzt', 'gegnerNeu', 'gegnerPhase']) {
      expect(gesehen).toContain(art)
    }
  },
)

describe('kopiere', () => {
  const beispiel = () => {
    const p = probe({
      gegner: ['kehrmaschine', 'maehroboter'],
      deck: Array<string>(12).fill('schnueffeln'),
      relikte: ['kauseil'],
      leckerli: ['stock'],
      zustaende: { biss: 1 },
    }).zugEnde()
    return p.spiele('schnueffeln').l
  }
  /** Alle Objekte und Listen in einem Wert */
  const teile = (v: unknown, menge = new Set<unknown>()): Set<unknown> => {
    if (typeof v === 'object' && v !== null && !menge.has(v)) {
      menge.add(v)
      for (const w of Object.values(v)) teile(w, menge)
    }
    return menge
  }

  it('gleicht structuredClone und teilt nichts ausser dem Weg im Kampf', () => {
    const l = beispiel()
    expect([l.kampf!.wahl === null, l.kampf!.rest.length > 0]).toEqual([false, true])
    const neu = kopiere(l)
    expect(neu).toEqual(structuredClone(l))
    expect(Object.keys(neu).sort()).toEqual(Object.keys(l).sort())
    const alt = teile({ ...l, weg: null })
    for (const teil of teile({ ...neu, weg: null })) expect(alt.has(teil)).toBe(false)
    expect(neu.weg).toBe(l.weg)
  })

  it('ausserhalb des Kampfs ist auch der Weg eine Kopie', () => {
    const l: Lauf = { ...beispiel(), phase: 'weg', kampf: null }
    const neu = kopiere(l)
    expect(neu).toEqual(structuredClone(l))
    const alt = teile(l)
    for (const teil of teile(neu)) expect(alt.has(teil)).toBe(false)
  })
})

it('tu lässt den übergebenen Lauf, wie er ist', () => {
  const p = probe({ gegner: ['kehrmaschine', 'toaster'], hand: ['schnueffeln', 'rufAva', 'wirbelwind'] })
  for (const b of [...erlaubtKampf(p.l)]) {
    const vorher = p.l
    const eingefroren = structuredClone(vorher)
    p.tu(b)
    expect(vorher).toEqual(eingefroren)
    p.l = vorher
  }
})

it('ein Bot schafft genug Karten je Sekunde', () => {
  const p = probe({
    gegner: ['puppe', 'toaster', 'toaster'],
    deck: Array<string>(20).fill('schnapper'),
    hand: ['schnapper', 'ducken', 'pirouette', 'anlauf', 'doppelschnapper'],
    zug: Array<string>(15).fill('schnapper'),
    relikte: ['kuscheldecke', 'kauseil', 'brummkreisel', 'megafon', 'tennisball', 'flickendecke'],
    zustaende: { biss: 1, zugluft: 1, leitwoelfin: 5 },
    schwung: 5,
  })
  p.l.weg.knoten = Array.from({ length: 45 }, (_, i) => ({ reihe: i, spalte: 0, art: 'kampf', nach: [0, 1] }))
  const befehle = erlaubtKampf(p.l).filter((b) => b.art === 'spiele')
  const miss = (n: number) => {
    const start = performance.now()
    for (let i = 0; i < n; i++) probiere(p.l, befehle[i % befehle.length]!)
    return Math.round((n / (performance.now() - start)) * 1000)
  }
  miss(5000)
  const jeSekunde = Math.max(miss(20_000), miss(20_000), miss(20_000))
  // Ziel sind 50 000. Die Schwelle liegt tiefer, damit ein ausgelasteter Rechner den Test nicht umwirft.
  expect(jeSekunde).toBeGreaterThan(MINDESTTEMPO)
})
