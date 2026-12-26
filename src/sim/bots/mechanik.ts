// Was ein Deck mit den Mechaniken der sechs anderen Hunde anfängt: wie oft es rempelt, wirft, nass macht, einfriert, hallt
// und gräbt, und wie hoch die Zähler dabei üblicherweise stehen. Alles aus den Bausteinen der Karten geschätzt.
import { HELDEN, karte, RELIKTE, ZUSTAENDE } from '../../daten/index.ts'
import { istBall, istRempler } from '../kartenart.ts'
import type { Baustein, Bedingung, Lauf, Regel, Zahl } from '../typen.ts'

/** Alle Bausteine einer Folge, auch die in Bedingungen, beim Entladen und beim Rempeln */
export const flach = (tu: readonly Baustein[]): Baustein[] =>
  tu.flatMap((b) => {
    if (b.t === 'entladen' || b.t === 'rempeln') return [b, ...flach(b.tu)]
    if (b.t === 'wenn') return [b, ...flach(b.dann), ...flach(b.sonst ?? [])]
    return [b]
  })

export interface Mechanik {
  /** Je Runde: Rempler, geworfene Bälle, Kurzschlüsse, Einfrieren, Echos, aus dem Boden Auftauchendes */
  rempler: number
  baelle: number
  kurz: number
  frieren: number
  echos: number
  graben: number
  /** Je Runde: Karten, die Bälle holen */
  holen: number
  /** Übliche Höhen, wenn eine Karte sie braucht */
  schutz: number
  /** Schutz bleibt von Haus aus stehen */
  steht: boolean
  liegend: number
  nass: number
  frost: number
  wartend: number
  vergraben: number
  struppig: number
  /** Handkarten, während man spielt; am Zugende sind es weniger */
  hand: number
  /** Schaden je Nass, im Mittel der Kurzschlüsse im Deck */
  jeNass: number
}

const HAND = 4
export const HAND_AM_ZUGENDE = 1.3
const zwischen = (n: number, von: number, bis: number) => Math.min(bis, Math.max(von, n))
const fest = (z: Zahl | undefined, plus: boolean, sonst: number) =>
  z ? z.n + (plus ? (z.plus ?? 0) : 0) : sonst
const ueberall = (l: Lauf, r: Regel) =>
  l.relikte.reduce((s, x) => s + (RELIKTE[x.id]?.regeln?.[r] ?? 0), HELDEN[l.held]?.regeln?.[r] ?? 0)

/** So viele Karten sieht man je Runde, und so viele davon spielt man. */
const GESEHEN = 5
const GESPIELT = 0.7

export function mechanik(l: Lauf): Mechanik {
  const n = { rempler: 0, baelle: 0, holen: 0, kurz: 0, echos: 0, graben: 0, nass: 0, frost: 0, struppig: 0 }
  let jeNass = 0
  for (const c of l.deck) {
    const d = karte(c.id, c.plus)
    if (d.kosten === null) continue
    if (istRempler(d)) n.rempler++
    if (istBall(d)) n.baelle++
    if (d.echo) n.echos++
    if (d.vergraebtSich) n.graben++
    for (const b of flach(d.tu)) {
      if (b.t === 'holen') n.holen += b.anzahl ? 0.4 * fest(b.anzahl, c.plus, 1) : 1
      else if (b.t === 'kurzschluss') {
        n.kurz++
        jeNass += fest(b.wert, c.plus, 0)
      } else if (b.t === 'waehlen' && b.tat === 'vergraben')
        n.graben += Math.min(3, fest(b.anzahl, c.plus, 1))
      else if (b.t === 'zustand') {
        const hoehe = fest(b.wert, c.plus, 0)
        if (b.z === 'nass') n.nass += hoehe
        else if (b.z === 'frost') n.frost += hoehe
        else if (b.z === 'struppig') n.struppig += hoehe
        else if (ZUSTAENDE[b.z]?.regeln?.naechsteEcho) n.echos += 0.6 * hoehe
      }
    }
  }
  const jeRunde = (GESEHEN * GESPIELT) / Math.max(GESEHEN, l.deck.length)
  const baelle = n.baelle * jeRunde
  const holen = n.holen * jeRunde
  const kurz = n.kurz * jeRunde
  const echos = n.echos * jeRunde
  const graben = n.graben * jeRunde
  const frost = n.frost * jeRunde
  // Nur wer von Haus aus stehen bleibt, spielt mit einem Vorrat an Schutz.
  const steht = (HELDEN[l.held]?.regeln?.schutzBleibt ?? 0) > 0
  const standfest = steht ? ueberall(l, 'schutzBleibt') + ueberall(l, 'standfestPlus') : 0
  return {
    rempler: n.rempler * jeRunde,
    baelle,
    holen,
    kurz,
    // Die Schwelle steigt mit jedem Mal.
    frieren: zwischen(frost / 8, 0, 0.6),
    echos,
    graben,
    schutz: 9 + 0.6 * standfest,
    steht,
    liegend: n.baelle === 0 ? 0 : zwischen(baelle / Math.max(0.3, holen), 0.5, Math.min(5, n.baelle)),
    nass: n.nass === 0 ? 0 : zwischen((n.nass * jeRunde) / Math.max(0.5, kurz), 2, 5.5),
    frost: zwischen(frost, 0, 3.5),
    // Karten warten nur bis zum nächsten Zug, mitten im Zug also etwa die Hälfte.
    wartend: 0.5 * echos,
    vergraben: 2 * graben,
    struppig: zwischen(n.struppig * jeRunde * 2.5, 0, 6),
    hand: HAND,
    jeNass: n.kurz === 0 ? 0 : jeNass / n.kurz + ueberall(l, 'kurzschlussPlus'),
  }
}

const MASCHINEN_UEBLICH = 1.8
/** Übliche Höhe eines Zählers der Hunde; null: keiner davon */
export function ueblich(z: Zahl | Extract<Bedingung, { art: 'ab' }>, m: Mechanik): number | null {
  const zaehler = 'was' in z ? z.was : z.je
  switch (zaehler) {
    case 'schutz':
      return m.steht ? m.schutz : null
    case 'wucht':
      return m.schutz / 2
    case 'baelle':
      return m.liegend
    case 'echos':
      return m.wartend
    case 'gruben':
      return m.vergraben
    case 'maschinen':
      return MASCHINEN_UEBLICH
    case 'beiDir':
      return m.struppig
    case 'amZiel':
      return z.z === 'nass' ? m.nass : m.frost
    case 'maschinenMit':
      return z.z === 'nass' ? (m.nass > 0 ? MASCHINEN_UEBLICH - 0.2 : 0) : m.frieren
    default:
      return null
  }
}

/** Wie oft eine Bedingung der Hunde erfüllt ist; null: eine von Ronjas Bedingungen */
export function chance(bed: Bedingung, m: Mechanik, vergraebtSich = false): number | null {
  if (bed.art === 'fundstueck') return vergraebtSich ? 0.65 : zwischen(0.35 * m.vergraben, 0, 0.6)
  if (bed.art === 'zielHat') {
    if (bed.z === 'nass') return m.nass > 0 ? 0.85 : 0
    if (bed.z === 'frost') return zwischen(m.frost / 3, 0, 0.8)
    if (bed.z === 'eingefroren') return m.frieren
    return null
  }
  if (bed.art !== 'ab') return null
  const hoehe = bed.was === 'schutz' ? m.schutz : bed.was === 'hand' ? m.hand : ueblich(bed, m)
  if (hoehe === null) return null
  // «Ist eine Maschine eingefroren»
  if (bed.n === 1 && hoehe < 1) return hoehe
  return zwischen(0.5 + (hoehe - bed.n) / Math.max(2, bed.n), 0.05, 0.9)
}
