// Maschinen: Aufstellen, Muster und Absicht, ihr Zug.
import { attribut, maschine, ZUSTAENDE } from '../daten/index.ts'
import { taueAuf } from './frost.ts'
import { loeseAus } from './haken.ts'
import { type Lage, lebende, melde } from './lage.ts'
import {
  angriffSchaden,
  GEGNER_HOECHSTENS,
  hatZustand,
  maschinenKraft,
  regel,
  regelAus,
  wartetNoch,
} from './rechnen.ts'
import { neueKarte } from './stapel.ts'
import {
  baueAb,
  gibSchutz,
  heile,
  heldVerliert,
  legeZustand,
  nimmSchutz,
  verletze,
  verliertKraft,
} from './treffer.ts'
import type { Anlass, Baustein, Gegner, Lauf, MaschinenBaustein, Muster } from './typen.ts'
import { ganz, gewichtet } from './zufall.ts'

/** Wirkungen von Maschinen, für die es keinen Baustein gibt. Etappe 1 braucht keine. */
export const EIGEN_MASCHINE: Record<string, (x: Lage, g: Gegner, n: number) => void> = {}

/** `versatz`: Stelle im Muster, an der sie beginnt. Gerufene bekommen keine Attribute. */
export function stelleAuf(x: Lage, id: string, versatz = 0, attribute: string[] = []): Gegner {
  const { k, l } = x
  const def = maschine(id)
  const kraft = maschinenKraft(l, id, ganz(l, 'kampf', ...def.kraft), attribute)
  const g: Gegner = {
    nr: k.naechsteNr++,
    id,
    kraft,
    maxKraft: kraft,
    schutz: def.start?.schutz ?? 0,
    zustaende: { ...def.start?.zustaende },
    absicht: { zug: '' },
    stelle: 0,
    verlauf: [],
    phase: 0,
    schadenImZug: 0,
    ...(attribute.length > 0 ? { attribute: [...attribute] } : {}),
  }
  for (const a of attribute) {
    const { start } = attribut(a)
    g.schutz += start?.schutz ?? 0
    for (const [z, n] of Object.entries(start?.zustaende ?? {})) g.zustaende[z] = (g.zustaende[z] ?? 0) + n
  }
  const biss = regel(l, 'maschinenBiss')
  if (biss > 0) g.zustaende.biss = (g.zustaende.biss ?? 0) + biss
  neuesMuster(l, g, versatz)
  k.gegner.push(g)
  return g
}

// ---------- Muster ----------
function muster(g: Gegner): Muster {
  const def = maschine(g.id)
  return def.phasen?.[g.phase - 1]?.muster ?? def.muster
}

function setzeAbsicht(g: Gegner, zug: string): void {
  if (!maschine(g.id).zuege[zug]) throw new Error(`Maschine «${g.id}» hat keine Handlung «${zug}»`)
  g.absicht = { zug }
  g.verlauf = [...g.verlauf, zug].slice(-2)
}

/** Mitten im Kampf gilt ein neues Muster. Würde seine erste Handlung gewürfelt, tut die Maschine in der Vorausrechnung nichts. */
export function beginneMuster(x: Lage, g: Gegner): void {
  const m = muster(g)
  if (x.voraus && m.art === 'wahl' && m.erst === undefined) g.absicht = { zug: '' }
  else neuesMuster(x.l, g)
}

/** Die Absicht steht am Anfang des Musters, das jetzt gilt, oder an der Stelle `versatz`. */
function neuesMuster(l: Lauf, g: Gegner, versatz = 0): void {
  const m = muster(g)
  g.stelle = m.art === 'folge' ? versatz % m.zuege.length : 0
  setzeAbsicht(g, m.art === 'folge' ? (m.zuege[g.stelle] ?? '') : (m.erst ?? waehleZug(l, g, m)))
}

function naechsteAbsicht(l: Lauf, g: Gegner): void {
  const m = muster(g)
  if (m.art === 'wahl') return setzeAbsicht(g, waehleZug(l, g, m))
  g.stelle = g.stelle + 1 < m.zuege.length ? g.stelle + 1 : (m.ab ?? 0)
  setzeAbsicht(g, m.zuege[g.stelle] ?? '')
}

function waehleZug(l: Lauf, g: Gegner, m: Extract<Muster, { art: 'wahl' }>): string {
  const frei = m.zuege.filter((z) => {
    const n = Math.min(2, z.hoechstens ?? 2)
    return g.verlauf.length < n || g.verlauf.slice(-n).some((v) => v !== z.zug)
  })
  return gewichtet(l, 'kampf', frei.length > 0 ? frei : m.zuege).zug
}

// ---------- Handeln ----------
/** `gefallen`: letzte Handlung beim Ausfall */
export function maschineTut(x: Lage, g: Gegner, tu: MaschinenBaustein[], gefallen = false): void {
  // Festhalten: Ein Phasenwechsel mitten in der Handlung ersetzt die Absicht.
  const { zug } = g.absicht
  for (const b of tu) {
    if (x.ende || (g.kraft <= 0 && !gefallen)) return
    fuehreAus(x, g, b, zug)
  }
}

const andere = (x: Lage, g: Gegner) => lebende(x.k).filter((o) => o !== g)

function fuehreAus(x: Lage, g: Gegner, b: MaschinenBaustein, zug: string): void {
  switch (b.t) {
    case 'angriff':
      for (let i = b.mal ?? 1; i > 0; i--) {
        greiftHeldAn(x, g, b, zug)
        if (x.ende || g.kraft <= 0) return
      }
      return
    case 'schutz':
      if (b.ziel === 'selbst') return gibSchutz(x, g, b.n)
      for (const o of andere(x, g)) gibSchutz(x, o, b.n)
      return
    case 'zustand':
      if (b.ziel === 'held') return legeZustand(x, null, b.z, b.n)
      for (const o of b.ziel === 'selbst' ? [g] : andere(x, g)) legeZustand(x, o, b.z, b.n)
      return
    case 'karte':
      for (let i = 0; i < b.anzahl; i++) neueKarte(x, b.id, b.nach)
      return
    case 'ruf':
      for (let i = 0; i < b.anzahl; i++) rufe(x, b.maschine)
      return
    case 'heilen':
      for (const o of b.ziel === 'andere' ? andere(x, g) : [g]) heile(x, o, b.n)
      return
    case 'verlust':
      return verliertKraft(x, g, b.n)
    case 'einsaugen':
      // Jetzt ist die Hand schon abgelegt: Geholt wird nach dem nächsten Ziehen (stapel.ts, saugeEin).
      g.eingesaugt = { karten: g.eingesaugt?.karten ?? [], rest: b.bis, offen: b.anzahl }
      return
    case 'eigen': {
      const eigen = EIGEN_MASCHINE[b.id]
      if (!eigen) throw new Error(`Eigene Wirkung «${b.id}» gibt es nicht`)
      return eigen(x, g, b.n ?? 0)
    }
  }
}

function greiftHeldAn(
  x: Lage,
  g: Gegner,
  b: Extract<MaschinenBaustein, { t: 'angriff' }>,
  zug: string,
): void {
  const schaden = angriffSchaden(x.l, g, b)
  if (x.voraus) {
    const bisher = x.voraus.get(g.nr)
    if (!bisher) x.voraus.set(g.nr, { zug, treffer: [schaden] })
    else if (bisher.zug === zug) bisher.treffer.push(schaden)
  }
  melde(x, { art: 'angriff', wer: g.nr, ziel: 'held', zug })
  heldVerliert(x, schaden, 'angriff', { von: g.id })
  if (x.ende) return
  const dornen = regelAus(x.k.zustaende, 'dornen')
  if (dornen) verletze(x, g, dornen, 'struppig')
  loeseAus(x, 'getroffen', { ziel: g.nr })
  // Erst jetzt: Auch ein Relikt kann zurückschlagen.
  const kommt = x.voraus?.get(g.nr)
  if (kommt && g.kraft <= 0) kommt.faellt = true
}

/** Höchstens vier Maschinen stehen gleichzeitig da. Die neue räumt die ausgefallenen weg und handelt erst nächste Runde. */
function rufe(x: Lage, id: string): void {
  // Ihre Kraft und Handlung sind gewürfelt, und sie stünde rechts von allen, die eine Zahl zeigen.
  if (x.voraus) return
  const { k } = x
  const stehen = lebende(k)
  if (stehen.length >= GEGNER_HOECHSTENS) return
  k.gegner = stehen
  const g = stelleAuf(x, id)
  melde(x, { art: 'gegnerNeu', nr: g.nr, id })
}

/** Alle Maschinen handeln von links nach rechts. Schutz und Zustände laufen für alle gemeinsam am Anfang und am Ende
 * ab: Sonst verlöre eine Maschine den Schutz, den ihr die linke Nachbarin eben gegeben hat. */
export function gegnerzug(x: Lage): void {
  x.gegnerzug = true
  const dran = lebende(x.k)
  for (const g of dran) {
    delete g.schadenJeKarte
    if (!regelAus(g.zustaende, 'behaeltSchutz')) nimmSchutz(x, g)
    hakenDerMaschine(x, g, 'zugBeginn')
    baueAb(x, g, 'zugBeginn')
  }
  for (const g of dran) {
    if (x.ende) break
    if (g.kraft <= 0 || wartetNoch(x.k, g)) continue
    // Die angezeigte Handlung fällt aus, das Muster geht mit der nächsten weiter.
    if (hatZustand(g, 'eingefroren')) {
      taueAuf(x, g)
      if (!x.voraus) naechsteAbsicht(x.l, g)
      continue
    }
    const vorher = g.absicht
    const zug = maschine(g.id).zuege[vorher.zug]
    melde(x, { art: 'gegnerZug', nr: g.nr, zug: vorher.zug })
    maschineTut(x, g, zug?.tu ?? [])
    // Hat ein Phasenwechsel die Absicht schon ersetzt, bleibt die neue stehen.
    if (!x.voraus && !x.ende && g.kraft > 0 && g.absicht === vorher) naechsteAbsicht(x.l, g)
  }
  for (const g of dran) {
    if (x.ende) break
    if (g.kraft <= 0) continue
    hakenDerMaschine(x, g, 'zugEnde')
    baueAb(x, g, 'zugEnde')
  }
  // Erst jetzt, nach allen Handlungen: So ändert nichts davon eine Zahl, die schon angezeigt war, und Schutz für andere
  // steht im nächsten Zug des Helden noch da.
  for (const g of dran)
    for (const id of g.attribute ?? []) {
      const vorher = x.e?.length ?? 0
      maschineTut(x, g, attribut(id).rundenende ?? [])
      // Gemeldet wird nur, was etwas bewirkt hat, und zwar davor.
      if (x.e && x.e.length > vorher) x.e.splice(vorher, 0, { art: 'attribut', nr: g.nr, attribut: id })
    }
  x.gegnerzug = false
}

/** Zustände mit Haken wirken auch an Maschinen, wenn sie nur die Maschine selbst betreffen (Erholung). */
function hakenDerMaschine(x: Lage, g: Gegner, wann: Anlass): void {
  for (const id of Object.keys(g.zustaende)) {
    for (const h of ZUSTAENDE[id]?.haken ?? []) {
      if (h.wann !== wann) continue
      for (const b of h.tu) wirktAnMaschine(x, g, id, b)
    }
  }
}

function wirktAnMaschine(x: Lage, g: Gegner, id: string, b: Baustein): void {
  if (b.t !== 'heilen' && b.t !== 'schutz') throw new Error(`Zustand «${id}» wirkt nicht an Maschinen`)
  const n = b.wert.n + (b.wert.je === 'stapel' ? (b.wert.mal ?? 1) * (g.zustaende[id] ?? 0) : 0)
  if (b.t === 'heilen') heile(x, g, n)
  else gibSchutz(x, g, n)
}
