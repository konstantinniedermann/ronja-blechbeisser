// Wald, Bach und Pass: Ortsregeln, Maschinen und Gruppen mit den Zahlen aus docs/spec-hunde.md §9
import { afterEach, describe, expect, it } from 'vitest'
import { GRUPPENLISTE } from '../../src/daten/gruppen.ts'
import { GEBIETE, GRUPPEN, gruppe, MASCHINEN } from '../../src/daten/index.ts'
import { VERSTAERKT } from '../../src/daten/maschinen/bau.ts'
import { absichttext, alsText, gebiettext } from '../../src/daten/kartentext.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { neuerLauf, tu } from '../../src/sim/lauf.ts'
import { greifeAn } from '../../src/sim/treffer.ts'
import { neueLage } from '../../src/sim/lage.ts'
import type { Gegner, Lauf } from '../../src/sim/typen.ts'

const NEU = ['wald', 'bach', 'pass'] as const

/** Kampf gegen eine echte Gruppe, zäh genug für viele Runden */
function kampf(id: string, gebiet?: string): Lauf {
  const l = neuerLauf({ seed: 'ORTE', held: 'ronja', stufe: 0, frei: [] })
  Object.assign(l, { kraft: 5000, maxKraft: 5000, akt: gruppe(id).akt })
  if (gebiet) l.gebiet = gebiet
  starteKampf(l, id, [])
  return l
}
const gegner = (l: Lauf, i = 0): Gegner => l.kampf!.gegner[i]!
const zugEnde = (l: Lauf) => tu(l, { art: 'zugEnde' }).lauf
/** Trifft die Maschine mit genau so viel Schaden wie eine Karte. */
const triff = (l: Lauf, i: number, n: number) => greifeAn(neueLage(l, []), gegner(l, i), n, false)
const haben = (l: Lauf) => l.kampf!.gegner.map((g) => alsText(absichttext(l, g.nr)))

describe('Gebiete', () => {
  it('stehen mit Akt, Bildern und Regel da; die gewohnten haben keine', () => {
    expect(NEU.map((id) => [GEBIETE[id]!.akt, GEBIETE[id]!.regel, GEBIETE[id]!.bilder])).toEqual([
      [1, 'Dickicht', { kampf: 'wald', boss: 'lichtung' }],
      [2, 'Strömung', { kampf: 'furt', boss: 'muehle' }],
      [3, 'Gegenwind', { kampf: 'pass', boss: 'pass' }],
    ])
    for (const id of ['garten', 'dorf', 'werk']) expect(GEBIETE[id]!.haken).toBeUndefined()
  })

  it('erklären ihre Regel aus den Bausteinen', () => {
    expect(NEU.map((id) => alsText(gebiettext(id)))).toEqual([
      'Jeder 3. Zugbeginn: 2 Markiert an alle, auch an dich.',
      'Jeder 2. Zugbeginn: Ziehe 2 Karten, dazu 1 Puste weniger.',
      'Kampfbeginn: 1 Biss an alle, auch an dich.',
    ])
  })

  it('Dickicht: im 3. Zug sind alle markiert, dein Markiert gilt noch für den folgenden Schlag', () => {
    let l = kampf('einHolzspalter', 'wald')
    const verlauf = [l.kampf!.zustaende.markiert ?? 0]
    for (let i = 0; i < 5; i++) {
      l = zugEnde(l)
      verlauf.push(l.kampf!.zustaende.markiert ?? 0)
      if (i === 1) expect(gegner(l).zustaende.markiert).toBe(2)
    }
    expect(verlauf).toEqual([0, 0, 2, 1, 0, 2])
  })

  it('Strömung: jeder 2. Zug beginnt mit 7 Karten und 2 Puste', () => {
    let l = kampf('einHochdruck', 'bach')
    const verlauf = [[l.kampf!.hand.length, l.kampf!.puste]]
    for (let i = 0; i < 3; i++) {
      l = zugEnde(l)
      verlauf.push([l.kampf!.hand.length, l.kampf!.puste])
    }
    expect(verlauf).toEqual([
      [5, 3],
      [7, 2],
      [5, 3],
      [7, 2],
    ])
  })

  it('Gegenwind: 1 Biss für alle von Anfang an', () => {
    const l = kampf('bossVorhut', 'pass')
    expect([l.kampf!.zustaende.biss, ...l.kampf!.gegner.map((g) => g.zustaende.biss)]).toEqual([1, 1, 1, 1])
  })
})

/** Stärke, bei der die Zahlen der Spec gelten: Schneekanone und Seilwinde stehen dort wie Laufband und Presse. */
const BEZUG: Record<string, number> = { schneeMitToaster: VERSTAERKT, bergstation: VERSTAERKT }
/** Kampf gegen diese Gruppe in der Stärke, bei der man die Zahlen der Spec sieht */
function kampfNachSpec(id: string): Lauf {
  const g = gruppe(id)
  GRUPPEN[id] = { ...g, staerke: BEZUG[id] ?? 1 }
  return kampf(id)
}
afterEach(() => {
  for (const g of GRUPPENLISTE) GRUPPEN[g.id] = g
})
/** Name: Kraft, dann alle Handlungen im Kreis */
const RUNDEN: [gruppe: string, stelle: number, kraft: [number, number], runden: number][] = [
  ['laubMitDrohne', 0, [34, 38], 4],
  ['einHolzspalter', 0, [48, 52], 4],
  ['einHochdruck', 0, [90, 90], 4],
  ['waschplatz', 1, [62, 62], 4],
  ['schneeMitToaster', 0, [112, 112], 4],
  ['bergstation', 1, [120, 120], 4],
  ['bossHaecksler', 0, [170, 170], 6],
  ['bossPumpe', 0, [270, 270], 5],
  ['bossVorhut', 0, [95, 95], 4],
  ['bossVorhut', 1, [190, 190], 4],
  ['bossVorhut', 2, [150, 150], 4],
]

describe('Maschinen', () => {
  it('Kraft und Handlungen der Reihe nach, mit den Zahlen aus der Spec', () => {
    const zeilen = RUNDEN.map(([id, stelle, [von, bis], runden]) => {
      let l = kampfNachSpec(id)
      const { id: art, maxKraft } = gegner(l, stelle)
      expect(maxKraft, art).toBeGreaterThanOrEqual(von)
      expect(maxKraft, art).toBeLessThanOrEqual(bis)
      const texte: string[] = []
      for (let i = 0; i < runden; i++) {
        // Gezeigt wird die Grundzahl: Zustände aus früheren Runden zählen hier nicht.
        const nackt = structuredClone(l)
        nackt.kampf!.zustaende = {}
        const g = gegner(nackt, stelle)
        g.zustaende = g.zustaende.struppig ? { struppig: g.zustaende.struppig } : {}
        // Links steht niemand, der vorher etwas verändert, rechts jemand, dem sie etwas geben kann.
        nackt.kampf!.gegner = [g, { ...structuredClone(g), nr: 99 }]
        texte.push(haben(nackt)[0]!)
        l = zugEnde(l)
      }
      return `${MASCHINEN[art]!.name}\n  ${texte.join('\n  ')}`
    })
    expect(zeilen.join('\n')).toMatchSnapshot()
  })

  it('Häcksler: wird schneller, verstopft und steht dann offen da', () => {
    let l = kampf('bossHaecksler')
    for (let i = 0; i < 4; i++) l = zugEnde(l)
    expect([gegner(l).absicht.zug, gegner(l).zustaende.biss]).toEqual(['verstopft', 1])
    l = zugEnde(l)
    // Einen ganzen Zug lang nimmt er mehr Schaden.
    expect([gegner(l).zustaende, gegner(l).absicht.zug]).toEqual([{ markiert: 1 }, 'anwerfen'])
  })

  it('Häcksler: bei halber Kraft neues Muster ohne Markiert', () => {
    let l = kampf('bossHaecksler')
    gegner(l).zustaende.markiert = 2
    gegner(l).kraft = 86
    triff(l, 0, 1)
    expect([gegner(l).phase, gegner(l).absicht.zug, gegner(l).zustaende]).toEqual([1, 'spaene', {}])
    const folge: string[] = []
    for (let i = 0; i < 5; i++) {
      folge.push(gegner(l).absicht.zug)
      l = zugEnde(l)
    }
    expect(folge).toEqual(['spaene', 'nochSchneller', 'stamm', 'verstopft', 'spaene'])
  })

  it('Pumpe: 40 Schaden in einem Zug brechen ab, der Biss bleibt', () => {
    let l = kampf('bossPumpe')
    l = zugEnde(zugEnde(l))
    expect(gegner(l).absicht.zug).toBe('druck')
    triff(l, 0, 39)
    expect(gegner(l).absicht.zug).toBe('druck')
    triff(l, 0, 1)
    expect([gegner(l).absicht.zug, gegner(l).zustaende.biss]).toEqual(['ansaugen', 2])
    l = zugEnde(l)
    expect(gegner(l).zustaende.biss).toBe(4)
  })

  it('Pumpe: bei halber Kraft platzt das Rohr, danach beginnt der Abbruch dort', () => {
    let l = kampf('bossPumpe')
    gegner(l).kraft = 136
    triff(l, 0, 1)
    const folge: string[] = []
    for (let i = 0; i < 5; i++) {
      folge.push(gegner(l).absicht.zug)
      l = zugEnde(l)
    }
    expect(folge).toEqual(['rohrbruch', 'doppelkolben', 'druck', 'ueberlauf', 'rohrbruch'])
    triff(l, 0, 40)
    expect(gegner(l).absicht.zug).toBe('rohrbruch')
  })

  it('Vorhut: Rammen fällt nie auf die Runde mit dem Markiert des Spähers', () => {
    let l = kampf('bossVorhut')
    expect(l.kampf!.gegner.map((g) => g.absicht.zug)).toEqual(['anpeilen', 'nachdruecken', 'tempo'])
    for (let i = 0; i < 9; i++) {
      const rammt = gegner(l, 1).absicht.zug === 'rammen'
      const { schnell = 0 } = gegner(l, 1).zustaende
      const { kraft } = l
      const spaeher = gegner(l, 0).absicht.zug
      const nachschub = gegner(l, 2).absicht.zug
      l = zugEnde(l)
      if (!rammt) continue
      // Ausser ihr greift in dieser Runde nur der Nachschub an.
      expect([spaeher, nachschub]).toEqual(['ausweichen', 'ausladen'])
      expect(kraft - l.kraft).toBe(32 + schnell + 12)
    }
  })

  it('Vorhut: Fällt eine aus, bekommen die anderen je 3 Biss', () => {
    const l = kampf('bossVorhut')
    triff(l, 0, 95)
    expect(l.kampf!.gegner.map((g) => g.zustaende.biss ?? 0)).toEqual([0, 3, 3])
    triff(l, 2, 150)
    expect(gegner(l, 1).zustaende.biss).toBe(6)
  })

  it('Tauchsieder: Struppig beim Aufkochen, weg nach dem Abkühlen', () => {
    let l = kampf('waschplatz')
    const struppig = []
    for (let i = 0; i < 4; i++) {
      struppig.push(gegner(l, 1).zustaende.struppig ?? 0)
      l = zugEnde(l)
    }
    expect(struppig).toEqual([0, 4, 4, 0])
  })

  it('Laubbläser: Russ kommt in den Nachziehstapel', () => {
    const l = zugEnde(kampf('laubMitDrohne'))
    const k = l.kampf!
    expect([...k.zug, ...k.hand].filter((c) => c.id === 'russ')).toHaveLength(2)
  })
})

it('39 neue Gruppen, wörtlich nach der Spec', () => {
  const liste = NEU.flatMap((ort) =>
    Object.values(GRUPPEN)
      .filter((g) => g.gebiet === ort)
      .map((g) => {
        expect([g.akt, g.ort]).toEqual([
          GEBIETE[ort]!.akt,
          GEBIETE[ort]!.bilder[g.art === 'boss' ? 'boss' : 'kampf'],
        ])
        const mehr = [g.staerke ?? 1, ...(g.versatz ? [`Versatz ${g.versatz.join(' ')}`] : [])].join(', ')
        return `${ort} ${g.art} ${g.id}: ${g.maschinen.join(', ')} (${mehr})`
      }),
  )
  expect(liste).toHaveLength(39)
  expect(liste.join('\n')).toMatchSnapshot()
})
