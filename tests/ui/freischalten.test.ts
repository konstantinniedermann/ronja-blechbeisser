// Hunde, Gebiete, eigene Pakete, Tageslauf und Endlos im Fortschritt (docs/spec-hunde.md §10, §15, §17)
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GEBIETE, PAKETE } from '../../src/daten/index.ts'
import { AUFGEGEBEN, neuerLauf } from '../../src/sim/lauf.ts'
import type { GebietDef, Lauf, PaketDef } from '../../src/sim/typen.ts'
import {
  beendeLauf,
  heldStand,
  hoechsteStufe,
  HUNDEFOLGE,
  istOffen,
  leererFortschritt,
  leiste,
  liesFortschritt,
  neueHundeGezeigt,
  offeneGebiete,
  tagSeed,
  type Fortschritt,
} from '../../src/ui/fortschritt.ts'
import { erstelleSpeicher, SCHLUESSEL, type Ablage } from '../../src/ui/speicher.ts'

const JETZT = 1_800_000_000_000
const [SCHNITTER, KEHRMASCHINE, WERK] = ['bossSchnitter', 'bossKehrmaschine', 'bossWerk'] as const
const echteGebiete = { ...GEBIETE }
const echtePakete = [...PAKETE]
beforeEach(() => {
  ;['wald', 'bach', 'pass'].forEach((id, i) => {
    GEBIETE[id] = { id, akt: i + 1, name: id, bilder: { kampf: id, boss: id }, haken: [] } as GebietDef
  })
  const paket = (id: string, punkte: number): PaketDef => ({
    id,
    name: id,
    held: 'gaius',
    punkte,
    karten: [],
    relikte: [],
  })
  PAKETE.splice(0, PAKETE.length, ...echtePakete.filter((p) => !p.held), paket('g1', 150), paket('g2', 500))
})
afterEach(() => {
  for (const id of Object.keys(GEBIETE)) delete GEBIETE[id]
  Object.assign(GEBIETE, echteGebiete)
  PAKETE.splice(0, PAKETE.length, ...echtePakete)
})

let nr = 0
const ende = (d: Partial<Lauf> = {}, reihen = 0): Lauf => {
  const l = neuerLauf({ seed: 'F', held: 'ronja', stufe: 0, frei: [] })
  l.zaehler.reihen = reihen
  return { ...l, kennung: `f${nr++}`, phase: 'niederlage', ende: 'mixer', ...d }
}
const beende = (f: Fortschritt, d?: Partial<Lauf>, reihen?: number) => beendeLauf(f, ende(d, reihen), JETZT)
const rund = (f: unknown) => liesFortschritt(JSON.parse(JSON.stringify(f)))!.wert

describe('Hunde', () => {
  it('jeder neue Boss bringt den nächsten Hund, zwei bringen zwei', () => {
    const a = beende(leererFortschritt(), { bosse: [SCHNITTER, KEHRMASCHINE] })
    expect(a.hunde).toEqual(['gaius', 'hera'])
    expect(istOffen(a.fortschritt, 'hera')).toBe(true)
    expect(istOffen(a.fortschritt, 'yuki')).toBe(false)
    const b = beende(a.fortschritt, { bosse: [SCHNITTER] })
    expect(b.hunde).toEqual([])
    expect(b.fortschritt.laeufeSeitHund).toBe(1)
  })
  it('nach zwei beendeten Läufen ohne neuen Hund kommt trotzdem einer', () => {
    const a = beende(leererFortschritt())
    expect(a.hunde).toEqual([])
    const b = beende(a.fortschritt)
    expect(b.hunde).toEqual(['gaius'])
    expect(b.fortschritt.laeufeSeitHund).toBe(0)
  })
  it('Aufgeben, eigene Seriennummer und Eigene Regeln zählen nicht dafür', () => {
    let f = beende(leererFortschritt()).fortschritt
    f = beende(f, { ende: AUFGEGEBEN }).fortschritt
    f = beende(f, { eigenerSeed: true, bosse: [SCHNITTER] }).fortschritt
    f = beende(f, { eigenerSeed: true, modus: 'eigen', bosse: [SCHNITTER] }).fortschritt
    expect(f).toMatchObject({ hunde: [], bosse: [], laeufeSeitHund: 1 })
  })
  it('ein besiegter Boss zählt auch, wenn der Lauf danach aufgegeben wird', () => {
    expect(beende(leererFortschritt(), { ende: AUFGEGEBEN, bosse: [SCHNITTER] }).hunde).toEqual(['gaius'])
  })
  it('neue Hunde warten auf ihre Vorstellung, bis sie jemand gesehen hat', () => {
    const f = beende(leererFortschritt(), { bosse: [SCHNITTER, KEHRMASCHINE] }).fortschritt
    expect(f.neueHunde).toEqual(['gaius', 'hera'])
    expect(neueHundeGezeigt(f, ['gaius']).neueHunde).toEqual(['hera'])
  })
  it('nach dem sechsten ist Schluss', () => {
    let f = leererFortschritt()
    for (let i = 0; i < 20; i++) f = beende(f).fortschritt
    expect(f.hunde).toEqual(HUNDEFOLGE)
  })
  it('derselbe Lauf schaltet nur einmal frei', () => {
    const l = ende({ bosse: [SCHNITTER] })
    const { fortschritt } = beendeLauf(leererFortschritt(), l, JETZT)
    expect(beendeLauf(fortschritt, l, JETZT)).toMatchObject({ gezaehlt: false, hunde: [], gebiete: [] })
  })
})

it('Gebiete: Der bisherige Boss öffnet das neue Gebiet seines Akts, ein neuer Boss keines', () => {
  const a = beende(leererFortschritt(), { bosse: [KEHRMASCHINE] })
  expect(a.gebiete).toEqual(['bach'])
  const b = beende(a.fortschritt, { bosse: ['bossHaecksler'] })
  expect(b.gebiete).toEqual([])
  expect(b.hunde).toEqual(['hera'])
  expect(offeneGebiete(b.fortschritt).map((g) => g.id)).toEqual(['bach'])
})

describe('Pakete der Hunde', () => {
  it('zählen nur Punkte dieses Hundes, ab 150 und 500', () => {
    let f: Fortschritt = { ...leererFortschritt(), pakete: echtePakete.map((p) => p.id) }
    f = beende(f, {}, 100).fortschritt
    expect(f.pakete).not.toContain('g1')
    const a = beende(f, { held: 'gaius' }, 29)
    expect(a.pakete).toEqual([])
    expect(leiste(a.fortschritt, 'gaius')).toMatchObject({ paket: { id: 'g1' }, stand: 145, bis: 150 })
    const b = beende(a.fortschritt, { held: 'gaius' }, 1)
    expect(b.pakete).toEqual(['g1'])
    expect(beende(b.fortschritt, { held: 'gaius' }, 70).pakete).toEqual(['g2'])
  })
})

describe('Tageslauf', () => {
  const tag = (d: Partial<Lauf> = {}) => ({ modus: 'tag', stufe: 1, seed: tagSeed('2027-03-04'), ...d })
  it('der erste zählt, auch fürs Freischalten, öffnet aber keine Stufe', () => {
    const a = beende(leererFortschritt(), tag({ phase: 'sieg', ende: null, bosse: [SCHNITTER] }), 30)
    expect(a.punkte).toBeGreaterThan(0)
    expect(a.fortschritt.punkte).toBe(a.punkte)
    expect(a.fortschritt.tage).toEqual({ '2027-03-04': a.punkte })
    expect(a.hunde).toEqual(['gaius'])
    expect(a.stufe).toBeNull()
    expect(hoechsteStufe(a.fortschritt, 'ronja')).toBe(0)
  })
  it('der zweite am selben Tag nicht, auch wenn er in einem anderen Tab als erster begann', () => {
    const f = beende(leererFortschritt(), tag(), 10).fortschritt
    const a = beende(f, tag({ bosse: [WERK] }), 40)
    expect(a.hunde).toEqual([])
    expect(a.fortschritt).toMatchObject({ punkte: f.punkte, tage: f.tage, helden: f.helden })
    expect(a.fortschritt.letzte[0]).toMatchObject({ modus: 'tag', eigenerSeed: true })
    expect(beende(f, tag({ seed: tagSeed('2027-03-05') }), 10).fortschritt.punkte).toBe(2 * f.punkte)
  })
})

describe('Endlos', () => {
  it('nach dem gebuchten Sieg bleibt nur der Rekord', () => {
    const l = ende({ phase: 'sieg', ende: null, bosse: [WERK] }, 30)
    const f = beendeLauf(leererFortschritt(), l, JETZT).fortschritt
    const oben = (endlos: number, reihe: number): Lauf => ({
      ...l,
      phase: 'niederlage',
      ende: AUFGEGEBEN,
      modus: 'endlos',
      endlos,
      reihe,
    })
    const a = beendeLauf(f, oben(2, 3), JETZT)
    expect(a.endlos).toEqual({ reihen: 13, rekord: true })
    expect(heldStand(a.fortschritt, 'ronja')).toEqual({ ...heldStand(f, 'ronja'), endlos: 13 })
    expect({ ...a.fortschritt, helden: f.helden }).toEqual(f)
    const b = beendeLauf(a.fortschritt, oben(1, 9), JETZT)
    expect(b.endlos).toEqual({ reihen: 9, rekord: false })
    expect(b.fortschritt).toBe(a.fortschritt)
    expect(beendeLauf(f, { ...oben(2, 3), eigenerSeed: true }, JETZT).fortschritt).toBe(f)
  })
})

describe('Stand aus Etappe 1', () => {
  const datei = JSON.parse(
    readFileSync(join(import.meta.dirname, '../fixtures/etappe-1/fortschritt.json'), 'utf8'),
  ) as Record<string, Record<string, unknown>>
  const alt = datei[SCHLUESSEL.fortschritt]!
  const held = (laeufe: number, siege = 0) => ({
    ronja: { laeufe, siege, beste: 1, gewonnen: siege ? 0 : null },
  })
  const eintrag = (akt: number, d = {}) => ({ ...(alt.letzte as object[])[0], akt, sieg: false, ...d })

  it('der echte Stand: Siege öffnen drei Hunde und alle Gebiete, sonst bleibt alles', () => {
    const f = rund(alt)
    expect(f).toMatchObject(alt)
    expect(f.bosse).toEqual([SCHNITTER, KEHRMASCHINE, WERK])
    expect(f.hunde).toEqual(['gaius', 'hera', 'yuki'])
    expect(f.neueHunde).toEqual(f.hunde)
    expect(f.laeufeSeitHund).toBe(0)
    expect(offeneGebiete(f).map((g) => g.id)).toEqual(['wald', 'bach', 'pass'])
    expect(heldStand(f, 'ronja').punkte).toBe(alt.punkte)
  })
  it('ohne Sieg zeigt der höchste Akt die Bosse; eingegebene Seriennummern nicht', () => {
    const von = (letzte: object[], laeufe = 1) => rund({ v: 1, helden: held(laeufe), letzte })
    expect(von([eintrag(1)])).toMatchObject({ bosse: [], hunde: [] })
    expect(von([eintrag(2), eintrag(1)])).toMatchObject({ bosse: [SCHNITTER], hunde: ['gaius'] })
    expect(von([eintrag(3)]).bosse).toEqual([SCHNITTER, KEHRMASCHINE])
    expect(von([eintrag(3, { eigenerSeed: true })])).toMatchObject({ bosse: [], hunde: [] })
    expect(von([eintrag(1)], 9).hunde).toHaveLength(4)
    expect(von([eintrag(1)], 99).hunde).toEqual(HUNDEFOLGE)
  })
  it('nur einmal: Ein neuer oder gelöschter Stand wird nicht abgeleitet, gezeigt wird nur einmal', () => {
    const f = neueHundeGezeigt(rund(alt), HUNDEFOLGE)
    expect(rund(f)).toEqual(f)
    expect(rund({ ...f, hunde: [], bosse: [], letzte: [] })).toMatchObject({
      hunde: [],
      bosse: [],
      neueHunde: [],
    })
    expect(rund(leererFortschritt())).toEqual(leererFortschritt())
  })
  it('sind die neuen Felder beschädigt, kommen die Hunde aus dem alten Stand zurück', () => {
    expect(rund({ ...alt, hunde: 3, bosse: 'x' })).toMatchObject({ hunde: ['gaius', 'hera', 'yuki'] })
  })
  it('Bosse aus einem Tab der alten Fassung kommen nach dem Update nach, samt Hund, und nur einmal', () => {
    // Neuer Stand mit einem Lauf bis Akt 2, danach zählt der alte Tab einen Sieg ohne die neuen Felder.
    const neu = beende(leererFortschritt(), { bosse: [SCHNITTER] }, 5).fortschritt
    const mit = (e: object) => ({ ...neu, neueHunde: [], letzte: [e, ...neu.letzte] })
    const f = rund(mit(eintrag(3, { sieg: true })))
    expect(f).toMatchObject({
      bosse: [SCHNITTER, KEHRMASCHINE, WERK],
      hunde: ['gaius', 'hera', 'yuki'],
      neueHunde: ['hera', 'yuki'],
    })
    expect(rund(f)).toEqual(f)
    expect(rund(neueHundeGezeigt(f, HUNDEFOLGE)).neueHunde).toEqual([])
    expect(rund(mit(eintrag(2))).hunde).toEqual(['gaius'])
    // Wie bei jedem neuen Hund beginnt das Zählen bis zum nächsten von vorn, sonst bleibt es stehen.
    expect(rund({ ...mit(eintrag(3, { sieg: true })), laeufeSeitHund: 1 }).laeufeSeitHund).toBe(0)
    expect(rund({ ...mit(eintrag(2)), laeufeSeitHund: 1 }).laeufeSeitHund).toBe(1)
    expect(rund(mit(eintrag(3, { sieg: true, eigenerSeed: true }))).hunde).toEqual(['gaius'])
    // Akt 3 über ein neues Gebiet heisst nicht, dass der gewohnte Boss besiegt ist.
    const wald = beende(leererFortschritt(), { akt: 3, bosse: ['bossHaecksler'] }).fortschritt
    expect(rund(wald).bosse).toEqual(['bossHaecksler'])
  })
  it('überlebt einen Tab der alten Fassung, der dazwischen schreibt', () => {
    const daten = new Map(Object.entries(datei).map(([k, w]) => [k, JSON.stringify(w)]))
    const ablage: Ablage = {
      getItem: (k) => daten.get(k) ?? null,
      setItem: (k, w) => void daten.set(k, w),
    }
    const s = erstelleSpeicher({ ablage: () => ablage, fenster: new EventTarget() })
    s.aendereFortschritt((f) => ({ ...f, hunde: [...f.hunde, 'ivy'], tage: { '2027-01-01': 5 } }))
    // Die alte Fassung kennt die Felder nicht, behält sie aber.
    const roh = JSON.parse(daten.get(SCHLUESSEL.fortschritt)!) as { punkte: number }
    daten.set(SCHLUESSEL.fortschritt, JSON.stringify({ ...roh, punkte: roh.punkte + 10 }))
    expect(s.fortschritt()).toMatchObject({
      punkte: (alt.punkte as number) + 10,
      hunde: ['gaius', 'hera', 'yuki', 'ivy'],
      tage: { '2027-01-01': 5 },
    })
  })
})
