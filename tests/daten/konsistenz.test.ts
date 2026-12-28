// Passen die Inhalte zusammen? Verweise, Bilder, Mengen, Sprache
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AKT1 } from '../../src/daten/maschinen/akt1.ts'
import { WALD } from '../../src/daten/maschinen/wald.ts'
import {
  GEBIETE,
  GRUPPEN,
  gruppe,
  HELDEN,
  KARTEN,
  karte,
  LECKERLI,
  leckerli,
  MASCHINEN,
  maschine,
  PAKETE,
  RELIKTE,
  relikt,
  SCHALTER,
  SPUREN,
  ZUSTAENDE,
  zustand,
} from '../../src/daten/index.ts'
import { alsText, leckerlitext } from '../../src/daten/kartentext.ts'
import { HOECHSTE_STUFE } from '../../src/ui/fortschritt.ts'
import { WAHL } from '../../src/ui/texte.ts'
import { BEGRIFFE } from '../../src/daten/begriffe.ts'
import { VERSTAERKT } from '../../src/daten/maschinen/bau.ts'
import { absichtSchaden, starteKampf } from '../../src/sim/kampf.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import type { Folge, MaschineDef, MaschinenBaustein, Muster } from '../../src/sim/typen.ts'
import { bausteineVon, flach, gemeinsame, HUNDE } from './herkunft.ts'

const karten = Object.values(KARTEN)
const relikte = Object.values(RELIKTE)
const maschinen = Object.values(MASCHINEN)
const gruppen = Object.values(GRUPPEN)
const spuren = Object.values(SPUREN)
const zaehle = (liste: readonly string[]) => {
  const n: Record<string, number> = {}
  for (const x of liste) n[x] = (n[x] ?? 0) + 1
  return n
}

const alleBausteine = [
  ...karten.flatMap(bausteineVon),
  ...relikte.flatMap((r) => (r.haken ?? []).flatMap((h) => h.tu)),
  ...Object.values(ZUSTAENDE).flatMap((z) => (z.haken ?? []).flatMap((h) => h.tu)),
  ...Object.values(LECKERLI).flatMap((l) => l.tu),
]
const handlungen = (m: MaschineDef): MaschinenBaustein[] => [
  ...Object.values(m.zuege).flatMap((z) => z.tu),
  ...(m.phasen ?? []).flatMap((p) => p.tu ?? []),
  ...(m.beimKo?.tu ?? []),
  ...(m.wennAndereFaellt ?? []),
]
const alleFolgen = (liste: readonly Folge[]): Folge[] =>
  liste.flatMap((f) => [f, ...(f.t === 'chance' ? [...alleFolgen(f.dann), ...alleFolgen(f.sonst)] : [])])
const muster = (m: MaschineDef): Muster[] => [m.muster, ...(m.phasen ?? []).map((p) => p.muster)]

/** Bausteine, Anlässe, Regeln, Bedingungen, Zähler und Zustände, mit denen nur ein Hund etwas anfangen kann */
const MECHANIK: Record<string, string> = Object.fromEntries(
  Object.entries({
    ronja: 'schwung entladen inFahrt pirouette ruf rufRabatt schwungRest halberSchwungBleibt',
    gaius: 'rempeln wucht rempler standfestPlus wuchtPlus remplerGratis',
    hera: 'holen rueckweg baelle rueckwegPlus ballRabatt',
    yuki: 'kurzschluss nass kurzschlussPlus nassRest nassDaempft',
    ivy: 'schwelle frost eingefroren schwellePlus frostRest eisbruch',
    ava: 'hallen echo echos naechsteEcho echoPlus echoVoll echoDauer',
    tschiggi: 'ausbuddeln vergraben vergraebtSich gruben fundstueck aufgetaucht fundPlus grabZeit',
  }).flatMap(([hund, w]) => w.split(' ').map((x) => [x, hund])),
)
/** Alle Feldnamen und Kennungen einer Definition, samt denen der Zustände, die sie vergibt; ohne Namen und Bild */
function woerter(d: object, gesehen = new Set<string>()): string[] {
  return Object.entries(d).flatMap(([feld, wert]: [string, unknown]): string[] => {
    if (['id', 'name', 'bild'].includes(feld)) return []
    if (typeof wert === 'object' && wert !== null) return [feld, ...woerter(wert, gesehen)]
    if (typeof wert !== 'string') return [feld]
    const z = feld === 'z' && !gesehen.has(wert) ? ZUSTAENDE[wert] : undefined
    gesehen.add(wert)
    return [feld, wert, ...(z ? woerter(z, gesehen) : [])]
  })
}

/** Zeilen der Tabellen eines Abschnitts von docs/spec-hunde.md, ohne Kopf */
const spec = readFileSync(join(import.meta.dirname, '../../docs/spec-hunde.md'), 'utf8')
const tabelle = (abschnitt: number): string[][] =>
  spec
    .slice(spec.indexOf(`\n## ${abschnitt}. `), spec.indexOf(`\n## ${abschnitt + 1}. `))
    .split('\n')
    .filter((z) => z.startsWith('| ') && !z.startsWith('| |') && !z.startsWith('| id'))
    .map((z) =>
      z
        .split('|')
        .slice(1, -1)
        .map((feld) => feld.trim()),
    )

describe('Vollständig nach Spec: Die Sollzahlen stehen nur dort', () => {
  const alleHunde = ['ronja', ...Object.keys(HUNDE)]
  const jeHund = (liste: readonly { held?: string }[]) => {
    const n = zaehle(liste.flatMap((d) => d.held ?? []))
    return alleHunde.map((h) => n[h] ?? 0)
  }

  it('Endsummen aus §16', () => {
    const von = (...held: string[]) => karten.filter((k) => held.includes(k.held)).length
    const ist: Record<string, number> = {
      Hunde: Object.keys(HELDEN).length,
      'Eigene Karten der Hunde': von(...alleHunde),
      'Neutrale Karten': von('neutral'),
      'Schrott und Flüche': von('schrott', 'fluch'),
      Relikte: relikte.length,
      'davon für alle': relikte.filter((r) => r.held === undefined).length,
      'davon nur für einen Hund': relikte.filter((r) => r.held !== undefined).length,
      Leckerli: Object.keys(LECKERLI).length,
      Ereignisse: spuren.length,
      Gebiete: Object.keys(GEBIETE).length,
      Maschinen: maschinen.length,
      Gruppen: gruppen.length,
      'Stufen über 0': HOECHSTE_STUFE,
      Pakete: PAKETE.length,
      Schalter: Object.keys(SCHALTER).length,
    }
    expect(ist).toEqual(Object.fromEntries(tabelle(16).map((z) => [z[0], Number(z.at(-1))])))
    expect(WAHL.stufen).toHaveLength(HOECHSTE_STUFE + 1)
  })

  it('je Hund: Karten, Relikte, genau ein Leckerli, zwei Pakete; je Gebiet ein eigener Boss', () => {
    expect(jeHund(karten)).toEqual([38, 30, 30, 30, 30, 30, 30])
    expect(jeHund(relikte)).toEqual([6, 6, 6, 6, 6, 6, 6])
    expect(jeHund(Object.values(LECKERLI))).toEqual([1, 1, 1, 1, 1, 1, 1])
    expect(jeHund(PAKETE)).toEqual([0, 2, 2, 2, 2, 2, 2])
    const bosse = gruppen.filter((g) => g.art === 'boss').map((g) => g.maschinen.join())
    expect(new Set(bosse).size).toBe(Object.keys(GEBIETE).length)
  })

  it('Leckerli aus §13: Name, Seltenheit, Hund und Wirkung', () => {
    const zeilen = tabelle(13).filter((z) => z.length === 5)
    expect(zeilen).toHaveLength(8)
    for (const [id, name, selten, fuer, wirkung] of zeilen) {
      const d = LECKERLI[id!]
      expect([d?.name, d?.selten, d?.held ? HELDEN[d.held]?.name : 'alle'], id).toEqual([name, selten, fuer])
      expect(alsText(leckerlitext(id!))).toBe(wirkung)
    }
  })
})

describe('Mengen', () => {
  it('Karten nach Herkunft und Seltenheit', () => {
    expect(zaehle(gemeinsame(KARTEN).map((k) => k.held))).toEqual({
      ronja: 38,
      neutral: 22,
      schrott: 4,
      fluch: 3,
    })
    expect(zaehle(karten.filter((k) => k.held === 'ronja').map((k) => k.selten))).toEqual({
      start: 4,
      klein: 14,
      mittel: 14,
      selten: 6,
    })
  })

  it('50 Relikte, 12 Leckerli, 24 Spuren', () => {
    expect(zaehle(gemeinsame(RELIKTE).map((r) => r.stufe))).toEqual({
      start: 1,
      klein: 15,
      mittel: 11,
      selten: 7,
      boss: 7,
      stand: 9,
    })
    expect([gemeinsame(LECKERLI).length, spuren.length]).toEqual([12, 24])
  })

  it('Relikte vom Marktstand sind für alle Hunde, in keinem Paket und in keinem Ereignis', () => {
    const stand = relikte.filter((r) => r.stufe === 'stand')
    expect(stand.filter((r) => r.held !== undefined || r.karten !== undefined)).toEqual([])
    const vergeben = [
      ...PAKETE.flatMap((p) => p.relikte),
      ...alleFolgen(spuren.flatMap((s) => s.wahl.flatMap((m) => m.folgen))).flatMap((f) =>
        f.t === 'relikt' && f.id ? [f.id] : [],
      ),
    ]
    expect(stand.map((r) => r.id).filter((id) => vergeben.includes(id))).toEqual([])
  })

  it('was Schwung braucht, gibt es nur bei Ronja', () => {
    const neutral = karten.filter((k) => k.held === 'neutral' && k.name !== k.id)
    expect(neutral.filter((k) => k.nurHeld === 'ronja').map((k) => k.id)).toEqual([
      'tiefDurchatmen',
      'guteNase',
    ])
    expect(neutral.filter((k) => k.nurHeld === undefined)).toHaveLength(20)
    const nurRonja = (d: { held?: string }) => d.held === 'ronja'
    expect(
      gemeinsame(RELIKTE)
        .filter(nurRonja)
        .map((r) => r.id)
        .sort(),
    ).toEqual(['brummkreisel', 'discokugel', 'megafon', 'trillerpfeife', 'waermflasche', 'windrad'])
    expect(gemeinsame(RELIKTE).filter((r) => r.held === undefined && r.stufe !== 'start')).toHaveLength(43)
    expect(
      gemeinsame(LECKERLI)
        .filter(nurRonja)
        .map((l) => l.id),
    ).toEqual(['drehwurm'])
  })

  it('Gemeinsames verspricht keine Mechanik eines einzelnen Hundes', () => {
    const neutral = karten.filter((k) => k.held === 'neutral' && k.name !== k.id && !k.nurHeld)
    const relikteAlle = gemeinsame(RELIKTE).filter((r) => r.held === undefined && r.stufe !== 'start')
    const leckerliAlle = gemeinsame(LECKERLI).filter((l) => l.held === undefined)
    for (const d of [...neutral, ...relikteAlle, ...leckerliAlle])
      expect(
        woerter(d).filter((w) => w in MECHANIK),
        d.id,
      ).toEqual([])
    // Die Liste taugt nur, wenn sie bei jedem Hund selbst anschlägt.
    for (const hund of ['ronja', ...Object.keys(HUNDE)]) {
      const eigene = [...karten, ...relikte].filter((d) => d.held === hund)
      if (eigene.length === 0) continue
      const gefunden = new Set(eigene.flatMap((d) => woerter(d)).map((w) => MECHANIK[w]))
      expect(gefunden, hund).toContain(hund)
    }
  })

  it('je Gebiet genug Gruppen, jede mit 1 bis 4 Maschinen und einem Angriff', () => {
    for (const { id, akt, haken } of Object.values(GEBIETE)) {
      const hier = gruppen.filter((g) => g.akt === akt && g.gebiet === (haken ? id : undefined))
      expect(hier.filter((g) => g.leicht).length).toBeGreaterThanOrEqual(3)
      expect(hier.filter((g) => g.art === 'normal' && !g.leicht).length).toBeGreaterThanOrEqual(6)
      expect(hier.filter((g) => g.art === 'hart')).toHaveLength(3)
      expect(hier.filter((g) => g.art === 'boss')).toHaveLength(1)
    }
    for (const g of gruppen) {
      expect(g.maschinen.length).toBeGreaterThan(0)
      expect(g.maschinen.length).toBeLessThanOrEqual(4)
      const greiftAn = (id: string) =>
        muster(maschine(id)).every((m) => zuegeVon(m).some((z) => hatAngriff(id, z)))
      expect(g.maschinen.some(greiftAn), g.id).toBe(true)
    }
    const zusammen = gruppen.map((g) => [g.akt, g.gebiet, ...[...g.maschinen].sort(), g.staerke ?? 1].join())
    expect(new Set(zusammen).size).toBe(gruppen.length)
  })

  it('jede Maschine kommt vor, in Akt 1 nur die aus Garten und Wald', () => {
    const imWeg = new Set(gruppen.flatMap((g) => g.maschinen))
    expect(maschinen.map((m) => m.id).filter((id) => !imWeg.has(id))).toEqual([])
    const erste = new Set([...AKT1, ...WALD].map((m) => m.id))
    for (const g of gruppen.filter((g) => g.akt === 1))
      for (const id of g.maschinen) expect(erste).toContain(id)
  })

  it('jeder Akt hat mindestens 5 Spuren', () => {
    for (const akt of [1, 2, 3])
      expect(spuren.filter((s) => s.akte.includes(akt)).length).toBeGreaterThanOrEqual(5)
  })
})
const zuegeVon = (m: Muster) => (m.art === 'folge' ? m.zuege : m.zuege.map((z) => z.zug))
const hatAngriff = (id: string, zug: string) =>
  maschine(id).zuege[zug]?.tu.some((b) => b.t === 'angriff') ?? false

describe('Verweise', () => {
  it('keine Kennung kommt doppelt vor, auch nicht bei zwei Hunden', () => {
    const hunde = Object.values(HUNDE)
    for (const [was, tafel] of [
      ['KARTEN', KARTEN],
      ['RELIKTE', RELIKTE],
      ['LECKERLI', LECKERLI],
      ['ZUSTAENDE', ZUSTAENDE],
    ] as const) {
      const eigene = hunde.flatMap((h): readonly { id: string }[] => h[was])
      expect(Object.keys(tafel)).toHaveLength(
        gemeinsame<{ id: string; name: string }>(tafel).length + eigene.length,
      )
    }
    const pakete = PAKETE.map((p) => p.id)
    expect(new Set(pakete).size).toBe(pakete.length)
  })

  it('die Kennung ist überall der Schlüssel', () => {
    for (const tafel of [KARTEN, RELIKTE, LECKERLI, ZUSTAENDE, MASCHINEN, GRUPPEN, SPUREN, HELDEN, BEGRIFFE])
      for (const [id, d] of Object.entries(tafel)) expect(d.id).toBe(id)
    for (const m of maschinen) for (const [id, z] of Object.entries(m.zuege)) expect(z.id).toBe(id)
  })

  it('Bausteine nennen nur, was es gibt', () => {
    for (const b of flach(alleBausteine)) {
      if (b.t === 'zustand') zustand(b.z)
      if (b.t === 'karte') karte(b.id)
      expect(b.t).not.toBe('eigen')
    }
    for (const m of maschinen) {
      for (const b of handlungen(m)) {
        if (b.t === 'zustand') zustand(b.z)
        if (b.t === 'karte') karte(b.id)
        if (b.t === 'ruf') maschine(b.maschine)
      }
      for (const z of Object.keys(m.start?.zustaende ?? {})) zustand(z)
      for (const mu of muster(m)) for (const z of zuegeVon(mu)) expect(m.zuege).toHaveProperty(z)
      const benutzt = new Set(muster(m).flatMap(zuegeVon))
      expect(Object.keys(m.zuege).filter((z) => !benutzt.has(z))).toEqual([])
    }
    for (const g of gruppen) {
      g.maschinen.forEach(maschine)
      if (g.gebiet) expect(GEBIETE[g.gebiet]?.akt, g.id).toBe(g.akt)
    }
  })

  it('Held, Pakete, Spuren', () => {
    const ronja = HELDEN.ronja!
    expect(zaehle(ronja.deck)).toEqual({ schnapper: 4, ducken: 4, pirouette: 1, anlauf: 1 })
    ronja.deck.forEach((id) => karte(id))
    relikt(ronja.relikt)
    const gemeinsam = PAKETE.filter((p) => p.held === undefined)
    const ausPaketen = gemeinsam.flatMap((p) => [...p.karten, ...p.relikte])
    expect(new Set(ausPaketen).size).toBe(15)
    for (const p of PAKETE) {
      if (p.held === undefined) expect(p.karten.length + p.relikte.length).toBe(3)
      p.karten.forEach((id) => karte(id))
      p.relikte.forEach(relikt)
    }
    for (const s of spuren)
      for (const f of s.wahl.flatMap((m) => alleFolgen(m.folgen))) {
        if (f.t === 'karte') karte(f.id)
        if (f.t === 'relikt' && f.id) relikt(f.id)
        if (f.t === 'leckerli' && f.id) leckerli(f.id)
        if (f.t === 'kampf') for (const akt of s.akte) expect(gruppe(f.gruppe).akt).toBe(akt)
      }
  })

  it('Pakete gehen der Reihe nach auf: `punkte` ist die Gesamtsumme und steigt streng', () => {
    const p = PAKETE.filter((x) => x.held === undefined).map((x) => x.punkte)
    expect(p).toHaveLength(5)
    for (let i = 1; i < p.length; i++) expect(p[i]!).toBeGreaterThan(p[i - 1]!)
    // Akt 1 geschafft: 10 Reihen und ein Boss
    expect(p[0]).toBeLessThanOrEqual(10 * 5 + 50)
  })
})

describe('Bilder', () => {
  const POSEN =
    'biss bellen heulen wurf graben stampfen schuetteln lauf sprung fall pirouette sitz schmusen liegen wache'
  const HUNDE = 'ronja gaius hera yuki ivy ava tschiggi'.split(' ')
  const ANZEIGE =
    'kraft schutz puste schwung knochen deck ablage nachziehen verbraucht menue stern krone ' +
    'selten_klein selten_mittel selten_selten art_angriff art_trick art_talent art_schrott art_fluch'
  const DAZU =
    'pirouette wucht rudelruf schall rudel stampfer mauer handschuh baelle nase schaufel gewitter seife flocke betaeubt zahn'
  /** Zustände aus docs/inhalt.md, die ein Bild haben */
  const ZUSTANDSBILDER =
    'biss flink matt markiert zerzaust struppig erholung decke blech vorrat taeuschung doppelt leitwoelfin ' +
    'dauerdreher nichtZuBremsen zugluft kuschelkoenigin tarnung ausweichen eisfach druck blechpanzer bund schnell ' +
    'nass frost eingefroren jagdfieber'
  const FIGUREN =
    'toaster waschmaschine drohne tumbler maehroboter mikrowelle schnitter geschirrspueler boiler backofen ' +
    'kuehlschrank kehrmaschine laufband presse werk laubblaeser holzspalter hochdruckreiniger tauchsieder ' +
    'schneekanone seilwinde haecksler pumpe'
  const symbole = new Set([
    ...ANZEIGE.split(' '),
    ...DAZU.split(' '),
    ...ZUSTANDSBILDER.split(' ').map((z) => `zustand_${z}`),
  ])
  const posen = new Set(POSEN.split(' '))
  const figuren = new Set(FIGUREN.split(' '))

  it('Karten: Pose und Symbol gibt es, Rufkarten zeigen den gerufenen Hund', () => {
    for (const k of gemeinsame(KARTEN)) {
      expect(posen, k.id).toContain(k.bild.pose)
      expect(symbole, k.id).toContain(k.bild.symbol)
      expect(k.bild.hund, k.id).toBe(k.ruf ? k.name.replace('Ruf: ', '').toLowerCase() : undefined)
    }
  })

  it('Zustände', () => {
    for (const z of gemeinsame(ZUSTAENDE)) expect(symbole).toContain(`zustand_${z.bild ?? z.id}`)
  })

  it('Maschinen und Spuren', () => {
    for (const m of maschinen) expect(figuren).toContain(m.bild ?? m.id)
    for (const s of spuren) {
      const [wer = '', was = ''] = (s.bild ?? '').split('_')
      expect(
        s.pose
          ? posen.has(s.pose)
          : HUNDE.includes(wer)
            ? posen.has(was)
            : figuren.has(wer) && ['0', '1', 'ko'].includes(was),
        s.id,
      ).toBe(true)
    }
  })

  it('kein Hund begegnet sich selbst: Wer in einer Spur vorkommt, steht im Feld «hund»', () => {
    for (const s of spuren) {
      const texte = [s.name, s.text, ...s.wahl.flatMap((m) => [m.text, m.danach, m.danachSonst ?? ''])]
      const genannt = HUNDE.filter((h) => new RegExp(`\\b${h}s?\\b`, 'i').test(texte.join(' ')))
      const gezeigt = HUNDE.filter((h) => s.bild?.startsWith(`${h}_`))
      expect([...new Set([...genannt, ...gezeigt])], s.id).toEqual(s.hund ? [s.hund] : [])
      // Den gespielten Hund zeigt nur `pose`.
      expect(s.bild === undefined, s.id).toBe(s.pose !== undefined)
    }
    for (const h of HUNDE)
      for (const akt of [1, 2, 3])
        expect(
          spuren.filter((s) => s.akte.includes(akt) && s.hund !== h).length,
          `${h} ${akt}`,
        ).toBeGreaterThanOrEqual(8)
  })
})

it('jede Spielweise hat mindestens drei Relikte', () => {
  const passt = {
    wirbel: (r: (typeof relikte)[number]) =>
      (r.haken ?? []).some(
        (h) =>
          h.wann === 'pirouette' ||
          flach(h.tu).some((b) => b.t === 'schwung' || (b.t === 'wenn' && b.bed.art === 'inFahrt')),
      ),
    decke: (r: (typeof relikte)[number]) =>
      r.stufe !== 'start' &&
      (r.regeln?.schutzBleibt !== undefined ||
        (r.haken ?? []).some((h) =>
          flach(h.tu).some(
            (b) => (b.t === 'zustand' && b.z === 'decke') || (b.t === 'wenn' && b.bed.art === 'schutzUebrig'),
          ),
        )),
    ruf: (r: (typeof relikte)[number]) =>
      r.regeln?.rufRabatt !== undefined || (r.haken ?? []).some((h) => h.wann === 'verbraucht'),
  }
  for (const [weise, f] of Object.entries(passt))
    expect(relikte.filter(f).length, weise).toBeGreaterThanOrEqual(3)
})

describe('Spuren', () => {
  const moeglichkeiten = spuren.flatMap((s) => s.wahl.map((m) => ({ s, m })))

  it('2 bis 3 Möglichkeiten, höchstens zwei Sätze, höchstens eine Deckwahl', () => {
    for (const s of spuren) {
      expect(s.wahl.length === 2 || s.wahl.length === 3).toBe(true)
      expect(s.text.match(/[.!?](\s|$)/g)?.length ?? 0, s.id).toBeLessThanOrEqual(2)
      // Ohne Mittel bleibt immer etwas wählbar.
      expect(
        s.wahl.some((m) => !m.braucht),
        s.id,
      ).toBe(true)
    }
    for (const { s, m } of moeglichkeiten) {
      expect(m.folgen.length).toBeGreaterThan(0)
      expect(alleFolgen(m.folgen).filter((f) => f.t === 'deck').length, s.id).toBeLessThanOrEqual(1)
      expect(m.danachSonst !== undefined, s.id).toBe(m.folgen.some((f) => f.t === 'chance'))
    }
  })

  it('was es kostet, ist auch verlangt', () => {
    for (const { s, m } of moeglichkeiten)
      for (const f of alleFolgen(m.folgen)) {
        if (f.t === 'knochen' && f.n < 0) expect(m.braucht?.knochen, s.id).toBe(-f.n)
        if (f.t === 'kraft' && f.n < 0) expect(m.braucht?.kraft, s.id).toBe(1 - f.n)
        if (f.t === 'leckerli') expect(m.braucht?.leckerliplatz, s.id).toBe(true)
      }
  })
})

describe('Maschinen', () => {
  it('jede Handlung hat höchstens einen Angriff und ein bis zwei passende Absichten', () => {
    for (const m of maschinen)
      for (const z of Object.values(m.zuege)) {
        const wo = `${m.id}/${z.id}`
        expect(z.tu.filter((b) => b.t === 'angriff').length, wo).toBeLessThanOrEqual(1)
        expect(z.absicht.length === 1 || z.absicht.length === 2, wo).toBe(true)
        expect(z.absicht.includes('angriff'), wo).toBe(hatAngriff(m.id, z.id))
        expect(z.absicht.includes('ruf'), wo).toBe(z.tu.some((b) => b.t === 'ruf'))
        expect(z.absicht.includes('schrott'), wo).toBe(z.tu.some((b) => b.t === 'karte'))
        expect(z.name.length, wo).toBeLessThanOrEqual(24)
      }
  })

  it('wer andere verstärkt, steht rechts von ihnen: Das wirkt erst ab der nächsten Runde', () => {
    for (const g of gruppen)
      g.maschinen.forEach((id, i) => {
        const verstaerkt = Object.values(maschine(id).zuege).some((z) =>
          z.tu.some((b) => b.t === 'zustand' && b.ziel === 'andere'),
        )
        if (verstaerkt) expect(i, g.id).toBe(g.maschinen.length - 1)
      })
  })

  it('gleiche Maschinen mit fester Folge beginnen an verschiedenen Stellen', () => {
    for (const g of gruppen) {
      const stellen = g.maschinen.flatMap((id, i) =>
        maschine(id).muster.art === 'folge' ? [`${id} ${g.versatz?.[i] ?? 0}`] : [],
      )
      expect(new Set(stellen).size, g.id).toBe(stellen.length)
      if (g.versatz) expect(g.versatz).toHaveLength(g.maschinen.length)
    }
  })

  it('Laufband und Presse nur verstärkt, mit den Zahlen aus der Spec', () => {
    for (const g of gruppen)
      if (g.maschinen.some((id) => ['laufband', 'presse'].includes(id)))
        expect(g.staerke, g.id).toBe(VERSTAERKT)
    const l = neuerLauf({ seed: 'WERK', held: 'ronja', stufe: 0, frei: [] })
    starteKampf(l, 'presswerk', [])
    const g = l.kampf!.gegner
    expect(g.map((x) => x.maxKraft)).toEqual([160, 109])
    g[0]!.absicht = { zug: 'runter' }
    g[1]!.absicht = { zug: 'band' }
    expect(g.map((x) => absichtSchaden(l, x.nr)?.schaden)).toEqual([44, 16])
  })

  it('Schutz, der nie verfällt, wächst nicht nach: Sonst endet der Kampf nie', () => {
    for (const m of maschinen.filter((x) => x.start?.zustaende?.blechpanzer))
      expect(handlungen(m).filter((b) => b.t === 'schutz' && b.ziel === 'selbst')).toEqual([])
  })

  it('jede hat einen Tipp; nennt er eine Zahl, stimmt sie', () => {
    for (const m of maschinen) expect(m.tipp?.length ?? 0, m.id).toBeGreaterThan(10)
    expect(maschinen.filter((m) => /\d/.test(m.tipp ?? '')).map((m) => m.id)).toEqual([
      'mikrowelle',
      'kehrmaschine',
      'pumpe',
    ])
    expect(MASCHINEN.kehrmaschine!.tipp).toContain('12 Kraft')
    for (const id of ['mikrowelle', 'pumpe'])
      expect(MASCHINEN[id]!.tipp).toContain(`${MASCHINEN[id]!.abbruchAb} Schaden`)
  })
})

it('Sprache: kein ß, keine Emojis, nichts aus dem Vorbild', () => {
  const texte: string[] = []
  const sammle = (v: unknown): void => {
    if (typeof v === 'string') texte.push(v)
    else if (typeof v === 'object' && v !== null) Object.values(v).forEach(sammle)
  }
  sammle([
    KARTEN,
    RELIKTE,
    LECKERLI,
    ZUSTAENDE,
    MASCHINEN,
    GRUPPEN,
    GEBIETE,
    SPUREN,
    HELDEN,
    PAKETE,
    BEGRIFFE,
  ])
  const alles = texte.join('\n')
  expect(alles).not.toMatch(/ß/)
  expect(alles).not.toMatch(/\p{Extended_Pictographic}/u)
  // Namen von Figuren, Karten, Relikten und Zuständen des Vorbilds, englisch und deutsch
  expect(alles).not.toMatch(
    /\b(slay|spire|ironclad|silent|defect|watcher|neow|strike|defend|bash|vulnerable|weak|frail|exhaust|ethereal|innate|retain|vajra|akabeko|burning blood|ectoplasm|jaw worm|cultist|louse|gremlin|nob|lagavulin|sentry|hexaghost|guardian|slime|automaton|champ|awakened|donu|deca|verwundbar|gebrechlich)\b/i,
  )
})
