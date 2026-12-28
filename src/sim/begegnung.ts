// Wer im nächsten Kampf wartet: nur Fassungen einer Gruppe, die so schwer sind, wie die Stelle im Lauf es vorgibt.
import { GRUPPEN, attribut, gruppe } from '../daten/index.ts'
import { VARIANTEN } from '../daten/varianten.ts'
import { imBand, imWeitenBand, zielwert, zwischen } from '../daten/ziele.ts'
import type { GruppeDef, Kampfart, Lauf, Messwerte } from './typen.ts'
import { gewichtet } from './zufall.ts'

export interface Begegnung {
  gruppe: string
  /** Je Maschine der Gruppe eine Liste, auch wenn sie leer ist */
  attribute: string[][]
}
export interface Fassung {
  attribute: string[][]
  wert: number
}

/** Was noch nicht dran war. Waren alle dran, geht es von vorn los, ohne das letzte. Verändert `gesehen`. */
export function reihum<T extends { id: string }>(liste: T[], gesehen: string[]): T[] {
  const neu = liste.filter((x) => !gesehen.includes(x.id))
  if (neu.length > 0) return neu
  const letztes = gesehen.findLast((id) => liste.some((x) => x.id === id))
  const rest = liste.filter((x) => x.id !== letztes)
  for (const x of rest) gesehen.splice(gesehen.indexOf(x.id), 1)
  return rest.length > 0 ? rest : liste
}
export function merke(gesehen: string[], id: string): void {
  if (gesehen.includes(id)) gesehen.splice(gesehen.indexOf(id), 1)
  gesehen.push(id)
}

// ---------- Werte ----------
const LETZTER_AKT = 3
type Stelle = Pick<Lauf, 'akt' | 'reihe' | 'gebiet' | 'endlos'>
/** Im Endlos gelten die Ziele des letzten Akts, gleich aus welchem das Gebiet stammt. */
const zielakt = (l: Stelle): number => (l.endlos === undefined ? l.akt : LETZTER_AKT)
export const zielHier = (l: Stelle, art: Kampfart): number => zielwert(zielakt(l), l.reihe, art)

const amOrt = (werte: Messwerte, reihe: number): number =>
  zwischen(
    [
      [1, werte[0]],
      [4, werte[1]],
      [8, werte[2]],
    ],
    reihe,
  )

/** «stumpf rostig|» heisst: die erste Maschine hat zwei Attribute, die zweite keines. */
export const leseAttribute = (text: string, maschinen: number): string[][] => {
  const teile = text.split('|')
  return Array.from({ length: maschinen }, (_, i) => teile[i]?.split(' ').filter(Boolean) ?? [])
}

/** Alle gemessenen Fassungen einer Gruppe mit ihrem Wert an dieser Stelle. Im Endlos zählen die Werte, die mit Decks aus
 * dem letzten Akt gemessen sind; der Zuschlag des Endlos ist darin noch nicht enthalten. */
export function fassungen(l: Stelle, g: GruppeDef): Fassung[] {
  const eigene = zielakt(l) === g.akt
  return (VARIANTEN[g.id] ?? []).flatMap(([text, werte, imEndlos]) => {
    const hier = eigene ? werte : imEndlos
    return hier ? [{ attribute: leseAttribute(text, g.maschinen.length), wert: amOrt(hier, l.reihe) }] : []
  })
}

export const gruppenHier = (l: Stelle, art: Kampfart): GruppeDef[] =>
  Object.values(GRUPPEN).filter((g) => g.akt === l.akt && g.art === art && g.gebiet === l.gebiet)

/** Sind im Endlos weniger Gruppen im Band, gilt das weite: lieber etwas daneben als immer derselbe Kampf. */
const GENUG_IM_ENDLOS = 3
interface Angebot {
  id: string
  gewicht: number
  fassungen: Fassung[]
}
/** Gruppen mit den Fassungen, die im Band liegen. Eine Gruppe ohne Messung gilt als passend. */
export function angebot(l: Stelle, art: Kampfart): Angebot[] {
  const ziel = zielHier(l, art)
  const mache = (werte: (g: GruppeDef) => Fassung[]) =>
    gruppenHier(l, art).map((g) => ({
      id: g.id,
      gewicht: g.gewicht ?? 1,
      fassungen: VARIANTEN[g.id]?.length
        ? werte(g)
        : [{ attribute: leseAttribute('', g.maschinen.length), wert: ziel }],
    }))
  let alle = mache((g) => fassungen(l, g))
  // Hat im Endlos keine Gruppe einen eigenen Wert, zählen die aus ihrem Akt: Ein Lauf darf nie hängen bleiben.
  if (alle.every((a) => a.fassungen.length === 0))
    alle = mache((g) => fassungen({ akt: g.akt, reihe: l.reihe }, g))
  const nur = (passt: typeof imBand) =>
    alle
      .map((a) => ({ ...a, fassungen: a.fassungen.filter((f) => passt(f.wert, ziel)) }))
      .filter((a) => a.fassungen.length > 0)
  let passend = nur(imBand)
  if (l.endlos !== undefined && passend.length < GENUG_IM_ENDLOS) passend = nur(imWeitenBand)
  if (passend.length > 0) return passend
  // Kommt mit der gelieferten Tabelle nicht vor (tests/daten/varianten.test.ts). Sonst das Nächstbeste.
  const abstand = (f: Fassung) => Math.abs(f.wert - ziel)
  const bester = Math.min(...alle.flatMap((a) => a.fassungen.map(abstand)))
  return alle
    .map((a) => ({ ...a, fassungen: a.fassungen.filter((f) => abstand(f) === bester) }))
    .filter((a) => a.fassungen.length > 0)
}

// ---------- Auswahl ----------
const REIHEN = 8
/** 0 am Anfang des Laufs, 1 am Ende */
const fortschritt = (l: Stelle): number =>
  ((zielakt(l) - 1) * REIHEN + Math.min(REIHEN, Math.max(1, l.reihe)) - 1) / (LETZTER_AKT * REIHEN - 1)

/** Wert, der im Lauf der Reise von `anfang` zu `ende` geht */
interface Verlauf {
  anfang: number
  ende: number
}
const bei = (v: Verlauf, t: number): number => v.anfang + t * (v.ende - v.anfang)
/** So wahrscheinlich bleibt eine Gruppe ohne Attribute, wenn sie so im Band liegt */
const OHNE: Verlauf = { anfang: 0.95, ende: 0.5 }
/** So viel öfter kommt eine Gruppe dran, die hier ohne Attribute im Band liegt: Am Anfang soll es einfach bleiben. */
const VORRANG_OHNE: Verlauf = { anfang: 4, ende: 1 }
/** Damit auch früh einmal etwas Stärkendes und spät etwas Schwächendes kommt */
const GRUNDGEWICHT = 0.15

const hatKeine = (f: Fassung): boolean => f.attribute.every((a) => a.length === 0)
/** Früh wiegt Schwächendes mehr, spät Stärkendes. */
function gewichtVon(f: Fassung, t: number): number {
  const alle = f.attribute.flat()
  const schwach = alle.filter((id) => attribut(id).art === 'schwach').length / alle.length
  return GRUNDGEWICHT + (1 - t) * schwach + t * (1 - schwach)
}

function waehleFassung(l: Lauf, moeglich: Fassung[]): Fassung {
  const t = fortschritt(l)
  const mit = moeglich.filter((f) => !hatKeine(f)).map((f) => ({ f, gewicht: gewichtVon(f, t) }))
  const ohne = moeglich.find(hatKeine)
  if (!ohne) return gewichtet(l, 'weg', mit).f
  const p = bei(OHNE, t)
  const summe = mit.reduce((s, x) => s + x.gewicht, 0)
  const gewicht = mit.length === 0 ? 1 : (summe * p) / (1 - p)
  return gewichtet(l, 'weg', [{ f: ohne, gewicht }, ...mit]).f
}

/** Aus einer Spur: zuerst genau diese Gruppe, sonst eine mit derselben Maschine, sonst irgendeine. */
function mitWunsch<T extends { id: string }>(liste: T[], wunsch: string | undefined): T[] {
  if (wunsch === undefined) return liste
  const genau = liste.filter((a) => a.id === wunsch)
  if (genau.length > 0) return genau
  const [erste = ''] = gruppe(wunsch).maschinen
  const aehnlich = liste.filter((a) => gruppe(a.id).maschinen.includes(erste))
  return aehnlich.length > 0 ? aehnlich : liste
}

/** Gegner für den nächsten Kampf dieser Art an der Stelle, an der der Lauf steht; die Gruppe gilt danach als gesehen.
 * `wunsch`: Gruppe, von der eine Spur erzählt hat. Der Boss kommt immer ohne Attribute. */
export function waehleBegegnung(l: Lauf, art: Kampfart, wunsch?: string): Begegnung {
  if (gruppenHier(l, art).length === 0) throw new Error(`Keine Gruppe der Art «${art}» für Akt ${l.akt}`)
  const liste =
    art === 'boss'
      ? gruppenHier(l, art).map((g) => ({ id: g.id, gewicht: g.gewicht ?? 1, fassungen: [] }))
      : mitWunsch(angebot(l, art), wunsch).map((a) => ({
          ...a,
          gewicht: a.gewicht * (a.fassungen.some(hatKeine) ? bei(VORRANG_OHNE, fortschritt(l)) : 1),
        }))
  const { id, fassungen: moeglich } = gewichtet(l, 'weg', reihum(liste, l.gesehen.gruppen))
  merke(l.gesehen.gruppen, id)
  const { attribute } =
    art === 'boss'
      ? { attribute: leseAttribute('', gruppe(id).maschinen.length) }
      : waehleFassung(l, moeglich)
  return { gruppe: id, attribute }
}
