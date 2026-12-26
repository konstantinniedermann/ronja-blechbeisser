// Was die Schirme aus dem Zustand ableiten. Rein und ohne DOM, damit es sich ohne Browser prüfen lässt.
import { HELDEN, heldDef, karte as karteDef, leckerli, relikt } from '../../daten/index.ts'
import { erlaubt, tu } from '../../sim/lauf.ts'
import type {
  Befehl,
  Ereignis,
  Folge,
  HeldId,
  Kartenart,
  Knoten,
  Lauf,
  Moeglichkeit,
  Regel,
  Relikt,
  SpurDef,
  Ware,
} from '../../sim/typen.ts'
import { bildpfad, hundeort, kartenbild, ortsbild, symbolpfad } from '../bild.ts'
import { GESCHEHEN, HUNDENAME, LOHN, MODUS, SPUR, STAND } from '../texte.ts'

export const darf = (l: Lauf, b: Befehl): boolean =>
  erlaubt(l).some((x) => Object.entries(x).every(([k, v]) => (b as Record<string, unknown>)[k] === v))

export const hatPlatz = (l: Lauf) => l.leckerli.includes(null)

/** Warum sich eine Ware nicht kaufen lässt; null: geht */
export function wareGrund(l: Lauf, w: Ware): string | null {
  if (w.verkauft) return STAND.verkauft
  if (w.art === 'leckerli' && !hatPlatz(l)) return LOHN.keinPlatz
  return w.preis > l.knochen ? STAND.fehlt(w.preis - l.knochen) : null
}

/** Warum eine Möglichkeit gesperrt ist; null: wählbar */
export function spurGrund(l: Lauf, m: Moeglichkeit): string | null {
  const { knochen = 0, kraft = 0, leckerliplatz = false } = m.braucht ?? {}
  if (l.knochen < knochen) return SPUR.fehltKnochen(knochen - l.knochen)
  if (l.kraft < kraft) return SPUR.fehltKraft(kraft)
  return leckerliplatz && !hatPlatz(l) ? SPUR.keinPlatz : null
}

const heilt = (f: Folge) => f.t === 'kraftAnteil' || (f.t === 'kraft' && f.n > 0)
/** Verspricht diese Möglichkeit Kraft, obwohl Ronja schon alle hat? */
export function heiltUmsonst(l: Lauf, m: Moeglichkeit): boolean {
  const erste = m.folgen.find((f) => f.t === 'kraftAnteil' || f.t === 'kraft' || f.t === 'maxKraft')
  return !!erste && heilt(erste) && l.kraft >= l.maxKraft
}

/** Ist der Lauf vorbei? Dann gibt es nichts weiterzuspielen, nur noch das Schlussbild. */
export const istZuEnde = (l: Lauf): boolean => l.phase === 'sieg' || l.phase === 'niederlage'

/** So viel Kraft bringt Schlafen gerade; null: nicht erlaubt. Gerechnet von der Simulation selbst. */
export function schlafBringt(l: Lauf): number | null {
  const nachher = tu({ ...l, wahl: null }, { art: 'rast', tat: 'schlafen' }).lauf
  return nachher.rast?.getan && !l.rast?.getan ? nachher.kraft - l.kraft : null
}

export const hundename = (held: HeldId): string => HELDEN[held]?.name ?? HUNDENAME[held]
/** Datum auf dem Gerät als JJJJ-MM-TT */
export const tagesdatum = (d: Date): string =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
/** «4.3.2027» aus «2027-03-04» */
export const datumstext = (datum: string): string => datum.split('-').reverse().map(Number).join('.')
/** Name des Modus; null: gewöhnlicher Lauf */
export function modusname(l: Pick<Lauf, 'modus' | 'eigenerSeed'>): string | null {
  if (l.modus === 'tag') return l.eigenerSeed ? MODUS.uebung : MODUS.tag
  if (l.modus === 'eigen') return MODUS.eigen
  return l.modus === 'endlos' ? MODUS.endlos : null
}

/** Das erste Relikt mit dieser Regel */
export const reliktMit = (l: Lauf, regel: Regel): Relikt | undefined =>
  l.relikte.find((r) => relikt(r.id).regeln?.[regel])

// ---------- Karten ----------
export type Ordnung = 'erhalten' | 'art' | 'kosten' | 'name'
export interface Deckkarte {
  id: string
  plus: boolean
  nr?: number
}
const ARTEN: Kartenart[] = ['angriff', 'trick', 'talent', 'schrott', 'fluch']
/** Neue Liste. Gleichstand entscheidet der Name, danach die Reihenfolge im Deck. */
export function ordne<T extends Deckkarte>(deck: readonly T[], nach: Ordnung): T[] {
  if (nach === 'erhalten') return [...deck]
  const wert = (k: T) => {
    const d = karteDef(k.id, k.plus)
    return nach === 'art' ? ARTEN.indexOf(d.art) : nach === 'kosten' ? (d.kosten ?? 99) : 0
  }
  return [...deck].sort(
    (a, b) =>
      wert(a) - wert(b) ||
      karteDef(a.id).name.localeCompare(karteDef(b.id).name, 'de') ||
      Number(a.plus) - Number(b.plus),
  )
}
export const ausbaubar = (id: string): boolean => !['schrott', 'fluch'].includes(karteDef(id).art)

/** Verschiedene Startkarten mit Anzahl */
export function startkarten(held: HeldId): { id: string; anzahl: number }[] {
  const { deck } = heldDef(held)
  return [...new Set(deck)].map((id) => ({ id, anzahl: deck.filter((x) => x === id).length }))
}

// ---------- Was geschah ----------
export interface Zeile {
  symbol: string
  text: string
  /** Was sich dazu nachlesen lässt */
  lesen?: { was: 'karte' | 'relikt' | 'leckerli'; id: string }
}
export function geschehen(liste: readonly Ereignis[]): Zeile[] {
  return liste.flatMap((e): Zeile[] => {
    switch (e.art) {
      case 'knochen':
        return [{ symbol: 'knochen', text: GESCHEHEN.knochen(e.n) }]
      case 'heilen':
        return [{ symbol: 'kraft', text: GESCHEHEN.heilen(e.n) }]
      case 'schaden':
        return [{ symbol: 'kraft', text: GESCHEHEN.schaden(e.kraft) }]
      case 'maxKraft':
        return [{ symbol: 'kraft', text: GESCHEHEN.maxKraft(e.n) }]
      case 'erhalten': {
        const lesen = { was: e.was, id: e.id }
        if (e.was === 'relikt')
          return [{ symbol: `relikt_${e.id}`, text: GESCHEHEN.erhalten(relikt(e.id).name), lesen }]
        if (e.was === 'leckerli')
          return [{ symbol: `leckerli_${e.id}`, text: GESCHEHEN.erhalten(leckerli(e.id).name), lesen }]
        const d = karteDef(e.id)
        return [{ symbol: `art_${d.art}`, text: GESCHEHEN.erhalten(d.name), lesen }]
      }
      case 'entfernt':
        return [{ symbol: 'verbraucht', text: GESCHEHEN.entfernt(karteDef(e.id).name) }]
      case 'ausgebaut':
        return [
          {
            symbol: 'stern',
            text: GESCHEHEN.ausgebaut(karteDef(e.id).name),
            lesen: { was: 'karte', id: e.id },
          },
        ]
      default:
        return []
    }
  })
}

// ---------- Weg ----------
export type Lage = 'hier' | 'gegangen' | 'moeglich' | 'fern' | 'gesperrt' | 'vorbei'
const REIHEN = 10
export const gleicherOrt = (a: { reihe: number; spalte: number }, b: { reihe: number; spalte: number }) =>
  a.reihe === b.reihe && a.spalte === b.spalte

/** Stelle auf der Karte in Prozent. Kleine feste Verschiebungen, damit es nach Weg aussieht und nicht nach Tabelle. */
export function stelle(k: Knoten): { x: number; y: number } {
  const versatz = k.art === 'boss' ? 0 : (((k.reihe * 7 + k.spalte * 5) % 5) - 2) * 1.1
  return { x: 10 + k.spalte * 20 + versatz, y: 100 - ((k.reihe - 0.5) / REIHEN) * 100 }
}

/**
 * Gegangene Orte dieses Akts. Der Zustand kennt nur den jetzigen Ort; `spalten` hat die Oberfläche unterwegs gemerkt.
 * Passt das nicht zusammen, gilt nur der jetzige.
 */
export function gegangen(l: Lauf, spalten: readonly number[]): Knoten[] {
  if (l.reihe === 0) return []
  const finde = (reihe: number, spalte: number | undefined) =>
    l.weg.knoten.find((k) => k.reihe === reihe && k.spalte === spalte)
  const pfad = Array.from({ length: l.reihe }, (_, i) => finde(i + 1, spalten[i]))
  const ganz = pfad.every((k, i) => k && (i === 0 || pfad[i - 1]?.nach.includes(k.spalte)))
  const hier = finde(l.reihe, l.spalte)
  if (ganz && hier && pfad.at(-1) === hier) return pfad as Knoten[]
  return hier ? [hier] : []
}

export function lagen(l: Lauf, pfad: readonly Knoten[]): Map<Knoten, Lage> {
  const naechste = new Set(
    erlaubt({ ...l, phase: 'weg', wahl: null }).flatMap((b) =>
      b.art === 'gehe' ? [`${b.reihe}-${b.spalte}`] : [],
    ),
  )
  const offen = new Set(l.weg.knoten.filter((k) => naechste.has(`${k.reihe}-${k.spalte}`)))
  for (const k of [...l.weg.knoten].sort((a, b) => a.reihe - b.reihe))
    if (offen.has(k))
      for (const n of l.weg.knoten) if (n.reihe === k.reihe + 1 && k.nach.includes(n.spalte)) offen.add(n)
  return new Map(
    l.weg.knoten.map((k): [Knoten, Lage] => {
      if (gleicherOrt(k, l)) return [k, 'hier']
      if (pfad.includes(k)) return [k, 'gegangen']
      if (naechste.has(`${k.reihe}-${k.spalte}`)) return [k, 'moeglich']
      if (k.reihe <= l.reihe) return [k, 'vorbei']
      return [k, offen.has(k) ? 'fern' : 'gesperrt']
    }),
  )
}

/** Bild einer Spur: Hunde liegen bei den Karten, Maschinen bei den Figuren. */
export function spurbild(s: SpurDef, held: HeldId): string | null {
  if (s.pose) return bildpfad('karten', `${held}_${s.pose}`)
  if (!s.bild) return null
  return bildpfad(HUNDE.some((h) => s.bild?.startsWith(`${h}_`)) ? 'karten' : 'figuren', s.bild)
}

// ---------- Bilder im Voraus ----------
const ORTE = ['kampf', 'hart', 'rast', 'stand', 'kiste', 'spur', 'boss'].map((art) =>
  symbolpfad(`ort_${art}`),
)
const HUNDE = Object.keys(HUNDENAME)
/** Bilder, die der nächste Schirm wahrscheinlich braucht */
export function voraus(ansicht: string, l: Lauf | null): string[] {
  if (['titel', 'neu', 'eigen', 'tag'].includes(ansicht))
    return [
      ...ORTE,
      ...['deck', 'menue', 'kraft', 'knochen', 'schwung', `relikt_${heldDef('ronja').relikt}`].map(
        symbolpfad,
      ),
      ...startkarten('ronja').map((k) => kartenbild(karteDef(k.id))),
      ...HUNDE.map((h) => bildpfad('karten', `${h}_wache`)),
      bildpfad('karten', 'ronja_lauf'),
      ...[hundeort('akt1', l?.held ?? 'ronja'), 'garten'].map(ortsbild),
    ]
  if (ansicht !== 'lauf' || !l) return []
  // Im Endlos entscheidet erst das Los, wohin es geht.
  if (l.lohn?.boss && l.endlos === undefined)
    return [hundeort(`akt${l.akt + 1}`, l.held), ['garten', 'markt', 'berg'][l.akt] ?? 'berg'].map(ortsbild)
  return [
    ...ORTE,
    ...['kiste_offen', 'verbraucht', 'pirouette'].map(symbolpfad),
    ...['liegen', 'schmusen', 'lauf'].map((pose) => bildpfad('karten', `${l.held}_${pose}`)),
  ]
}
