// Eingang der Simulation: neuer Lauf, Befehl ausführen, erlaubte Befehle.
import { GEBIETE, HELDEN, PAKETE, SCHALTER, heldDef } from '../daten/index.ts'
import { befehlKampf, erlaubtKampf } from './kampf.ts'
import { kopiere } from './kopie.ts'
import { bossLohn, wuerfeldeck, ziehRelikt } from './lohn.ts'
import { befehlOrt, erhalteRelikt, erlaubtOrt } from './orte.ts'
import type { Befehl, Ereignis, HeldId, Karte, Lauf } from './typen.ts'
import { baueWeg } from './weg.ts'
import { stroeme, waehleAus } from './zufall.ts'

/** Bei unverträglichen Änderungen am Zustand erhöhen: Ältere Zwischenstände werden dann verworfen. */
export const FASSUNG = 1
export const KRAFTFLUCH = 'schlechtesGewissen'

/** Steht in `Lauf.ende` statt einer Maschine, wenn der Spieler aufgegeben hat. */
export const AUFGEGEBEN = 'aufgegeben'

export interface LaufWahl {
  seed: string
  held: HeldId
  stufe: number
  frei: string[]
  /** Der Lauf zählt nichts: eingegebene Seriennummer, Eigene Regeln, Übung */
  eigenerSeed?: boolean
  modus?: 'tag' | 'eigen'
  schalter?: string[]
  /** Offene neue Gebiete */
  gebiete?: string[]
}

const KNOCHEN_ANFANG = 60
/** Schalter, die nur beim Anlegen wirken. Einzige Stelle: Steht das Feld dafür in SchalterDef, kommt es von dort. */
const BEGINN: Record<string, { knochen?: number; relikte?: number; wuerfeldeck?: true }> = {
  gespartes: { knochen: 300 },
  wuerfeldeck: { wuerfeldeck: true },
  dachbodenfund: { relikte: 3 },
}

export function neuerLauf(o: LaufWahl): Lauf {
  const held = heldDef(o.held)
  const zufall = stroeme(o.seed)
  const beginn = (o.schalter ?? []).flatMap((id) => BEGINN[id] ?? [])
  const gewuerfelt = beginn.some((b) => b.wuerfeldeck) ? wuerfeldeck({ ...o, zufall }) : []
  const deck: Karte[] = (gewuerfelt.length > 0 ? gewuerfelt : held.deck).map((id, i) => ({
    nr: i + 1,
    id,
    plus: false,
  }))
  if (o.stufe >= 5) deck.push({ nr: deck.length + 1, id: KRAFTFLUCH, plus: false })
  const l: Lauf = {
    v: FASSUNG,
    seed: o.seed,
    eigenerSeed: o.eigenerSeed ?? false,
    zufall,
    held: o.held,
    stufe: o.stufe,
    frei: [...o.frei],
    akt: 1,
    weg: { knoten: [], boss: '' },
    reihe: 0,
    spalte: 0,
    kraft: held.kraft,
    maxKraft: held.kraft,
    knochen: Math.max(KNOCHEN_ANFANG, ...beginn.map((b) => b.knochen ?? 0)),
    deck,
    naechsteNr: deck.length + 1,
    relikte: [],
    leckerli: [null, null, null],
    phase: 'weg',
    kampf: null,
    lohn: null,
    stand: null,
    kiste: null,
    spur: null,
    rast: null,
    wahl: null,
    seltenPlus: 0,
    leckerliChance: 40,
    entfernPreis: 75,
    gesehen: { gruppen: [], spuren: [], relikte: [] },
    zaehler: { karten: 0, reihen: 0, harte: 0, bosse: 0, kaempfeImAkt: 0, zuege: 0 },
    ende: null,
    ...(o.modus ? { modus: o.modus } : {}),
    ...(o.schalter ? { schalter: [...o.schalter] } : {}),
    ...(o.gebiete ? { gebiete: [...o.gebiete] } : {}),
  }
  erhalteRelikt(l, held.relikt, [])
  for (let n = beginn.reduce((summe, b) => summe + (b.relikte ?? 0), 0); n > 0; n--) {
    const id = ziehRelikt(l, 'orte')
    if (id !== null) erhalteRelikt(l, id, [])
  }
  l.weg = baueWeg(l)
  return l
}

// ---------- Tageslauf ----------
export const TAG_STUFE = 1
/** Hund und Schalter des Tages, für alle gleich */
export function tageswahl(seed: string): { held: HeldId; schalter: string[] } {
  const w = { zufall: stroeme(`${seed}:wahl`) }
  const held = waehleAus(w, 'weg', Object.values(HELDEN)).id
  const regeln = Object.keys(SCHALTER)
  return { held, schalter: regeln.length > 0 ? [waehleAus(w, 'orte', regeln)] : [] }
}
/** Alle Pakete und Gebiete sind offen, damit alle dasselbe sehen. `uebung`: ein weiterer Versuch am selben Tag */
export const tageslauf = (seed: string, uebung: boolean): Lauf =>
  neuerLauf({
    ...tageswahl(seed),
    seed,
    stufe: TAG_STUFE,
    modus: 'tag',
    eigenerSeed: uebung,
    frei: PAKETE.flatMap((p) => [...p.karten, ...p.relikte]),
    gebiete: Object.values(GEBIETE).flatMap((g) => (g.haken ? [g.id] : [])),
  })

// ---------- Endlos ----------
/** Nach dem Sieg geht nur ein gewöhnlicher Lauf weiter. */
export const darfHinauf = (l: Lauf): boolean => l.phase === 'sieg' && l.modus === undefined
/** Vom Sieg in den Endlos: volle Kraft und Lohn, danach folgt Akt 4. Sonst bleibt der Lauf, wie er ist. */
export function weiterHinauf(l: Lauf): Lauf {
  if (!darfHinauf(l)) return l
  const neu: Lauf = { ...kopiere(l), modus: 'endlos', endlos: 0, phase: 'lohn' }
  neu.kraft = neu.maxKraft
  neu.lohn = { posten: bossLohn(neu), boss: true }
  return neu
}

/** Führt einen Befehl aus. Der übergebene Lauf bleibt unverändert; unerlaubt: derselbe Lauf, leere Liste. */
export function tu(l: Lauf, b: Befehl): { lauf: Lauf; ereignisse: Ereignis[] } {
  const neu = kopiere(l)
  const ereignisse: Ereignis[] = []
  const getan = neu.phase === 'kampf' ? befehlKampf(neu, b, ereignisse) : befehlOrt(neu, b, ereignisse)
  return getan ? { lauf: neu, ereignisse } : { lauf: l, ereignisse: [] }
}

/** Beendet den Lauf als Niederlage mit dem Vermerk AUFGEGEBEN. Ein beendeter Lauf bleibt, wie er ist. */
export function gibAuf(l: Lauf): Lauf {
  if (l.phase === 'sieg' || l.phase === 'niederlage') return l
  return {
    ...kopiere(l),
    phase: 'niederlage',
    ende: AUFGEGEBEN,
    kampf: null,
    lohn: null,
    stand: null,
    kiste: null,
    spur: null,
    rast: null,
    wahl: null,
  }
}

/** Alle erlaubten Befehle. Bei Wahlen mit mehreren Karten reicht je Karte ein Beispiel. */
export function erlaubt(l: Lauf): Befehl[] {
  return l.phase === 'kampf' ? erlaubtKampf(l) : erlaubtOrt(l)
}
