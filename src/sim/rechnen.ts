// Alle Zahlen des Kampfs: Regelwerte, Zähler, Schaden, Schutz. Nichts hier verändert etwas.
// Kartentext, Vorschau, Absicht und wirklicher Treffer benutzen dieselben Funktionen.
import { attribut, GRUPPEN, HELDEN, RELIKTE, SCHALTER, ZUSTAENDE } from '../daten/index.ts'
import { lebende, lebender } from './lage.ts'
import type {
  Auftrag,
  Bedingung,
  Gegner,
  Kampf,
  Lauf,
  MaschinenBaustein,
  Regel,
  Zaehler,
  Zahl,
  Zustand,
} from './typen.ts'

export const SCHWUNG_HOECHSTENS = 10
export const IN_FAHRT = 5
export const HAND_HOECHSTENS = 10
export const GEGNER_HOECHSTENS = 4

export const hatZustand = (g: Gegner, z: Zustand) => (g.zustaende[z] ?? 0) > 0

type Zustaende = Record<string, number>
type Angriff = Extract<MaschinenBaustein, { t: 'angriff' }>

/** Regelwert aus einer Reihe von Zuständen */
export function regelAus(zustaende: Zustaende, r: Regel): number {
  let summe = 0
  for (const id in zustaende) {
    const d = ZUSTAENDE[id]
    const wert = d?.regeln?.[r]
    if (wert) summe += d.fest ? wert : wert * (zustaende[id] ?? 0)
  }
  return summe
}

/** Regelwert für den Helden: Zustände, Relikte, der Hund selbst und die Schalter des Laufs zusammen */
export function regel(l: Lauf, r: Regel): number {
  let summe = l.kampf ? regelAus(l.kampf.zustaende, r) : 0
  for (const { id } of l.relikte) summe += RELIKTE[id]?.regeln?.[r] ?? 0
  summe += HELDEN[l.held]?.regeln?.[r] ?? 0
  return l.schalter ? summe + schalterRegel(l, r) : summe
}

export const schalterRegel = (l: Lauf, r: Regel): number =>
  (l.schalter ?? []).reduce((summe, id) => summe + (SCHALTER[id]?.regeln?.[r] ?? 0), 0)

/** Der grösste einzelne Wert statt der Summe */
export function regelHoechstens(l: Lauf, r: Regel): number {
  let hoechste = Math.max(HELDEN[l.held]?.regeln?.[r] ?? 0, schalterRegel(l, r))
  for (const { id } of l.relikte) hoechste = Math.max(hoechste, RELIKTE[id]?.regeln?.[r] ?? 0)
  for (const [id, n] of Object.entries(l.kampf?.zustaende ?? {}))
    hoechste = Math.max(hoechste, regelAus({ [id]: n }, r))
  return hoechste
}

const OELFLECK = 'oelfleck'
/** Ölflecke im Kampf; verbrauchte und eingesaugte zählen nicht */
function oelflecke(k: Kampf): number {
  let n = 0
  for (const stapel of [k.hand, k.zug, k.ablage]) for (const c of stapel) if (c.id === OELFLECK) n++
  return n
}

/** Was eine Zahl ausser dem Lauf noch kennt */
export interface Zahlumfeld {
  schwung: number | null
  stapel: number
  wucht?: number
  /** Nummer der gewählten Maschine */
  ziel?: number | null
  /** Nur für Texte: Die Karte liegt noch auf der Hand und zählt sich nicht mit. */
  nochAufDerHand?: boolean
}

/** `zustand`: für Zähler, die Zustände zählen */
export function zaehlerWert(l: Lauf, z: Zaehler, u?: Zahlumfeld, zustand: Zustand = ''): number {
  if (z === 'fehlendeKraft') return l.maxKraft - l.kraft
  if (z === 'stapel') return u?.stapel ?? 0
  if (z === 'wucht') return u?.wucht ?? 0
  const k = l.kampf
  if (!k) return 0
  switch (z) {
    case 'schwung':
      return u?.schwung ?? k.schwung
    case 'schutz':
      return k.schutz
    case 'gespielt':
      return k.gespieltImZug
    case 'verbraucht':
      return k.verbrauchtImKampf
    case 'hand':
      return k.hand.length - (u?.nochAufDerHand ? 1 : 0)
    case 'oelfleck':
      return oelflecke(k)
    case 'baelle':
      return k.baelle?.length ?? 0
    case 'echos':
      return k.echos?.length ?? 0
    case 'gruben':
      return k.gruben?.length ?? 0
    case 'maschinen':
      return lebende(k).length
    case 'maschinenMit':
      return lebende(k).filter((g) => hatZustand(g, zustand)).length
    case 'beiDir':
      return k.zustaende[zustand] ?? 0
    case 'amZiel':
      return lebender(k, u?.ziel)?.zustaende[zustand] ?? 0
  }
}

/** Wert einer Zahl, ohne Biss, Flink und so weiter. Ohne Lauf (Sammlung) stehen alle Zähler auf 0. */
export function zahlWert(l: Lauf | null, z: Zahl, plus: boolean, u?: Zahlumfeld): number {
  // Ausserhalb eines Hakens gibt es keine Höhe, dort zählt die Zahl einfach.
  const hoehe = z.jeStapel ? u?.stapel || 1 : 1
  const n = z.n + (plus ? (z.plus ?? 0) : 0)
  if (!z.je || !l) return n * hoehe
  const mal = (z.mal ?? 1) + (plus ? (z.malPlus ?? 0) : 0)
  return (n + mal * Math.floor(zaehlerWert(l, z.je, u, z.z) / (z.teiler ?? 1))) * hoehe
}

type Umstaende = Zahlumfeld & Pick<Auftrag, 'faktor' | 'echo'>
export function erfuellt(l: Lauf, bed: Bedingung, u: Umstaende): boolean {
  const k = l.kampf
  if (!k) return false
  switch (bed.art) {
    case 'inFahrt':
      return (u.schwung ?? k.schwung) >= IN_FAHRT
    case 'zielHat':
      return (lebender(k, u.ziel)?.zustaende[bed.z] ?? 0) > 0
    case 'ersteKarte':
      return k.gespieltImZug === 0
    case 'kraftUnter':
      return l.kraft < l.maxKraft * bed.anteil
    case 'keinSchutz':
      return k.schutz === 0
    case 'schutzUebrig':
      return k.schutz > 0
    case 'ab':
      return zaehlerWert(l, bed.was, u, bed.z) >= bed.n
    case 'fundstueck':
      return u.faktor !== undefined && !u.echo
  }
}

/** Die Schadensformel: abrunden((Grund + Biss) × 0.75 bei Matt × 1.5 bei Markiert × 0.5 bei Ausweichen) */
function schadenFormel(grund: number, von: Zustaende, an: Zustaende | null): number {
  let s = grund + regelAus(von, 'schadenPlus')
  if (von.matt) s *= 0.75
  if (an) {
    if (an.markiert) s *= 1.5
    if (regelAus(an, 'halberSchaden')) s *= 0.5
  }
  return Math.max(0, Math.floor(s))
}

/** Schlüssel in kampf.haken: Der Zuschlag für den ersten Angriff ist vergeben. */
export const ERSTER_ANGRIFF = 'ersterAngriff'

/** Schaden einer Karte je Treffer. `ersterTreffer`: Der Zuschlag für den ersten Angriff im Kampf (Tennisball) gilt nur für
 * den ersten Treffer. Kartentexte mit einem einzigen Treffer übergeben also true, solche mit mehreren nicht. */
export function schadenGerechnet(
  l: Lauf | null,
  grund: number,
  ziel?: Gegner,
  ersterTreffer = false,
): number {
  if (!l?.kampf) return grund
  let mehr = ersterTreffer && !l.kampf.haken[ERSTER_ANGRIFF] ? regel(l, 'ersterAngriff') : 0
  if (ziel && hatZustand(ziel, 'eingefroren')) mehr += regel(l, 'eisbruch')
  for (const id of ziel?.attribute ?? []) mehr += attribut(id).trefferPlus ?? 0
  return schadenFormel(grund + mehr, l.kampf.zustaende, ziel ? ziel.zustaende : null)
}

/** Schaden an einer Maschine, der kein Angriff ist (Struppig, Relikte, Leckerli): Nur Ausweichen zählt. */
export function schadenOhneAngriff(grund: number, ziel: Gegner): number {
  return regelAus(ziel.zustaende, 'halberSchaden') ? Math.floor(grund / 2) : grund
}

/** Schutz aus einer Karte: abrunden((Grund + Flink) × 0.75 bei Zerzaust) */
export function schutzGerechnet(l: Lauf | null, grund: number): number {
  if (!l?.kampf) return grund
  const z = l.kampf.zustaende
  return Math.max(0, Math.floor((grund + regelAus(z, 'schutzPlus')) * (z.zerzaust ? 0.75 : 1)))
}

// ---------- Mechaniken der Hunde ----------
const WUCHT_ANTEIL = 2
/** Schutz, der beim Rempeln weggeht, und die Wucht samt Zuschlägen */
export function wuchtJetzt(l: Lauf): { schutz: number; wucht: number } {
  const haelfte = Math.ceil((l.kampf?.schutz ?? 0) / WUCHT_ANTEIL)
  return {
    schutz: regel(l, 'remplerGratis') > 0 ? 0 : haelfte,
    wucht: haelfte + regel(l, 'wuchtPlus'),
  }
}

/** So viel Schutz verfällt zu Beginn des Zugs nicht. */
export const standfest = (l: Lauf): number => regel(l, 'schutzBleibt') + regel(l, 'standfestPlus')

export const SCHWELLE_ANFANG = 6
export const SCHWELLE_SCHRITT = 3
const SCHWELLE_MINDESTENS = 3
export const mindestensSchwelle = (n: number) => Math.max(SCHWELLE_MINDESTENS, n)
/** Bei so viel Frost friert die Maschine ein. */
export const schwelleVon = (l: Lauf, g: Gegner): number =>
  mindestensSchwelle((g.schwelle ?? SCHWELLE_ANFANG) + regel(l, 'schwellePlus'))

export const FAKTOR_ECHO = 50
export const FAKTOR_ECHO_VOLL = 100
/** Prozent eines Fundstücks */
export const fundFaktor = (l: Lauf): number => 150 + regel(l, 'fundPlus')
/** Aufgerundet. In ganzen Prozenten gerechnet, damit kein Rundungsfehler eine Zahl hebt. */
export const mitFaktor = (n: number, prozent: number | undefined): number =>
  prozent === undefined ? n : Math.ceil((n * prozent) / 100)

/** Schaden oder Schutz eines Fundstücks, Echos oder Rückwegs, vor Biss, Flink und so weiter. Der Zuschlag kommt nach dem
 * Faktor. */
export function verstaerkt(
  l: Lauf,
  was: 'schaden' | 'schutz',
  n: number,
  a: Pick<Auftrag, 'faktor' | 'echo' | 'rueckweg'>,
): number {
  const mehr = a.echo ? regel(l, 'echoPlus') : a.rueckweg && was === 'schaden' ? regel(l, 'rueckwegPlus') : 0
  return mitFaktor(n, a.faktor) + mehr
}

const GRAB_ZUEGE = 2
export const grabZuege = (l: Lauf): number => Math.max(1, GRAB_ZUEGE - regel(l, 'grabZeit'))

// ---------- Maschinen ----------
/** Endlos: So viel stärker sind Gruppen aus Akt 1, 2 und 3, und so viel kommt je weiterem Akt dazu. */
export const ENDLOS_GRUND = [3, 1.7, 1.25]
const ENDLOS_JE_AKT = 0.2
/** Stärke der Gruppe, im Endlos samt Zuschlag */
function staerkeVon(l: Lauf): number {
  const g = GRUPPEN[l.kampf?.gruppe ?? '']
  const staerke = g?.staerke ?? 1
  if (!l.endlos || !g) return staerke
  return staerke * (ENDLOS_GRUND[g.akt - 1] ?? 1) * (1 + ENDLOS_JE_AKT * (l.endlos - 1))
}
const mitSchalter = (l: Lauf, r: Regel): number => 1 + schalterRegel(l, r) / 100

/** Was ein Boss ruft, zählt nicht als Boss. */
const istBoss = (l: Lauf, id: string): boolean => {
  const g = GRUPPEN[l.kampf?.gruppe ?? '']
  return g?.art === 'boss' && g.maschinen.includes(id)
}

/** Faktor aller Attribute zusammen */
const mitAttributen = (attribute: string[] | undefined, was: 'kraft' | 'schaden'): number =>
  attribute?.reduce((faktor, id) => faktor * (attribut(id)[was] ?? 1), 1) ?? 1

/** Kraft einer Maschine nach Verstärkung, Stufe und Attributen. In harten Kämpfen zählt auch, was gerufen wird. */
export function maschinenKraft(l: Lauf, id: string, grund: number, attribute?: string[]): number {
  const g = GRUPPEN[l.kampf?.gruppe ?? '']
  let stufe = l.stufe >= 2 ? 1.04 : 1
  if (l.stufe >= 6 && g?.art === 'hart') stufe *= 1.15
  if (l.stufe >= 8 && istBoss(l, id)) stufe *= 1.08
  const faktor = mitAttributen(attribute, 'kraft')
  const kraft = Math.round(grund * staerkeVon(l) * mitSchalter(l, 'maschinenKraft') * stufe * faktor)
  return faktor < 1 ? Math.max(1, kraft) : kraft
}

/** Grundschaden einer Maschine nach Verstärkung, Stufe und Attributen, vor Biss. Von der Stärke der Gruppe gilt für den
 * Schaden die Hälfte, nach oben wie nach unten. Schwächende Attribute lassen mindestens 1
 * übrig, ausser es war nie etwas da (Backofen ohne Ölflecke). */
export function maschinenSchaden(l: Lauf, id: string, roh: number, attribute?: string[]): number {
  const grund = roh * mitSchalter(l, 'maschinenSchaden')
  const staerke = staerkeVon(l)
  const stufe = (l.stufe >= (istBoss(l, id) ? 3 : 1) ? 1.1 : 1) * (l.stufe >= 10 ? 1.1 : 1)
  const faktor = mitAttributen(attribute, 'schaden')
  const schaden = Math.round(grund * (1 + (staerke - 1) / 2) * stufe * faktor)
  return faktor < 1 && roh > 0 ? Math.max(1, schaden) : schaden
}

/** Träge: In der ersten Runde handelt sie nicht. Ihre Absicht steht schon da und gilt erst für die zweite. */
export const wartetNoch = (k: Kampf | null, g: Gegner): boolean =>
  (k?.runde ?? 0) <= 1 && (g.attribute ?? []).some((id) => attribut(id).wartet)

/** Schaden je Treffer eines Angriffs, so wie Held und Maschine jetzt dastehen */
export function angriffSchaden(l: Lauf, g: Gegner, b: Angriff): number {
  const grund = b.schaden + (b.je && l.kampf ? b.je.schaden * oelflecke(l.kampf) : 0)
  const weniger = hatZustand(g, 'nass') ? regel(l, 'nassDaempft') : 0
  return schadenFormel(
    maschinenSchaden(l, g.id, grund, g.attribute) - weniger,
    g.zustaende,
    l.kampf?.zustaende ?? {},
  )
}

/** Neue Höhe eines Zustands. 'abgewehrt': Dickes Blech fängt ihn ab. */
export function neueHoehe(zustaende: Zustaende, z: Zustand, n: number): number | 'abgewehrt' {
  if (n > 0 && zustaende.blech && ZUSTAENDE[z]?.art === 'schlecht') return 'abgewehrt'
  return Math.max(0, (zustaende[z] ?? 0) + n)
}

export type Zeitpunkt = 'zugBeginn' | 'zugEnde'
/** Höhe nach dem Abbau an diesem Zeitpunkt */
export function nachAbbau(z: Zustand, hoehe: number, wann: Zeitpunkt): number {
  const abbau = ZUSTAENDE[z]?.abbau
  if (abbau === wann) return Math.max(0, hoehe - 1)
  return abbau === (wann === 'zugBeginn' ? 'ganzZugBeginn' : 'ganzZugEnde') ? 0 : hoehe
}
