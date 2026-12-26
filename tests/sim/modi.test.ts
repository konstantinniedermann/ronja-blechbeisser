// Eigene Regeln, Tageslauf und Endlos (docs/spec-hunde.md §10)
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GEBIETE, GRUPPEN, HELDEN, KARTEN, RELIKTE, SCHALTER, SPUREN } from '../../src/daten/index.ts'
import { SCHALTERLISTE } from '../../src/daten/schalter.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import {
  darfHinauf,
  erlaubt,
  gibAuf,
  neuerLauf,
  tageslauf,
  tageswahl,
  tu,
  weiterHinauf,
} from '../../src/sim/lauf.ts'
import { aktNummer, besiegteBosse, endlosReihen, punkte } from '../../src/sim/punkte.ts'
import { maschinenKraft, maschinenSchaden, regel } from '../../src/sim/rechnen.ts'
import type { GebietDef, GruppeDef, HeldDef, Kampf, Lauf } from '../../src/sim/typen.ts'
import { frist } from '../../tools/grenzen.ts'
import { siege } from '../fixtures/orte.ts'

const anfang = (schalter: string[] = [], seed = 'MODI', mehr = {}): Lauf =>
  neuerLauf({ seed, held: 'ronja', stufe: 0, frei: [], schalter, ...mehr })
const imKampf = (l: Lauf, gruppe: string): Lauf => ({
  ...l,
  kampf: { gruppe, art: GRUPPEN[gruppe]!.art } as Kampf,
})

/** Die drei neuen Gebiete, solange die echten Daten sie nicht haben */
const NEUE = ['wald', 'bach', 'pass']
const dazu: { gebiete: string[]; gruppen: string[]; held: boolean } = {
  gebiete: [],
  gruppen: [],
  held: false,
}
beforeEach(() => {
  NEUE.forEach((id, i) => {
    const akt = i + 1
    if (!GEBIETE[id]) {
      GEBIETE[id] = { id, akt, name: id, bilder: { kampf: id, boss: id }, haken: [] } as GebietDef
      dazu.gebiete.push(id)
    }
    if (Object.values(GRUPPEN).some((g) => g.gebiet === id)) return
    for (const g of Object.values(GRUPPEN).filter((g) => g.akt === akt && !g.gebiet)) {
      const neu: GruppeDef = { ...g, id: `${id}-${g.id}`, gebiet: id }
      GRUPPEN[neu.id] = neu
      dazu.gruppen.push(neu.id)
    }
  })
  if (!HELDEN.gaius) {
    HELDEN.gaius = { ...HELDEN.ronja!, id: 'gaius', name: 'Gaius' } as HeldDef
    dazu.held = true
  }
})
afterEach(() => {
  for (const id of dazu.gebiete.splice(0)) delete GEBIETE[id]
  for (const id of dazu.gruppen.splice(0)) delete GRUPPEN[id]
  if (dazu.held) delete HELDEN.gaius
  dazu.held = false
})

describe('Eigene Regeln', () => {
  it('acht Schalter, jeder mit Namen', () => {
    expect(SCHALTERLISTE.map((s) => s.id)).toEqual([
      'gutGebaut',
      'schlechterTag',
      'vollerNapf',
      'langePfoten',
      'schlaflos',
      'gespartes',
      'wuerfeldeck',
      'dachbodenfund',
    ])
  })
  it('Maschinen: 25 % mehr Kraft, 25 % mehr Schaden', () => {
    const gruppe = Object.values(GRUPPEN).find((g) => g.akt === 1 && !g.staerke)!.id
    const mit = (s: string[]) => imKampf(anfang(s), gruppe)
    expect(maschinenKraft(mit([]), 40)).toBe(40)
    expect(maschinenKraft(mit(['gutGebaut']), 40)).toBe(50)
    expect(maschinenKraft(mit(['schlechterTag']), 40)).toBe(40)
    expect(maschinenSchaden(mit(['schlechterTag']), 'toaster', 8)).toBe(10)
    expect(maschinenSchaden(mit(['gutGebaut']), 'toaster', 8)).toBe(8)
  })
  it('Puste, Karten und Schlafen über die gewohnten Regeln', () => {
    const l = anfang(['vollerNapf', 'langePfoten', 'schlaflos'])
    const ohne = anfang()
    expect(regel(l, 'pusteJeZug') - regel(ohne, 'pusteJeZug')).toBe(1)
    expect(regel(l, 'kartenJeZug') - regel(ohne, 'kartenJeZug')).toBe(1)
    const rast = (x: Lauf): Lauf => ({ ...x, phase: 'rast', rast: { getan: false }, kraft: 10 })
    expect(erlaubt(rast(ohne))).toContainEqual({ art: 'rast', tat: 'schlafen' })
    expect(erlaubt(rast(l))).not.toContainEqual({ art: 'rast', tat: 'schlafen' })
  })
  it('Gespartes: 300 Knochen', () => {
    expect(anfang().knochen).toBe(60)
    expect(anfang(['gespartes']).knochen).toBe(300)
  })
  it('Würfeldeck: zehn eigene Karten, mindestens drei Angriffe und drei Tricks', () => {
    const decks = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const l = anfang(['wuerfeldeck'], `W${i}`)
      const def = l.deck.map((k) => KARTEN[k.id]!)
      expect(def).toHaveLength(10)
      expect(new Set(l.deck.map((k) => k.nr)).size).toBe(10)
      expect(def.every((d) => d.held === 'ronja' && d.selten !== 'start')).toBe(true)
      expect(def.filter((d) => d.art === 'angriff').length).toBeGreaterThanOrEqual(3)
      expect(def.filter((d) => d.art === 'trick').length).toBeGreaterThanOrEqual(3)
      decks.add(def.map((d) => d.id).join())
    }
    expect(decks.size).toBeGreaterThan(50)
  })
  it('Würfeldeck: Ein Hund ohne eigene Karten behält sein Startdeck', () => {
    const l = neuerLauf({ seed: 'W', held: 'gaius', stufe: 0, frei: [], schalter: ['wuerfeldeck'] })
    if (dazu.held) expect(l.deck.map((k) => k.id)).toEqual(HELDEN.gaius!.deck)
    expect(l.deck.length).toBeGreaterThanOrEqual(10)
  })
  it('Dachbodenfund: drei verschiedene Relikte zum Startrelikt', () => {
    const l = anfang(['dachbodenfund'])
    expect(new Set(l.relikte.map((r) => r.id)).size).toBe(4)
    expect(
      l.relikte.slice(1).every((r) => ['klein', 'mittel', 'selten'].includes(RELIKTE[r.id]!.stufe)),
    ).toBe(true)
  })
  it('alle acht zusammen gehen bis zum Ende', { timeout: frist(30_000) }, () => {
    for (let i = 0; i < 20; i++) {
      let l = anfang(
        SCHALTERLISTE.map((s) => s.id),
        `ALLE${i}`,
        { modus: 'eigen', eigenerSeed: true },
      )
      const bot = zufallsbot(`ALLE${i}`, 0.95)
      while (erlaubt(l).length > 0) l = tu(l, bot.waehle(l)).lauf
      expect(['sieg', 'niederlage']).toContain(l.phase)
    }
  })
  it('ohne Schalter und Modus bleibt der Lauf, wie er in Etappe 1 war', () => {
    const l = neuerLauf({ seed: 'A', held: 'ronja', stufe: 0, frei: [] })
    for (const feld of ['modus', 'schalter', 'gebiete', 'gebiet', 'endlos', 'bosse'])
      expect(l).not.toHaveProperty(feld)
  })
})

describe('Tageslauf', () => {
  const tage = Array.from({ length: 200 }, (_, i) => `tag-2027-${1 + (i % 12)}-${i}`)
  it('derselbe Tag gibt denselben Lauf, auch in der Übung', () => {
    const a = tageslauf('tag-2027-01-05', false)
    const b = tageslauf('tag-2027-01-05', true)
    expect(b).toEqual({ ...a, eigenerSeed: true })
    expect(a).toMatchObject({ modus: 'tag', stufe: 1, eigenerSeed: false })
    expect(a.schalter).toHaveLength(1)
    expect(a.gebiete?.sort()).toEqual([...NEUE].sort())
  })
  it('lost über die Tage jeden Hund und jeden Schalter', () => {
    const w = tage.map(tageswahl)
    expect(new Set(w.map((x) => x.held))).toEqual(new Set(Object.keys(HELDEN)))
    expect(new Set(w.flatMap((x) => x.schalter))).toEqual(new Set(Object.keys(SCHALTER)))
  })
})

describe('Endlos', () => {
  const gesiegt = (mehr = {}): Lauf => {
    const l = anfang([], 'ENDLOS', mehr)
    l.akt = 3
    l.zaehler.bosse = 2
    l.kraft = 5
    siege(l, 'boss')
    return l
  }
  /** Lohn liegen lassen, Akt beginnt */
  const los = (l: Lauf): Lauf => tu(l, { art: 'weiter' }).lauf

  it('nur ein gewonnener gewöhnlicher Lauf geht weiter', () => {
    expect(darfHinauf(gesiegt())).toBe(true)
    for (const modus of ['tag', 'eigen']) expect(darfHinauf(gesiegt({ modus }))).toBe(false)
    expect(darfHinauf(anfang())).toBe(false)
    const l = anfang()
    expect(weiterHinauf(l)).toBe(l)
  })
  it('Kraft voll, drei seltene Karten und drei Bossrelikte zur Wahl', () => {
    const vorher = gesiegt()
    const l = weiterHinauf(vorher)
    expect(vorher.phase).toBe('sieg')
    expect(l.kraft).toBe(l.maxKraft)
    expect(l.phase).toBe('lohn')
    const [karte, relikte] = l.lohn!.posten
    expect(karte?.art === 'karte' && karte.wahl.map((k) => KARTEN[k.id]!.selten)).toEqual(
      Array(3).fill('selten'),
    )
    expect(relikte?.art === 'reliktWahl' && relikte.wahl.map((id) => RELIKTE[id]!.stufe)).toEqual(
      Array(3).fill('boss'),
    )
  })
  it('sind alle Bossrelikte weg, gibt es 25 Knochen', () => {
    const l = gesiegt()
    l.gesehen.relikte = Object.keys(RELIKTE)
    l.relikte.push(...Object.keys(RELIKTE).map((id) => ({ id, stand: 0 })))
    l.relikte = l.relikte.filter((r) => !RELIKTE[r.id]!.regeln?.keineKnochen)
    expect(weiterHinauf(l).lohn!.posten).toContainEqual({ art: 'knochen', n: 25 })
  })
  it('Akt 4, 5, 6 …: geloste Gebiete aus allen sechs, nie zweimal dasselbe', () => {
    let l = los(weiterHinauf(gesiegt()))
    const orte: string[] = ['werk']
    for (let i = 1; i <= 80; i++) {
      expect(aktNummer(l)).toBe(3 + i)
      const gebiet = l.gebiet ?? Object.values(GEBIETE).find((g) => g.akt === l.akt && !g.haken)!.id
      expect(gebiet).not.toBe(orte.at(-1))
      expect(GRUPPEN[l.weg.boss]).toMatchObject({ akt: l.akt, art: 'boss' })
      expect(GRUPPEN[l.weg.boss]!.gebiet).toBe(l.gebiet)
      orte.push(gebiet)
      siege(l, 'boss')
      expect(l.phase).toBe('lohn')
      l = los(l)
    }
    expect(new Set(orte)).toEqual(new Set(Object.keys(GEBIETE)))
  })
  it('Stärke: Gruppe × Grund des Akts × 20 % je weiterem Akt, Schaden halb', () => {
    const von = (akt: number, endlos: number) => {
      const id = Object.values(GRUPPEN).find((g) => g.akt === akt && g.art === 'boss')!.id
      return imKampf({ ...anfang(), akt, endlos }, id)
    }
    expect(maschinenKraft(von(1, 1), 100)).toBe(300)
    expect(maschinenKraft(von(2, 1), 100)).toBe(170)
    expect(maschinenKraft(von(3, 1), 100)).toBe(125)
    expect(maschinenKraft(von(1, 3), 100)).toBe(420)
    expect(maschinenSchaden(von(1, 1), 'toaster', 10)).toBe(20)
    expect(maschinenKraft(von(1, 0), 100)).toBe(100)
  })
  it('zählt Reihen wie ein Lauf, und die Bosse danach zählen nicht zum Freischalten', () => {
    const start = gesiegt()
    const bosse = besiegteBosse(start)
    let l = los(weiterHinauf(start))
    expect(endlosReihen(l)).toBe(0)
    l.reihe = 10
    expect(endlosReihen(l)).toBe(10)
    siege(l, 'boss')
    l = los(l)
    l.reihe = 4
    expect(endlosReihen(l)).toBe(14)
    expect(besiegteBosse(l)).toEqual(bosse)
    expect(gibAuf(l)).toMatchObject({ phase: 'niederlage', endlos: 2 })
  })
  it('der Zufallsbot kommt ohne Fehler durch viele Akte', { timeout: frist(60_000) }, () => {
    const spuren = new Set<number>()
    for (let i = 0; i < 40; i++) {
      let l = los(weiterHinauf(gesiegt()))
      l.zufall = neuerLauf({ seed: `E${i}`, held: 'ronja', stufe: 0, frei: [] }).zufall
      l.maxKraft = l.kraft = 4000
      const bot = zufallsbot(`E${i}`, 0.95)
      while (erlaubt(l).length > 0 && (l.endlos ?? 0) < 4) {
        if (l.phase === 'spur') spuren.add(l.akt)
        l = tu(l, bot.waehle(l)).lauf
      }
      expect(l.phase).not.toBe('sieg')
    }
    expect(spuren.size).toBe(3)
    expect(Object.keys(SPUREN).length).toBeGreaterThan(0)
  })
})

it('besiegte Bosse: Ein Lauf aus Etappe 1 kennt nur die Zahl', () => {
  const l = anfang()
  l.zaehler.bosse = 2
  const alte = besiegteBosse(l)
  expect(alte.map((id) => GRUPPEN[id]!.akt)).toEqual([1, 2])
  l.akt = 3
  siege(l, 'boss')
  expect(besiegteBosse(l).map((id) => GRUPPEN[id]!.akt)).toEqual([1, 2, 3])
  expect(punkte(l)).toBeGreaterThan(0)
})
