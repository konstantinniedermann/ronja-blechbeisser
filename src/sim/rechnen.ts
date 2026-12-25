// Alle Zahlen des Kampfs: Regelwerte, Zähler, Schaden, Schutz. Nichts hier verändert etwas.
// Kartentext, Vorschau, Absicht und wirklicher Treffer benutzen dieselben Funktionen.
import { GRUPPEN, maschine, RELIKTE, ZUSTAENDE } from '../daten/index.ts'
import type { Gegner, Kampf, Lauf, MaschinenBaustein, Regel, Zaehler, Zahl, Zustand } from './typen.ts'

export const SCHWUNG_HOECHSTENS = 10
export const IN_FAHRT = 5
export const HAND_HOECHSTENS = 10
export const GEGNER_HOECHSTENS = 4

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

/** Regelwert für den Helden: Relikte und Zustände zusammen */
export function regel(l: Lauf, r: Regel): number {
  let summe = l.kampf ? regelAus(l.kampf.zustaende, r) : 0
  for (const { id } of l.relikte) summe += RELIKTE[id]?.regeln?.[r] ?? 0
  return summe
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
}

function zaehlerWert(l: Lauf, z: Zaehler, u?: Zahlumfeld): number {
  if (z === 'fehlendeKraft') return l.maxKraft - l.kraft
  if (z === 'stapel') return u?.stapel ?? 0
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
      return k.hand.length
    case 'oelfleck':
      return oelflecke(k)
  }
}

/** Wert einer Zahl, ohne Biss, Flink und so weiter. Ohne Lauf (Sammlung) stehen alle Zähler auf 0. */
export function zahlWert(l: Lauf | null, z: Zahl, plus: boolean, u?: Zahlumfeld): number {
  const n = z.n + (plus ? (z.plus ?? 0) : 0)
  if (!z.je || !l) return n
  const mal = (z.mal ?? 1) + (plus ? (z.malPlus ?? 0) : 0)
  return n + mal * Math.floor(zaehlerWert(l, z.je, u) / (z.teiler ?? 1))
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
  const mehr = ersterTreffer && !l.kampf.haken[ERSTER_ANGRIFF] ? regel(l, 'ersterAngriff') : 0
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

// ---------- Maschinen ----------
/** Kraft einer Maschine nach Verstärkung und Stufe */
export function maschinenKraft(l: Lauf, grund: number): number {
  const staerke = GRUPPEN[l.kampf?.gruppe ?? '']?.staerke ?? 1
  return Math.round(grund * staerke * (l.stufe >= 2 ? 1.08 : 1))
}

/** Grundschaden einer Maschine nach Verstärkung und Stufe, vor Biss */
export function maschinenSchaden(l: Lauf, id: string, grund: number): number {
  const g = GRUPPEN[l.kampf?.gruppe ?? '']
  const staerke = g?.staerke ?? 1
  const boss = l.stufe >= 3 && g?.art === 'boss' && g.maschinen.includes(id)
  return Math.round(grund * (staerke > 1 ? 1 + (staerke - 1) / 2 : 1) * (boss ? 1.12 : 1))
}

/** Schaden je Treffer eines Angriffs. Die Zustände kommen von aussen, damit die Absicht vorausrechnen kann. */
export function angriffSchaden(
  l: Lauf,
  g: Gegner,
  b: Angriff,
  von: Zustaende = g.zustaende,
  an: Zustaende = l.kampf?.zustaende ?? {},
): number {
  const grund = b.schaden + (b.je && l.kampf ? b.je.schaden * oelflecke(l.kampf) : 0)
  return schadenFormel(maschinenSchaden(l, g.id, grund), von, an)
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

/** Fertig gerechneter Schaden der angezeigten Absicht oder null, wenn kein Angriff. Rechnet voraus, was bis dahin sicher
 * geschieht: Zustände des Helden laufen an seinem Zugende ab, und was die Handlung vor dem Angriff auslöst, zählt mit. */
export function absichtSchaden(l: Lauf, nr: number): { schaden: number; mal: number } | null {
  const k = l.kampf
  const g = k?.gegner.find((o) => o.nr === nr && o.kraft > 0)
  if (!k || !g) return null
  const tu = maschine(g.id).zuege[g.absicht.zug]?.tu ?? []
  const angriff = tu.find((b) => b.t === 'angriff')
  if (!angriff) return null
  const held: Zustaende = {}
  for (const z in k.zustaende) held[z] = nachAbbau(z, k.zustaende[z] ?? 0, 'zugEnde')
  const selbst: Zustaende = {}
  for (const z in g.zustaende) selbst[z] = nachAbbau(z, g.zustaende[z] ?? 0, 'zugBeginn')
  for (const b of tu) {
    if (b === angriff) break
    if (b.t !== 'zustand' || b.ziel === 'andere') continue
    const wer = b.ziel === 'held' ? held : selbst
    const neu = neueHoehe(wer, b.z, b.n)
    if (neu === 'abgewehrt') wer.blech = (wer.blech ?? 0) - 1
    else wer[b.z] = neu
  }
  return { schaden: angriffSchaden(l, g, angriff, selbst, held), mal: angriff.mal ?? 1 }
}
