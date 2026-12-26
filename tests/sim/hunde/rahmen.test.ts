// Gerüste für Orte, Schalter und Regeln eines Hundes, dazu Zufallskämpfe mit allen neuen Bausteinen
import { istEigen } from '../../daten/herkunft.ts'
import { afterEach, describe, expect, it } from 'vitest'
import { gib, puste, schutz, z } from '../../../src/daten/bausteine.ts'
import { GEBIETE, GRUPPEN, HELDEN, KARTEN, RELIKTE, SCHALTER } from '../../../src/daten/index.ts'
import { suchbot } from '../../../src/sim/bots/suchbot.ts'
import { spielerin } from '../../../src/sim/bots/spielerin.ts'
import { zufallsbot } from '../../../src/sim/bots/zufallsbot.ts'
import type { Bot } from '../../../src/sim/bots/spiele.ts'
import { neuerLauf } from '../../../src/sim/lauf.ts'
import { reliktRegel } from '../../../src/sim/lohn.ts'
import type { HeldId, Karte, Lauf } from '../../../src/sim/typen.ts'
import { baueWeg } from '../../../src/sim/weg.ts'
import { ganz, stroeme, waehleAus } from '../../../src/sim/zufall.ts'
import { pruefeLauf } from '../../../src/ui/laufpruefung.ts'
import { frist } from '../../../tools/grenzen.ts'
import { probe, relikt } from './hilfe.ts'
import './proben.ts'

describe('Ort als dritte Quelle', () => {
  afterEach(() => {
    delete GEBIETE.probeort
    delete GRUPPEN.ortboss
    delete GRUPPEN.ortkampf
  })
  const stelleOrtAuf = () => {
    GEBIETE.probeort = {
      id: 'probeort',
      akt: 1,
      name: 'P',
      bilder: { kampf: 'garten', boss: 'obst' },
      haken: [
        { wann: 'zugBeginn', jede: 3, tu: [gib('markiert', z(2)), gib('markiert', z(2), 'alle')] },
        { wann: 'kampfBeginn', tu: [schutz(z(4))] },
      ],
    }
    GRUPPEN.ortboss = { id: 'ortboss', akt: 1, art: 'boss', maschinen: ['puppe'], gebiet: 'probeort' }
    GRUPPEN.ortkampf = { id: 'ortkampf', akt: 1, art: 'normal', maschinen: ['puppe'], gebiet: 'probeort' }
  }

  it('wirkt nach den Relikten, zählt je Kampf, trifft beide Seiten', () => {
    stelleOrtAuf()
    relikt('beginnP', [{ wann: 'zugBeginn', jede: 3, tu: [puste(z(1))] }])
    const p = probe({ relikte: ['beginnP'] })
    p.l.gebiet = 'probeort'
    p.zugEnde()
    expect(p.finde('ausgeloest')).toEqual([])
    p.zugEnde().zugEnde()
    // Der erste Zug begann, bevor der Ort feststand: Das Relikt zählt darum einen Zug weiter.
    expect(p.finde('ausgeloest').at(-1)).toEqual({ art: 'ausgeloest', quelle: 'ort', id: 'probeort' })
    expect([p.k.zustaende.markiert, p.g0.zustaende.markiert]).toEqual([2, 2])
  })

  it('kommt nur in Frage, wenn es offen ist; ohne Auswahl wird nicht gewürfelt', () => {
    const ohne = neuerLauf({ seed: 'ORT', held: 'ronja', stufe: 0, frei: [] })
    stelleOrtAuf()
    expect(neuerLauf({ seed: 'ORT', held: 'ronja', stufe: 0, frei: [] })).toEqual(ohne)
    const zaehle = { neu: 0, alt: 0 }
    for (let i = 0; i < 200; i++) {
      const l: Lauf = { ...structuredClone(ohne), zufall: stroeme(`O${i}`), gebiete: ['probeort'] }
      l.weg = baueWeg(l)
      const neu = l.gebiet === 'probeort'
      zaehle[neu ? 'neu' : 'alt']++
      expect(GRUPPEN[l.weg.boss]?.gebiet).toBe(l.gebiet)
    }
    expect(zaehle.neu).toBeGreaterThan(70)
    expect(zaehle.alt).toBeGreaterThan(70)
  })
})

it('Schalter zählen wie Relikte, im Kampf und am Weg', () => {
  SCHALTER.napfP = { id: 'napfP', name: 'P', regeln: { pusteJeZug: 1, keinSchlafen: 1 } }
  const p = probe()
  p.l.schalter = ['napfP']
  expect([p.zugEnde().k.puste, reliktRegel(p.l, 'keinSchlafen')]).toEqual([4, 1])
  delete SCHALTER.napfP
})

/** Jede Karte liegt an genau einer Stelle. */
const alleKarten = (l: Lauf): Karte[] => {
  const k = l.kampf!
  return [
    ...[k.hand, k.zug, k.ablage, k.verbraucht].flat(),
    ...k.gegner.flatMap((g) => g.eingesaugt?.karten ?? []),
    ...[...(k.baelle ?? []), ...(k.gruben ?? [])].map((x) => x.karte),
    ...k.rest.flatMap((a) => [
      ...(a.abschluss ? [a.abschluss.karte] : []),
      ...(a.schritt?.art === 'aufDieHand' ? [a.schritt.karte] : []),
    ]),
  ]
}

const HUNDE: HeldId[] = ['gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi']
const BOTS: [string, number, (seed: string) => Bot][] = [
  ['Zufallsbot', 150, (seed) => zufallsbot(seed, 0.9)],
  ['Spielerin', 30, () => spielerin('umsichtig')],
  ['Suchbot', 60, (seed) => suchbot('frei', seed)],
]
it.each(BOTS)(
  '%s: zufällige Kämpfe mit allen Proben enden, keine Karte geht verloren, jeder Stand ist ladbar',
  { timeout: frist(120_000) },
  (_, anzahl, bot) => {
    const w = { zufall: stroeme('HUNDE') }
    const zieh = (liste: readonly string[], n: number) =>
      Array.from({ length: n }, () => waehleAus(w, 'weg', liste))
    // Die echten Karten der Hunde prüft jeder in seiner Datei. «ewig» aus den Kampfproben gibt es hier nicht: Es spielt sich selbst endlos.
    const karten = Object.keys(KARTEN).filter(
      (id) => id !== 'ewig' && !id.startsWith('wucht') && !istEigen(KARTEN[id]),
    )
    const relikte = Object.keys(RELIKTE).filter((id) => !istEigen(RELIKTE[id]))
    const gesehen = new Set<string>()
    for (let i = 0; i < anzahl; i++) {
      const held = HUNDE[i % HUNDE.length] as HeldId
      expect(HELDEN[held]).toBeDefined()
      const p = probe({
        held,
        seed: `H${i}`,
        deck: zieh(karten, 18),
        gegner: zieh(
          ['dreier', 'viermal', 'markierer', 'phasig', 'mikro', 'toaster', 'kehrmaschine'],
          ganz(w, 'weg', 1, 3),
        ),
        relikte: [...new Set(zieh(relikte, 4))],
      })
      for (const g of p.g) g.kraft = Math.ceil(g.kraft / 3)
      const spieler = bot(`H${i}`)
      const soll = new Set(alleKarten(p.l).map((c) => c.nr))
      for (let n = 0; p.l.phase === 'kampf' && n < 400; n++) {
        const b = spieler.waehle(p.l)
        const talent = b.art === 'spiele' ? p.k.hand.find((c) => c.nr === b.nr) : undefined
        expect(p.tu(b)).toBe(true)
        if (talent && KARTEN[talent.id]?.art === 'talent') soll.delete(talent.nr)
        for (const e of p.e) {
          gesehen.add(e.art)
          if (e.art === 'karteNeu') soll.add(e.karte.nr)
        }
        if (p.l.phase !== 'kampf') break
        const nrn = alleKarten(p.l).map((c) => c.nr)
        expect(new Set(nrn).size).toBe(nrn.length)
        expect(new Set(nrn)).toEqual(soll)
        expect(p.k.hand.length).toBeLessThanOrEqual(10)
        expect(p.k.wahl !== null || p.k.rest.length === 0).toBe(true)
        for (const x of [...(p.k.baelle ?? []), ...(p.k.echos ?? [])])
          if (x.ziel !== null) expect(p.g.map((g) => g.nr)).toContain(x.ziel)
        const zahlen = [p.k.puste, p.k.schutz, p.l.kraft, ...p.g.flatMap((g) => Object.values(g.zustaende))]
        for (const x of zahlen) expect(Number.isInteger(x) && x >= 0).toBe(true)
      }
      expect(pruefeLauf(p.l)).toBeNull()
    }
    for (const art of [
      'rempelt',
      'ballLiegt',
      'ballZurueck',
      'kurzschluss',
      'eingefroren',
      'aufgetaut',
      'schwelle',
    ])
      expect(gesehen).toContain(art)
    for (const art of ['echoWartet', 'echoHallt', 'vergraben', 'aufgetaucht']) expect(gesehen).toContain(art)
  },
)
