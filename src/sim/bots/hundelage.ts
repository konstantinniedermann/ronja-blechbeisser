// Was eine Stellung zu Beginn der nächsten Runde wert ist, soweit sie an den Mechaniken der sechs anderen Hunde hängt:
// Schutz als Vorrat, Nass, Frost, liegende Bälle, wartende Echos, Vergrabenes und Talente. In Kraft gerechnet.
import { HELDEN, karte } from '../../daten/index.ts'
import { hatZustand, regel, schwelleVon, standfest } from '../rechnen.ts'
import type { Gegner, Kampf, Lauf } from '../typen.ts'
import { type Deckbild, hallWert, kartenwirkung, rueckkehr, rueckwegWert, zustandJeRunde } from './wert.ts'

/** Was die Rechnung für alle Hunde schon weiss */
export interface Rest {
  gegner: { g: Gegner; mittel: number }[]
  /** Runden, die der Kampf noch dauert */
  runden: number
  /** Kraft, die ein Schaden spart */
  jeSchaden: number
  /** Schaden, der in der nächsten Runde kommt */
  bald: number
}

/** Kraft je Punkt einer Karte (ein Punkt ist etwa ein Schaden oder ein Schutz) */
const JE_PUNKT = 0.45

function nass(l: Lauf, b: Deckbild, r: Rest): number {
  const m = b.mechanik
  const nasse = r.gegner.map(({ g }) => ({ kraft: g.kraft + g.schutz, n: g.zustaende.nass ?? 0 }))
  const summe = nasse.reduce((s, x) => s + x.n, 0)
  if (summe === 0) return 0
  const je = m.jeNass + (l.kampf?.zustaende.hochspannung ?? 0)
  const meistes = Math.max(...nasse.map((x) => x.n))
  // Der nächste Kurzschluss nimmt das meiste Nass und trifft alle Nassen, das übrige wartet auf den danach.
  const erster = nasse.reduce((s, x) => s + (x.n > 0 ? Math.min(x.kraft, meistes * je) : 0), 0)
  const spaeter = 0.4 * je * (summe - meistes)
  const kommt = Math.min(1, m.kurz * r.runden)
  const daempft = regel(l, 'nassDaempft') * nasse.filter((x) => x.n > 0).length
  return (0.75 * kommt * (erster + spaeter) + 0.15 * summe) * r.jeSchaden + 0.8 * daempft
}

function frost(l: Lauf, r: Rest): number {
  let w = 0
  for (const { g, mittel } of r.gegner) {
    const schwelle = schwelleVon(l, g)
    const n = g.zustaende.frost ?? 0
    // Bis zur Schwelle gesammelt heisst: Eine Handlung fällt aus.
    const handlung = JE_PUNKT * mittel
    // Bis dahin macht er schwächer, bei etwa anderthalb Treffern je Handlung.
    w += JE_PUNKT * Math.min(mittel, 1.5 * n) * Math.min(1.5, r.runden)
    w += 0.8 * handlung * Math.min(1, n / schwelle)
    // Eine tiefe Schwelle hilft auch beim nächsten Mal.
    w -= 0.25 * JE_PUNKT * (schwelle - 6)
    // Erst mit der nächsten Handlung taut sie auf, bis dahin tut sie nichts.
    if (hatZustand(g, 'eingefroren')) w += handlung
  }
  return w
}

function fundstuecke(k: Kampf, b: Deckbild, l: Lauf): number {
  const stark = 1.5 + regel(l, 'fundPlus') / 100
  const wert = (id: string, plus: boolean) => {
    const d = karte(id, plus)
    return d.kosten === null ? 0 : Math.max(0, kartenwirkung(d, plus, b)) * stark * JE_PUNKT
  }
  let w = 0
  // Aufgetauchtes liegt gratis auf der Hand. Zwei Punkte je Karte über fünf zählt schon die allgemeine Rechnung.
  for (const c of k.hand) if (c.fund && c.kostenJetzt === 0) w += Math.max(0, wert(c.id, c.plus) - 1)
  for (const g of k.gruben ?? []) w += 0.8 * wert(g.karte.id, g.karte.plus)
  return w
}

export function hundelage(l: Lauf, b: Deckbild, r: Rest): number {
  const k = l.kampf!
  const m = b.mechanik
  let w = nass(l, b, r) + fundstuecke(k, b, l)
  if (m.frost > 0) w += frost(l, r)
  if (k.baelle?.length) {
    // Wer selten holt, sieht seine Bälle spät wieder.
    const zurueck = rueckkehr(m) * Math.min(1, 0.4 + 0.2 * r.runden)
    for (const { karte: c } of k.baelle) w += zurueck * (rueckwegWert(c, b) * r.jeSchaden + 0.5)
  }
  for (const e of k.echos ?? []) w += 0.5 * e.zuege * hallWert(e, b) * r.jeSchaden
  // Schutz, der stehen bleibt, deckt mehrere Runden und wird beim Rempeln zu Schaden.
  if (HELDEN[l.held]?.regeln?.schutzBleibt) {
    const bleibt = Math.min(k.schutz, standfest(l))
    w += 0.3 * Math.max(0, bleibt - r.bald)
    w += 0.5 * bleibt * Math.min(1, m.rempler * r.runden) * r.jeSchaden
  }
  for (const z in k.zustaende)
    w += zustandJeRunde(z, k.zustaende[z] ?? 0, b) * Math.min(6, r.runden) * JE_PUNKT
  return w
}
