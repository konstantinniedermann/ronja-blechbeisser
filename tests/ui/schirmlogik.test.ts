// Ableitungen der Schirme: Gründe für Gesperrtes, Ordnung im Deck, Lage auf dem Weg.
import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  HELDEN,
  heldDef,
  karte,
  KARTEN,
  MASCHINEN,
  relikt,
  SCHALTER,
  SPUREN,
  ZUSTAENDE,
} from '../../src/daten/index.ts'
import { BEGRIFFE } from '../../src/daten/begriffe.ts'
import { alsText, schaltertext } from '../../src/daten/kartentext.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import type { Folge, HeldId, Lauf, Moeglichkeit, Ware } from '../../src/sim/typen.ts'
import {
  datumstext,
  gegangen,
  geschehen,
  heiltUmsonst,
  hundename,
  lagen,
  modusname,
  ordne,
  schlafBringt,
  spurGrund,
  spurbild,
  startkarten,
  stelle,
  tagesdatum,
  wareGrund,
} from '../../src/ui/schirme/logik.ts'
import { AKTE, GEBIETSTEXT, GESCHEHEN, MODUS, STAND, WAHL } from '../../src/ui/texte.ts'
import { HOECHSTE_STUFE, HUNDEFOLGE } from '../../src/ui/fortschritt.ts'

const lauf = (mehr: Partial<Lauf> = {}): Lauf => ({
  ...neuerLauf({ seed: 'SCHIRM', held: 'ronja', stufe: 0, frei: [] }),
  ...mehr,
})

describe('Gründe', () => {
  it('Waren: verkauft vor Platz vor Geld, und genau dann null, wenn die Simulation es erlaubt', () => {
    const waren: Ware[] = [
      { art: 'karte', id: 'rempler', plus: false, preis: 50, verkauft: false },
      { art: 'karte', id: 'rempler', plus: false, preis: 70, verkauft: false },
      { art: 'leckerli', id: 'klette', preis: 10, verkauft: false },
      { art: 'relikt', id: 'tennisball', preis: 10, verkauft: true },
    ]
    for (const leckerli of [
      [null, null, null],
      ['klette', 'klette', 'klette'],
    ]) {
      const l = lauf({ phase: 'stand', stand: { waren, entfernt: false }, leckerli })
      const kaufbar = erlaubt(l).flatMap((b) => (b.art === 'kaufe' ? [b.was] : []))
      waren.forEach((w, i) => expect(wareGrund(l, w) === null).toBe(kaufbar.includes(`${i}`)))
    }
    expect(wareGrund(lauf({ knochen: 60 }), waren[1]!)).toBe(STAND.fehlt(10))
  })
  it('Spuren: gesperrt genau dann, wenn die Simulation die Möglichkeit nicht nennt', () => {
    for (const s of Object.values(SPUREN))
      for (const [knochen, kraft] of [
        [0, 3],
        [200, 60],
        [0, 60],
      ] as const) {
        const l = lauf({ phase: 'spur', spur: { id: s.id, ergebnis: null }, knochen, kraft })
        const offen = erlaubt(l).flatMap((b) => (b.art === 'option' ? [b.nr] : []))
        s.wahl.forEach((m, nr) => expect(spurGrund(l, m) === null).toBe(offen.includes(nr)))
      }
  })
})

it('Schlafen: Die Vorschau ist genau die Wirkung, verboten heisst null', () => {
  const l = lauf({ phase: 'rast', rast: { getan: false }, kraft: 20 })
  for (const x of [l, { ...l, stufe: 4 }, { ...l, kraft: l.maxKraft }]) {
    const danach = tu(x, { art: 'rast', tat: 'schlafen' }).lauf
    expect(schlafBringt(x)).toBe(danach.kraft - x.kraft)
  }
  expect(schlafBringt(l)).toBeGreaterThan(0)
  expect(schlafBringt({ ...l, rast: { getan: true } })).toBeNull()
  expect(l.kraft).toBe(20)
})

describe('Deck', () => {
  const deck = Object.keys(KARTEN).flatMap((id) => [
    { id, plus: true },
    { id, plus: false },
  ])
  it('ordnet nach Fund, Art, Kosten und Name, ohne die Liste zu ändern', () => {
    const vorher = structuredClone(deck)
    expect(ordne(deck, 'erhalten')).toEqual(deck)
    const arten = ordne(deck, 'art').map((k) => karte(k.id).art)
    expect(arten.filter((a, i) => a !== arten[i - 1])).toEqual([...new Set(arten)])
    expect(arten[0]).toBe('angriff')
    const kosten = ordne(deck, 'kosten').map((k) => karte(k.id, k.plus).kosten ?? 99)
    expect(kosten).toEqual([...kosten].sort((a, b) => a - b))
    const namen = ordne(deck, 'name').map((k) => karte(k.id).name)
    expect(namen).toEqual([...namen].sort((a, b) => a.localeCompare(b, 'de')))
    expect(deck).toEqual(vorher)
  })
  it('Startkarten mit Anzahl', () => {
    const start = startkarten('ronja')
    expect(start.flatMap((k) => Array<string>(k.anzahl).fill(k.id)).sort()).toEqual(
      [...heldDef('ronja').deck].sort(),
    )
    expect(new Set(start.map((k) => k.id)).size).toBe(start.length)
  })
})

describe('Weg', () => {
  /** Geht immer den ersten erlaubten Ort und überspringt, was dort ist. */
  function geheWeit(reihen: number): { l: Lauf; spalten: number[] } {
    let l = lauf()
    const spalten: number[] = []
    for (let i = 0; i < reihen; i++) {
      const b = erlaubt(l).find((x) => x.art === 'gehe')!
      l = { ...tu(l, b).lauf, phase: 'weg', kampf: null, stand: null, rast: null, kiste: null, spur: null }
      spalten.push(l.spalte)
    }
    return { l, spalten }
  }
  it('Lagen: erreichbar ist, was die Simulation erlaubt; Gegangenes bleibt', () => {
    const { l, spalten } = geheWeit(4)
    const pfad = gegangen(l, spalten)
    expect(pfad.map((k) => k.reihe)).toEqual([1, 2, 3, 4])
    const karte = [...lagen(l, pfad)]
    const orte = (was: string) => karte.filter(([, w]) => w === was).map(([k]) => k)
    expect(orte('hier')).toHaveLength(1)
    expect(orte('gegangen')).toHaveLength(3)
    expect(orte('moeglich').map(({ reihe, spalte }) => ({ art: 'gehe', reihe, spalte }))).toEqual(
      erlaubt(l).filter((b) => b.art === 'gehe'),
    )
    expect(orte('vorbei').every((k) => k.reihe <= 4)).toBe(true)
    expect(orte('fern').some((k) => k.art === 'boss')).toBe(true)
  })
  it('ein Weg, der nicht passt, wird nicht behauptet', () => {
    const { l, spalten } = geheWeit(3)
    expect(gegangen(l, [])).toHaveLength(1)
    expect(gegangen(l, [spalten[0]! + 9, spalten[1]!, spalten[2]!])).toHaveLength(1)
    expect(gegangen(lauf(), [])).toEqual([])
  })
  it('Tippflächen von 44 Pixeln überlappen bei 360 × 640 nicht', () => {
    for (let s = 0; s < 40; s++) {
      const { knoten } = neuerLauf({ seed: `W${s}`, held: 'ronja', stufe: 0, frei: [] }).weg
      const p = knoten.map((k) => ({ x: stelle(k).x * 3.6, y: stelle(k).y * 5 }))
      p.forEach((a, i) =>
        p.slice(i + 1).forEach((b) => {
          expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(44)
        }),
      )
      for (const a of p) expect(a.x > 24 && a.x < 336).toBe(true)
    }
  })
})

it('was geschah, in Worten', () => {
  expect(
    geschehen([
      { art: 'knochen', n: -40 },
      { art: 'entfernt', id: 'ducken' },
      { art: 'erhalten', was: 'relikt', id: 'tennisball' },
      { art: 'gegangen', reihe: 1, spalte: 1, ort: 'kampf' },
      { art: 'ausgebaut', id: 'schnapper' },
    ]).map((z) => z.text),
  ).toEqual([
    GESCHEHEN.knochen(-40),
    GESCHEHEN.entfernt(karte('ducken').name),
    GESCHEHEN.erhalten(relikt('tennisball').name),
    GESCHEHEN.ausgebaut(karte('schnapper').name),
  ])
})

it('Neues und Ausgebautes lässt sich nachlesen, Verschwundenes nicht', () => {
  expect(
    geschehen([
      { art: 'knochen', n: 20 },
      { art: 'erhalten', was: 'karte', id: 'pirouette' },
      { art: 'erhalten', was: 'relikt', id: 'tennisball' },
      { art: 'erhalten', was: 'leckerli', id: 'kauknochen' },
      { art: 'ausgebaut', id: 'schnapper' },
      { art: 'entfernt', id: 'ducken' },
    ]).map((z) => z.lesen ?? null),
  ).toEqual([
    null,
    { was: 'karte', id: 'pirouette' },
    { was: 'relikt', id: 'tennisball' },
    { was: 'leckerli', id: 'kauknochen' },
    { was: 'karte', id: 'schnapper' },
    null,
  ])
})

it('jedes Bild einer Spur und jeder Maschine liegt da, jede Stufe und jeder Akt hat Text', () => {
  const da = (o: string) => readdirSync(`public/assets/${o}`)
  for (const s of Object.values(SPUREN))
    for (const h of Object.keys(HELDEN) as HeldId[])
      expect(existsSync(`public/${spurbild(s, h)!.replace(/^.*?assets/, 'assets')}`), `${s.id} ${h}`).toBe(
        true,
      )
  for (const m of Object.values(MASCHINEN))
    expect(da('figuren')).toContain(`${m.bild ?? m.id}${m.id === 'werk' ? '_p1' : ''}_0.webp`)
  expect(WAHL.stufen).toHaveLength(HOECHSTE_STUFE + 1)
  expect(AKTE).toHaveLength(3)
  // Höchstens zwei Sätze je Akt (Spec §3)
  for (const a of [...AKTE, ...Object.values(GEBIETSTEXT)])
    expect(a.text.split(/[.!?](?:\s|$)/).filter(Boolean).length).toBeLessThanOrEqual(2)
})

describe('Heilen umsonst', () => {
  const m = (...folgen: Folge[]): Moeglichkeit => ({ text: '', folgen, danach: '' })
  it('gilt nur bei voller Kraft und nur, wenn vorher nichts Kraft kostet', () => {
    const voll = lauf()
    expect(heiltUmsonst(voll, m({ t: 'kraft', n: 9 }))).toBe(true)
    expect(heiltUmsonst(voll, m({ t: 'knochen', n: -5 }, { t: 'kraftAnteil', prozent: 30 }))).toBe(true)
    expect(heiltUmsonst(lauf({ kraft: voll.maxKraft - 1 }), m({ t: 'kraft', n: 9 }))).toBe(false)
    expect(heiltUmsonst(voll, m({ t: 'kraft', n: -4 }, { t: 'kraft', n: 9 }))).toBe(false)
    expect(heiltUmsonst(voll, m({ t: 'maxKraft', n: 5 }))).toBe(false)
  })
})

describe('Modi', () => {
  it('Datum des Geräts, nicht das von Greenwich', () => {
    expect(tagesdatum(new Date(2027, 2, 4, 0, 5))).toBe('2027-03-04')
    expect(tagesdatum(new Date(2027, 11, 31, 23, 59))).toBe('2027-12-31')
    expect(datumstext('2027-03-04')).toBe('4.3.2027')
  })
  it('jeder Schalter hat eine Erklärung', () => {
    for (const id of Object.keys(SCHALTER)) expect(alsText(schaltertext(id))).toMatch(/\.$/)
  })
  it('Namen der Modi', () => {
    expect(modusname({ eigenerSeed: true })).toBeNull()
    expect(modusname({ modus: 'tag', eigenerSeed: false })).toBe(MODUS.tag)
    expect(modusname({ modus: 'tag', eigenerSeed: true })).toBe(MODUS.uebung)
  })
  it('jeder Hund hat Namen und Bilder, auch wenn er noch nicht wählbar ist', () => {
    const da = readdirSync('public/assets/karten')
    for (const h of ['ronja', ...HUNDEFOLGE] as const) {
      expect(hundename(h)).toBeTruthy()
      for (const pose of ['wache', 'sitz', 'liegen', 'heulen', 'lauf', 'schmusen'])
        expect(da).toContain(`${h}_${pose}.webp`)
    }
  })
})

it('Zahl und Prozentzeichen stehen immer auf derselben Zeile', () => {
  const texte = JSON.stringify([WAHL.stufen, ZUSTAENDE, BEGRIFFE])
  expect(texte.match(/.{12}\d %.{8}/g) ?? []).toEqual([])
})

it('wo du selbst im Bild einer Spur bist, steht dein Hund', () => {
  const eigene = Object.values(SPUREN).filter((s) => s.pose)
  expect(eigene.map((s) => s.id).sort()).toEqual(['dorfbrunnen', 'schaltpult', 'schwarzesBrett', 'vogelhaus'])
  for (const s of eigene)
    for (const h of Object.keys(HELDEN) as HeldId[]) expect(spurbild(s, h)).toMatch(`karten/${h}_${s.pose}.`)
  expect(spurbild(SPUREN.gaiusImWeg!, 'hera')).toMatch('karten/gaius_wache.')
  expect(spurbild(SPUREN.werkstatt!, 'hera')).toMatch('figuren/tumbler_0.')
})
