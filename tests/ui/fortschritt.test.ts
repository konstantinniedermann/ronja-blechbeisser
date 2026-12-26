import { beforeEach, describe, expect, it } from 'vitest'
import { MASCHINEN, PAKETE } from '../../src/daten/index.ts'
import type { Lauf, MaschineDef } from '../../src/sim/typen.ts'
import {
  allesOffen,
  beendeLauf,
  einfuehrungGesehen,
  hinweiseVonVorn,
  HUNDEFOLGE,
  hinweisGesehen,
  naechsterHund,
  freieInhalte,
  heldStand,
  hoechsteStufe,
  leererFortschritt,
  leiste,
  liesFortschritt,
  merkeGesehen,
  offenePakete,
  seheLauf,
  zeigbareLaeufe,
  type Fortschritt,
} from '../../src/ui/fortschritt.ts'
import { lauf, probeInhalt } from '../fixtures/orte.ts'

const JETZT = 1_800_000_000_000
const paket = (id: string, punkte: number) => ({
  id,
  name: id,
  punkte,
  karten: [`${id}K`],
  relikte: [`${id}R`],
})
beforeEach(() => {
  probeInhalt()
  PAKETE.splice(0, PAKETE.length, paket('p1', 100), paket('p2', 250), paket('p3', 450))
})

let nr = 0
/** Beendeter Lauf mit 5 Punkten je Reihe */
const ende = (d: Partial<Lauf> = {}, reihen = 10): Lauf => {
  const l = lauf()
  l.zaehler.reihen = reihen
  return { ...l, kennung: `k${nr++}`, phase: 'niederlage', ende: 'mixer', ...d }
}
const nach = (...laeufe: Lauf[]): Fortschritt =>
  laeufe.reduce((f, l) => beendeLauf(f, l, JETZT).fortschritt, leererFortschritt())

describe('Lauf beenden', () => {
  it('sammelt Punkte und legt einen Eintrag an, ohne den alten Fortschritt zu verändern', () => {
    const f = leererFortschritt()
    const l = ende({ akt: 2, reihe: 4 })
    const a = beendeLauf(f, l, JETZT)
    expect(f).toEqual(leererFortschritt())
    expect(a).toMatchObject({ gezaehlt: true, punkte: 50, pakete: [], stufe: null })
    expect(a.fortschritt.punkte).toBe(50)
    expect(a.fortschritt.letzte).toEqual([
      {
        kennung: l.kennung,
        zeit: JETZT,
        held: 'ronja',
        stufe: 0,
        punkte: 50,
        sieg: false,
        akt: 2,
        reihe: 4,
        deck: l.deck.map(({ id, plus }) => ({ id, plus })),
        relikte: ['startR'],
        ende: 'mixer',
        seed: 'TEST',
        eigenerSeed: false,
        bosse: [],
      },
    ])
  })

  it('derselbe Lauf zählt nur einmal, auch wenn er längst aus der Liste gefallen ist', () => {
    const l = ende()
    const f = nach(l, ...Array.from({ length: 25 }, () => ende()))
    expect(f.letzte.some((e) => e.kennung === l.kennung)).toBe(false)
    const a = beendeLauf(f, l, JETZT)
    expect(a).toMatchObject({ gezaehlt: false, pakete: [], stufe: null })
    expect(a.fortschritt).toBe(f)
  })

  it('zwei Läufe mit gleichem Seed sind zwei Läufe', () => {
    expect(nach(ende(), ende()).punkte).toBe(100)
  })

  it('ohne Kennung zählt derselbe Endstand einmal', () => {
    const l = ende({ kennung: undefined })
    expect(nach(l, structuredClone(l)).punkte).toBe(50)
  })

  it('behält die letzten 20 Läufe, den neusten zuerst', () => {
    const alle = Array.from({ length: 23 }, () => ende())
    expect(nach(...alle).letzte.map((e) => e.kennung)).toEqual(
      alle
        .slice(3)
        .reverse()
        .map((l) => l.kennung),
    )
  })

  it('führt die Statistik je Held', () => {
    const f = nach(ende(), ende({ phase: 'sieg', ende: null }), ende({ held: 'gaius' }, 3))
    expect(heldStand(f, 'ronja')).toEqual({
      laeufe: 2,
      siege: 1,
      beste: 150,
      gewonnen: 0,
      punkte: 200,
      endlos: 0,
    })
    expect(heldStand(f, 'gaius')).toEqual({
      laeufe: 1,
      siege: 0,
      beste: 15,
      gewonnen: null,
      punkte: 15,
      endlos: 0,
    })
    expect(heldStand(f, 'hera')).toEqual({
      laeufe: 0,
      siege: 0,
      beste: 0,
      gewonnen: null,
      punkte: 0,
      endlos: 0,
    })
  })

  it('ein eigener Seed steht in der Liste und schaltet nichts frei', () => {
    const a = beendeLauf(leererFortschritt(), ende({ eigenerSeed: true, phase: 'sieg' }, 100), JETZT)
    expect(a).toMatchObject({ gezaehlt: true, punkte: 600, pakete: [], stufe: null })
    expect(a.fortschritt).toMatchObject({ punkte: 0, pakete: [], helden: {} })
    expect(a.fortschritt.letzte[0]).toMatchObject({ eigenerSeed: true, sieg: true, punkte: 600 })
  })
})

describe('Pakete', () => {
  it('öffnen in fester Reihenfolge und melden sich einmal', () => {
    const eins = beendeLauf(leererFortschritt(), ende({}, 60), JETZT)
    expect(eins.pakete).toEqual(['p1', 'p2'])
    const zwei = beendeLauf(eins.fortschritt, ende({}, 30), JETZT)
    expect(zwei.pakete).toEqual(['p3'])
    expect(freieInhalte(zwei.fortschritt)).toEqual(['p1K', 'p1R', 'p2K', 'p2R', 'p3K', 'p3R'])
  })

  it('genau auf der Schwelle ist offen, ein Punkt darunter nicht', () => {
    expect(nach(ende({}, 20)).pakete).toEqual(['p1'])
    expect(nach(ende({}, 19)).pakete).toEqual([])
  })

  it('ein späteres Paket mit kleinerer Schwelle überholt keines', () => {
    PAKETE.splice(0, PAKETE.length, paket('p1', 100), paket('p2', 50))
    expect(nach(ende({}, 15)).pakete).toEqual([])
    expect(nach(ende({}, 20)).pakete).toEqual(['p1', 'p2'])
  })

  it('bleiben offen, wenn ein Update die Schwellen hebt', () => {
    const f = nach(ende({}, 20))
    PAKETE[0]!.punkte = 9999
    expect(offenePakete(f).map((p) => p.id)).toEqual(['p1'])
  })

  it('die Leiste zeigt den Weg zum nächsten Paket', () => {
    expect(leiste(leererFortschritt())).toMatchObject({ paket: { id: 'p1' }, von: 0, bis: 100, anteil: 0 })
    expect(leiste(nach(ende({}, 35)))).toMatchObject({ paket: { id: 'p2' }, von: 100, bis: 250, anteil: 0.5 })
    expect(leiste(nach(ende({}, 200)))).toBeNull()
  })
  it('alle Pakete sind erst offen, wenn es auch die eigenen des Hundes sind', () => {
    PAKETE.push({ ...paket('g1', 150), held: 'gaius' })
    const f = nach(ende({}, 200))
    expect([allesOffen(leererFortschritt(), 'ronja'), allesOffen(f, 'ronja')]).toEqual([false, true])
    expect(allesOffen(f, 'gaius')).toBe(false)
    expect(allesOffen({ ...f, pakete: [...f.pakete, 'g1'] }, 'gaius')).toBe(true)
  })
})

describe('Stufen', () => {
  const sieg = (stufe: number, held: Lauf['held'] = 'ronja') =>
    ende({ phase: 'sieg', ende: null, stufe, held })

  it('eine gewonnene Stufe öffnet die nächste, je Held getrennt', () => {
    const a = beendeLauf(leererFortschritt(), sieg(0), JETZT)
    expect(a.stufe).toBe(1)
    expect(hoechsteStufe(a.fortschritt, 'ronja')).toBe(1)
    expect(hoechsteStufe(a.fortschritt, 'gaius')).toBe(0)
    expect(beendeLauf(a.fortschritt, sieg(0), JETZT).stufe).toBeNull()
  })
  it('eine Niederlage öffnet nichts', () => {
    expect(hoechsteStufe(nach(ende({ stufe: 0 })), 'ronja')).toBe(0)
  })
  it('endet bei der Obergrenze; hebt ein Update sie, zählt der alte Sieg', () => {
    const a = beendeLauf(nach(sieg(4)), sieg(5), JETZT, 5)
    expect(a.stufe).toBeNull()
    expect(hoechsteStufe(a.fortschritt, 'ronja', 5)).toBe(5)
    // Seit Etappe 2 gibt es zehn Stufen: Wer Stufe 5 gewonnen hat, darf sofort Stufe 6 wählen.
    expect(hoechsteStufe(a.fortschritt, 'ronja')).toBe(6)
    expect(beendeLauf(nach(sieg(4)), sieg(5), JETZT).stufe).toBe(6)
    const oben = beendeLauf(nach(sieg(9)), sieg(10), JETZT)
    expect([oben.stufe, hoechsteStufe(oben.fortschritt, 'ronja')]).toEqual([null, 10])
  })
})

describe('Sammlung', () => {
  it('merkt jedes Stück einmal; ohne Neues bleibt es dasselbe Objekt', () => {
    const f = merkeGesehen(leererFortschritt(), { karten: ['a', 'b', 'a'], maschinen: ['m'] })
    expect(f.gesehen).toEqual({ karten: ['a', 'b'], relikte: [], maschinen: ['m'] })
    expect(merkeGesehen(f, { karten: ['b'], maschinen: ['m'] })).toBe(f)
  })

  it('sieht alles, was der Lauf gerade zeigt', () => {
    const l = lauf()
    l.lohn = {
      boss: false,
      posten: [
        null,
        { art: 'karte', wahl: [{ id: 'klein1', plus: false }] },
        { art: 'relikt', id: 'kleinR1' },
        { art: 'reliktWahl', wahl: ['bossR0', 'bossR1'] },
      ],
    }
    l.stand = {
      entfernt: false,
      waren: [
        { art: 'karte', id: 'neutral0', plus: false, preis: 1, verkauft: false },
        { art: 'relikt', id: 'mittelR0', preis: 1, verkauft: false },
        { art: 'leckerli', id: 'wurst', preis: 1, verkauft: false },
      ],
    }
    l.kiste = { relikt: 'seltenR0' }
    l.kampf = {
      hand: [{ nr: 90, id: 'beule', plus: false }],
      zug: [],
      ablage: [],
      verbraucht: [],
      gegner: [{ id: 'mixer', eingesaugt: { karten: [{ nr: 91, id: 'rost', plus: false }], rest: 3 } }],
    } as unknown as Lauf['kampf']
    const { gesehen } = seheLauf(leererFortschritt(), l)
    expect(gesehen.karten).toEqual(['start', 'klein1', 'neutral0', 'beule', 'rost'])
    expect(gesehen.relikte.toSorted()).toEqual(
      ['bossR0', 'bossR1', 'kleinR1', 'mittelR0', 'seltenR0', 'startR'].toSorted(),
    )
    expect(gesehen.maschinen).toEqual(['mixer'])
  })

  it('die Einführung bleibt gesehen', () => {
    const f = einfuehrungGesehen(leererFortschritt())
    expect(f.einfuehrung).toBe(true)
    expect(einfuehrungGesehen(f)).toBe(f)
  })
})

describe('Lesen', () => {
  const rund = (f: unknown) => liesFortschritt(JSON.parse(JSON.stringify(f)))

  it('hin und zurück bleibt alles gleich', () => {
    const f = einfuehrungGesehen(nach(ende(), ende({ phase: 'sieg', ende: null })))
    expect(rund(f)).toEqual({ wert: f, neuer: false, gerettet: false })
  })

  it('kein Objekt ist kein Fortschritt', () => {
    for (const x of [null, 3, 'x', [], true]) expect(liesFortschritt(x)).toBeNull()
  })

  it('rettet Feld für Feld, was brauchbar ist', () => {
    const gut = nach(ende()).letzte[0]!
    const { wert, gerettet } = rund({
      v: 1,
      punkte: -3,
      pakete: 'p1',
      einfuehrung: 'ja',
      gesehen: { karten: ['a', 4, null, 'a'], relikte: 7 },
      letzte: [gut, null, { ...gut, deck: [{ id: 5 }] }, { ...gut, zeit: 'gestern' }],
      gezaehlt: { a: 1 },
      helden: { ronja: { laeufe: 4, siege: '2', beste: null, gewonnen: 1.5 }, gaius: 3 },
    })!
    expect(gerettet).toBe(true)
    expect(wert).toEqual({
      ...leererFortschritt(),
      gesehen: { karten: ['a'], relikte: [], maschinen: [] },
      letzte: [gut],
      helden: { ronja: { laeufe: 4, siege: 0, beste: 0, gewonnen: null, punkte: 0, endlos: 0 } },
      // Ohne eigene Angaben gilt der Stand als einer aus Etappe 1.
      hunde: ['gaius', 'hera'],
      neueHunde: ['gaius', 'hera'],
    })
  })

  it('fehlende Felder sind kein Schaden: Ein Update kann neue bringen', () => {
    expect(rund({ v: 1, punkte: 3, helden: { ronja: { laeufe: 1 } } })).toMatchObject({
      gerettet: false,
      wert: { punkte: 3 },
    })
  })

  it('behält unbekannte Felder in jeder Tiefe, auch nach Änderungen', () => {
    const f = nach(ende({ phase: 'sieg', ende: null }))
    const { wert } = rund({
      ...f,
      spaeter: { tief: [1] },
      gesehen: { ...f.gesehen, leckerli: ['wurst'] },
      helden: { ronja: { ...f.helden.ronja, hund: 'x' }, neuerHund: { laeufe: 1 } },
      letzte: [{ ...f.letzte[0], modus: 'taeglich' }],
    })!
    const danach = beendeLauf(merkeGesehen(wert, { karten: ['neu'] }), ende(), JETZT).fortschritt
    expect(danach).toMatchObject({
      spaeter: { tief: [1] },
      gesehen: { leckerli: ['wurst'], karten: ['neu'] },
      helden: { ronja: { hund: 'x', laeufe: 2 }, neuerHund: { laeufe: 1 } },
    })
    expect(danach.letzte[1]).toMatchObject({ modus: 'taeglich' })
  })

  it('wandelt ältere Fassungen Schritt für Schritt um und meldet neuere', () => {
    const kette = {
      1: (r: Record<string, unknown>) => ({ ...r, punkte: Number(r.punkte) + 1 }),
      2: (r: Record<string, unknown>) => ({ ...r, punkte: Number(r.punkte) * 10 }),
    }
    const alt = { ...leererFortschritt(), punkte: 4 }
    expect(liesFortschritt(alt, 3, kette)).toMatchObject({ neuer: false, wert: { v: 3, punkte: 50 } })
    expect(liesFortschritt({ ...alt, v: 2 }, 3, kette)).toMatchObject({ wert: { v: 3, punkte: 40 } })
    expect(liesFortschritt({ ...alt, v: 9 })).toMatchObject({ neuer: true, wert: { punkte: 4 } })
  })
})

it('die Liste zeigt nur, was diese Fassung kennt', () => {
  MASCHINEN.mixer = { id: 'mixer' } as MaschineDef
  const f = nach(ende(), ende({ ende: 'fort' }), ende({ held: 'gaius' }))
  f.letzte[1]!.deck.push({ id: 'constructor', plus: false })
  f.letzte[1]!.relikte.push('unbekannt')
  const gezeigt = zeigbareLaeufe(f)
  delete MASCHINEN.mixer
  expect(gezeigt).toHaveLength(2)
  expect(gezeigt[0]).toMatchObject({ ende: null, relikte: ['startR'] })
  expect(gezeigt[0]!.deck).toHaveLength(10)
  expect(gezeigt[1]).toMatchObject({ ende: 'mixer' })
})

describe('Hinweise und Aussicht', () => {
  it('jeder Hinweis steht einmal da und lässt sich von vorn beginnen', () => {
    const f = hinweisGesehen(leererFortschritt(), 'weg')
    expect(f.hinweise).toEqual(['weg'])
    expect(hinweisGesehen(f, 'weg')).toBe(f)
    expect(hinweiseVonVorn(einfuehrungGesehen(f))).toMatchObject({ einfuehrung: false, hinweise: [] })
    expect(liesFortschritt({ v: 1, einfuehrung: true })).toMatchObject({
      wert: { hinweise: [] },
      gerettet: false,
    })
  })

  it('nennt den nächsten Hund und wann er spätestens kommt', () => {
    const f = leererFortschritt()
    expect(naechsterHund(f)).toEqual({ held: 'gaius', laeufe: 2 })
    expect(naechsterHund({ ...f, hunde: ['gaius'], laeufeSeitHund: 1 })).toEqual({ held: 'hera', laeufe: 1 })
    expect(naechsterHund({ ...f, hunde: [...HUNDEFOLGE] })).toBeNull()
  })
})
