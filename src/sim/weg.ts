// Wegkarte eines Akts und die Wahl der Gruppen.
import { GEBIETE, GRUPPEN } from '../daten/index.ts'
import type { Kampfart, Knoten, Lauf, Ortsart, Weg } from './typen.ts'
import { ganz, gewichtet, mische, waehleAus, wuerfel } from './zufall.ts'

const REIHEN = 9
const SPALTEN = 5
const BOSS_SPALTE = 2
const FEST: Record<number, Ortsart> = { 1: 'kampf', 5: 'kiste', [REIHEN]: 'rast' }
/** Anteile in Prozent der Orte ohne feste Reihe, der Rest sind Kämpfe. Was wenig Platz hat, wird zuerst gesetzt. */
const ANTEILE: [Ortsart, number][] = [
  ['stand', 7],
  ['rast', 12],
  ['hart', 14],
  ['spur', 22],
]
const HART_AB_STUFE_1 = 22
/** So viele Kämpfe eines Akts sind leicht. */
const LEICHTE_KAEMPFE = 3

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

/** Gruppe für den nächsten Kampf dieser Art; gilt danach als gesehen. */
export function waehleGruppe(l: Lauf, art: Kampfart): string {
  const alle = Object.values(GRUPPEN).filter((g) => g.akt === l.akt && g.art === art && g.gebiet === l.gebiet)
  if (alle.length === 0) throw new Error(`Keine Gruppe der Art «${art}» für Akt ${l.akt}`)
  const leicht = l.zaehler.kaempfeImAkt < LEICHTE_KAEMPFE
  const passend = art === 'normal' ? alle.filter((g) => !!g.leicht === leicht) : alle
  const moeglich = reihum(passend.length > 0 ? passend : alle, l.gesehen.gruppen)
  const { id } = gewichtet(
    l,
    'weg',
    moeglich.map((g) => ({ id: g.id, gewicht: g.gewicht ?? 1 })),
  )
  merke(l.gesehen.gruppen, id)
  return id
}

/** Vier bis sechs Pfade von unten nach oben. Ein Schritt geht höchstens eine Spalte zur Seite und kreuzt keinen anderen. */
function legePfade(l: Lauf): Knoten[] {
  const kanten = Array.from({ length: REIHEN + 1 }, () =>
    Array.from({ length: SPALTEN }, () => new Set<number>()),
  )
  const pfade = ganz(l, 'weg', 4, 6)
  const erster = ganz(l, 'weg', 0, SPALTEN - 1)
  for (let p = 0; p < pfade; p++) {
    let s = p === 0 ? erster : ganz(l, 'weg', 0, SPALTEN - 1)
    // Am Anfang gibt es immer etwas zu wählen.
    if (p === 1 && s === erster) s = (s + 2) % SPALTEN
    for (let r = 1; r < REIHEN; r++) {
      const reihe = kanten[r]!
      const ziele = [s - 1, s, s + 1].filter((z) => z >= 0 && z < SPALTEN && (z === s || !reihe[z]!.has(s)))
      const z = ziele[ganz(l, 'weg', 0, ziele.length - 1)]!
      reihe[s]!.add(z)
      s = z
    }
    kanten[REIHEN]![s]!.add(BOSS_SPALTE)
  }
  const knoten: Knoten[] = []
  for (let reihe = 1; reihe <= REIHEN; reihe++)
    for (let spalte = 0; spalte < SPALTEN; spalte++) {
      const nach = [...kanten[reihe]![spalte]!].sort((a, b) => a - b)
      if (nach.length > 0) knoten.push({ reihe, spalte, art: FEST[reihe] ?? 'kampf', nach })
    }
  knoten.push({ reihe: REIHEN + 1, spalte: BOSS_SPALTE, art: 'boss', nach: [] })
  return knoten
}

const verbunden = (a: Knoten, b: Knoten) =>
  (b.reihe === a.reihe + 1 && a.nach.includes(b.spalte)) ||
  (a.reihe === b.reihe + 1 && b.nach.includes(a.spalte))

/** Führt ein Weg bis zum Boss, ohne `sperre` und ohne harten Kampf? */
function gehtOhneHart(knoten: Knoten[], sperre: Knoten): boolean {
  let offen = knoten.filter((k) => k.reihe === 1)
  for (let r = 2; r <= REIHEN; r++)
    offen = knoten.filter(
      (k) => k.reihe === r && k !== sperre && k.art !== 'hart' && offen.some((v) => verbunden(v, k)),
    )
  return offen.length > 0
}

function darf(knoten: Knoten[], k: Knoten, art: Ortsart): boolean {
  if ((art === 'hart' || art === 'rast') && k.reihe < 4) return false
  if (knoten.some((n) => n.art === art && verbunden(n, k))) return false
  return art !== 'hart' || gehtOhneHart(knoten, k)
}

function setzeOrte(l: Lauf, knoten: Knoten[]): void {
  const frei = knoten.filter((k) => k.reihe <= REIHEN && !FEST[k.reihe])
  for (const [art, anteil] of ANTEILE) {
    const prozent = art === 'hart' && l.stufe >= 1 ? HART_AB_STUFE_1 : anteil
    // Reste würfeln, damit die Anteile im Mittel stimmen
    let anzahl = Math.floor((frei.length * prozent) / 100 + wuerfel(l, 'weg'))
    if (art === 'stand') anzahl = Math.max(1, anzahl)
    for (const k of mische(l, 'weg', frei)) {
      if (anzahl === 0) break
      if (k.art !== 'kampf' || !darf(knoten, k, art)) continue
      k.art = art
      anzahl--
    }
  }
}

/** Das gewohnte Gebiet des Akts oder ein offenes neues, alle gleich wahrscheinlich. Ohne Auswahl wird nicht gewürfelt. */
function waehleGebiet(l: Lauf): void {
  // Im Endlos hat orte.ts schon aus allen gewählt.
  if (l.endlos) return
  delete l.gebiet
  const neue = Object.values(GEBIETE).filter((g) => g.akt === l.akt && g.haken && l.gebiete?.includes(g.id))
  if (neue.length === 0) return
  const gebiet = waehleAus(l, 'weg', [undefined, ...neue])
  if (gebiet) l.gebiet = gebiet.id
}

export function baueWeg(l: Lauf): Weg {
  waehleGebiet(l)
  const knoten = legePfade(l)
  setzeOrte(l, knoten)
  return { knoten, boss: waehleGruppe(l, 'boss') }
}
