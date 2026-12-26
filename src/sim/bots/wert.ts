// Was dem Suchbot Karten, Relikte und Folgen wert sind. Karten schätzt er aus ihren Bausteinen, damit er andere Zahlen
// von selbst anders beurteilt. Ein Punkt entspricht etwa einem Schaden oder einem Schutz.
import { karte, relikt, RELIKTE } from '../../daten/index.ts'
import type { Baustein, Folge, Karte, KarteDef, Lauf, Zahl } from '../typen.ts'
import { istPirouette } from '../wirkung.ts'
import { stroeme, wuerfel } from '../zufall.ts'

export type Spielweise = 'wirbel' | 'decke' | 'ruf'
export type Neigung = Spielweise | 'frei'
/** Womit der Bot bewertet: Neigung und Geschmack. Der Geschmack ist je Lauf anders, damit nicht jeder Lauf dieselben
 * Lieblinge nimmt und auch das zur Messung kommt, was der Bot für mittelmässig hält. */
export interface Vorliebe {
  neigung: Neigung
  geschmack: string
}
/** Zahl von -1 bis 1, fest je Geschmack und Inhalt */
const laune = (v: Vorliebe, id: string) =>
  2 * wuerfel({ zufall: stroeme(`${v.geschmack}:${id}`) }, 'lohn') - 1
const LAUNE = { karte: 4, relikt: 4 }
export const SPIELWEISEN: readonly Spielweise[] = ['wirbel', 'decke', 'ruf']

// ---------- Spielweisen ----------
const flach = (tu: Baustein[]): Baustein[] =>
  tu.flatMap((b) => {
    if (b.t === 'entladen' || b.t === 'rempeln') return [b, ...flach(b.tu)]
    if (b.t === 'wenn') return [b, ...flach(b.dann), ...flach(b.sonst ?? [])]
    return [b]
  })
const ZUSTAND_WEISE: Record<string, Spielweise> = {
  taeuschung: 'wirbel',
  dauerdreher: 'wirbel',
  nichtZuBremsen: 'wirbel',
  decke: 'decke',
  kuschelkoenigin: 'decke',
  leitwoelfin: 'ruf',
  doppelt: 'ruf',
}
/** Zu welcher Spielweise eine Karte gehört. Vieles passt überall und gehört zu keiner. */
export function spielweise(d: KarteDef): Spielweise | null {
  if (d.ruf) return 'ruf'
  if (istPirouette(d)) return 'wirbel'
  for (const b of flach(d.tu)) {
    if (b.t === 'schwung') return 'wirbel'
    if (b.t === 'zustand' && ZUSTAND_WEISE[b.z]) return ZUSTAND_WEISE[b.z]!
    if (b.t === 'schaden' && b.wert.je === 'schutz') return 'decke'
  }
  return null
}
const RELIKT_WEISE: Record<string, Spielweise> = {
  discokugel: 'wirbel',
  trillerpfeife: 'wirbel',
  brummkreisel: 'wirbel',
  windrad: 'wirbel',
  flickendecke: 'decke',
  kirschkernkissen: 'decke',
  naehkorb: 'decke',
  daunenjacke: 'decke',
  megafon: 'ruf',
  rudelfoto: 'ruf',
  adressbuch: 'ruf',
}

// ---------- Deck ----------
export interface Deckbild {
  groesse: number
  weisen: Record<Spielweise, number>
  pirouetten: number
  verbrauchte: number
  angriffe: number
  /** Schaden und Schutz je Runde, wenn alle Puste hineinginge, geteilt nach Kosten */
  schaden: number
  schutz: number
  anzahl: Record<string, number>
}

/** Welche Spielweise der Bot gerade verfolgt: die vorgegebene oder die, zu der das Deck neigt */
export function deckbild(l: Lauf): Deckbild {
  const bild: Deckbild = {
    groesse: l.deck.length,
    weisen: { wirbel: 0, decke: 0, ruf: 0 },
    pirouetten: 0,
    verbrauchte: 0,
    angriffe: 0,
    schaden: 0,
    schutz: 0,
    anzahl: {},
  }
  let kosten = 0
  for (const c of l.deck) {
    const d = karte(c.id, c.plus)
    bild.anzahl[c.id] = (bild.anzahl[c.id] ?? 0) + 1
    if (d.kosten === null) continue
    const w = spielweise(d)
    // Das Startdeck verrät noch keine Neigung.
    if (w && d.selten !== 'start') bild.weisen[w]++
    if (istPirouette(d)) bild.pirouetten++
    if (d.verbraucht) bild.verbrauchte++
    if (d.art === 'angriff') bild.angriffe++
    kosten += Math.max(0.5, d.kosten)
    for (const b of flach(d.tu)) {
      if (b.t === 'schaden') bild.schaden += zahl(b.wert, c.plus) * (b.mal ? zahl(b.mal, c.plus) : 1)
      if (b.t === 'schutz') bild.schutz += zahl(b.wert, c.plus) / (d.tu.some((x) => x.t === 'wenn') ? 2 : 1)
    }
  }
  const puste = 3 + reliktSumme(l, 'pusteJeZug')
  const jePuste = puste / Math.max(1, kosten)
  bild.schaden *= jePuste
  bild.schutz *= jePuste
  return bild
}
export const reliktSumme = (l: Lauf, regel: string) =>
  l.relikte.reduce((s, r) => s + (RELIKTE[r.id]?.regeln?.[regel] ?? 0), 0)

// ---------- Karten ----------
const SCHWUNG_UEBLICH = 6
/** Zahl in einer üblichen Lage */
function zahl(z: Zahl, plus: boolean, schutz = 9): number {
  const n = z.n + (plus ? (z.plus ?? 0) : 0)
  if (!z.je) return n
  const mal = (z.mal ?? 1) + (plus ? (z.malPlus ?? 0) : 0)
  const zaehler = z.je === 'schwung' ? SCHWUNG_UEBLICH : z.je === 'schutz' ? schutz : 3
  return n + mal * Math.floor(zaehler / (z.teiler ?? 1))
}

/** Wert je Stapel. Was von selbst weiterwirkt, zählt für einen Kampf von etwa fünf Runden. */
const ZUSTAND_WERT: Record<string, number> = {
  matt: 3,
  markiert: 3.5,
  decke: 2.5,
  struppig: 3.5,
  biss: 6,
  flink: 5,
  blech: 3,
  vorrat: 4,
  doppelt: 9,
  kuschelkoenigin: 4,
}
function zustandWert(z: string, n: number, b: Deckbild): number {
  if (z === 'erholung') return (n * (n + 1)) / 2
  if (z === 'taeuschung') return 1 + 2 * Math.min(3, b.pirouetten)
  if (z === 'dauerdreher') return 5 + 3 * Math.min(4, b.pirouetten)
  if (z === 'nichtZuBremsen') return 14 + Math.max(0, 4 - b.pirouetten)
  if (z === 'zugluft') return 13
  if (z === 'zugluftPlus') return 18
  if (z === 'leitwoelfin') return 4 + n * 0.8 * Math.min(6, b.verbrauchte)
  return (ZUSTAND_WERT[z] ?? 2) * n
}

function wirkung(tu: Baustein[], plus: boolean, b: Deckbild): number {
  let s = 0
  for (const t of tu) {
    switch (t.t) {
      case 'schaden':
        s +=
          zahl(t.wert, plus, 8 + 1.5 * Math.min(6, b.weisen.decke)) *
          (t.mal ? zahl(t.mal, plus) : 1) *
          (t.ziel === 'alle' ? 1.5 : 1)
        break
      case 'schutz':
        s += zahl(t.wert, plus) * 0.95
        break
      case 'zustand':
        s += zustandWert(t.z, zahl(t.wert, plus), b) * (t.ziel === 'alle' ? 1.5 : 1)
        break
      case 'ziehen':
        s += zahl(t.wert, plus) * 3
        break
      case 'puste':
        s += zahl(t.wert, plus) * 4.5
        break
      case 'heilen':
        s += zahl(t.wert, plus) * 1.2
        break
      case 'schwung':
        s += zahl(t.wert, plus) * (b.pirouetten > 0 ? 1.4 : 0.5)
        break
      case 'entladen':
        s += wirkung(t.tu, plus, b) - 3
        break
      case 'waehlen':
        s += t.tat === 'aufDieHand' ? (t.gratis ? 7.5 : 5) : t.tat === 'abwerfen' ? -0.5 : 1
        break
      case 'wenn':
        s += 0.6 * wirkung(t.dann, plus, b) + 0.4 * wirkung(t.sonst ?? [], plus, b)
        break
      case 'schutzWeg':
        s += 1
        break
      case 'selbstschaden':
        s -= zahl(t.wert, plus)
        break
      default:
        s += 1
    }
  }
  return s
}

/** Was eine Puste sonst brächte */
const JE_PUSTE = 4.5
/** Wert der Karte für sich, nach Abzug ihrer Kosten */
export function grundwert(id: string, plus: boolean, b: Deckbild): number {
  const d = karte(id, plus)
  if (d.kosten === null) return -8
  return wirkung(d.tu, plus, b) - JE_PUSTE * d.kosten
}

const JE_GENOSSE = 0.7
const BEVORZUGT = 7
const FREMD = -1.5
/** Wert als Zugang zum Deck: dazu Spielweise, Bedarf und Doppel */
export function kartenwert(l: Lauf, id: string, plus: boolean, v: Vorliebe, b = deckbild(l)): number {
  const { neigung } = v
  const d = karte(id, plus)
  let w = grundwert(id, plus, b)
  if (d.kosten === null) return w
  w += LAUNE.karte * laune(v, id)
  const weise = spielweise(d)
  if (weise) {
    w += JE_GENOSSE * Math.min(6, b.weisen[weise])
    for (const r of l.relikte) if (RELIKT_WEISE[r.id] === weise) w += 1
    if (neigung !== 'frei') w += weise === neigung ? BEVORZUGT : FREMD
  }
  const wirkt = flach(d.tu)
  if (wirkt.some((t) => t.t === 'schaden') && b.schaden < 13 + 4 * l.akt) w += 1.5
  if (wirkt.some((t) => t.t === 'schutz') && b.schutz < 8 + 3 * l.akt) w += 1.5
  // Mehr Pirouetten, als Schwung nachkommt, stehen sich im Weg.
  if (istPirouette(d) && b.pirouetten >= 4) w -= 2 * (b.pirouetten - 3)
  w -= (d.art === 'talent' ? 3 : 1.2) * (b.anzahl[id] ?? 0)
  if (d.kosten >= 2 && reliktSumme(l, 'pusteJeZug') === 0) w -= 1
  return w
}

/** So viel muss eine Karte wert sein: Ein dickes Deck sieht seine guten Karten seltener. */
export const kartenschwelle = (b: Deckbild) => 2.5 + 0.3 * Math.max(0, b.groesse - 12)

/** Gewinn durch Ausbauen */
export function ausbauwert(c: Karte, b: Deckbild, v: Vorliebe): number {
  if (c.plus) return -99
  const d = karte(c.id)
  if (d.kosten === null) return -99
  const gewinn = grundwert(c.id, true, b) - grundwert(c.id, false, b)
  const weise = spielweise(d)
  // Verbrauchte und Talente wirken nur einmal je Kampf.
  return gewinn * (d.verbraucht || d.art === 'talent' ? 0.8 : 1) + (weise && weise === v.neigung ? 0.5 : 0)
}

/** Wie gern der Bot die Karte los wäre */
export function lastwert(c: Karte, b: Deckbild): number {
  const d = karte(c.id, c.plus)
  if (d.held === 'fluch') return 20
  if (d.kosten === null) return 15
  const start = c.id === 'schnapper' ? 9 : c.id === 'ducken' ? 8 : c.id === 'anlauf' ? 3 : 0
  return start - 0.5 * grundwert(c.id, c.plus, b) - (c.plus ? 3 : 0)
}

// ---------- Relikte ----------
const RELIKT_WERT: Record<string, number> = {
  tennisball: 8,
  trinknapf: 12,
  quietschball: 10,
  halsband: 11,
  zeckenzange: 5,
  knochenbeutel: 6,
  klettenkranz: 11,
  futtersack: 9,
  thermosflasche: 9,
  waermflasche: 9,
  hundepfeife: 9,
  kauseil: 9,
  discokugel: 9,
  trillerpfeife: 7,
  brummkreisel: 8,
  flickendecke: 11,
  kirschkernkissen: 8,
  naehkorb: 6,
  megafon: 5,
  rudelfoto: 6,
  adressbuch: 7,
  windrad: 11,
  daunenjacke: 13,
  napfgold: 16,
  notfallkeks: 14,
  werkzeugkasten: 14,
  batterie: 16,
  kette: 10,
  alarmanlage: 12,
  magnet: 13,
}
export function reliktwert(l: Lauf, id: string, v: Vorliebe, b = deckbild(l)): number {
  const { stufe } = relikt(id)
  let w = RELIKT_WERT[id] ?? { klein: 9, mittel: 9, selten: 12, boss: 12, start: 9, ereignis: 9 }[stufe]
  w += LAUNE.relikt * laune(v, id)
  const weise = RELIKT_WEISE[id]
  if (weise) w += Math.min(5, b.weisen[weise]) + (weise === v.neigung ? 4 : 0)
  // Knochen nützen am Ende nichts mehr.
  if (id === 'magnet' && l.akt >= 2) w += 3
  if (id === 'knochenbeutel') w -= 2 * (l.akt - 1)
  return w
}

// ---------- Folgen am Weg ----------
/** Wert einer Folge in Kraft */
export function folgenwert(l: Lauf, f: Folge, v: Vorliebe): number {
  const b = deckbild(l)
  const heilen = (n: number) => {
    const wirklich = n < 0 ? n : Math.min(n, l.maxKraft - l.kraft)
    const knapp = (l.kraft + Math.min(0, n)) / l.maxKraft < 0.4
    return wirklich * (knapp ? 1.8 : 0.8)
  }
  switch (f.t) {
    case 'kraft':
      return heilen(f.n)
    case 'kraftAnteil':
      return heilen(Math.trunc((l.maxKraft * f.prozent) / 100))
    case 'maxKraft':
      return f.n * 1.5
    case 'knochen':
      return f.n * 0.12
    case 'karte': {
      const d = karte(f.id)
      return d.held === 'fluch' ? (d.fest ? -9 : -7) : kartenwert(l, f.id, f.plus ?? false, v, b)
    }
    case 'zufallskarte':
      return f.anzahl * (f.selten === 'selten' ? 8 : 4) + (f.plus ? 2 : 0)
    case 'relikt':
      return f.id ? reliktwert(l, f.id, v, b) : { klein: 11, mittel: 11, selten: 15 }[f.stufe as 'klein']
    case 'leckerli':
      return 6
    case 'deck': {
      const werte = l.deck.map((c) =>
        f.tat === 'ausbauen'
          ? 4 + ausbauwert(c, b, v)
          : f.tat === 'verdoppeln'
            ? kartenwert(l, c.id, c.plus, v, b) - kartenschwelle(b)
            : karte(c.id).fest
              ? 0
              : lastwert(c, b) - (f.tat === 'verwandeln' ? 3 : 0),
      )
      werte.sort((p, q) => q - p)
      return werte.slice(0, f.anzahl).reduce((s, w) => s + w, 0)
    }
    case 'ausbauenZufall':
      return 5 * f.anzahl
    case 'kampf':
      return 6 - 8 * l.akt - (l.kraft < l.maxKraft * 0.5 ? 15 : 0)
    case 'chance': {
      const summe = (liste: Folge[]) => liste.reduce((s, x) => s + folgenwert(l, x, v), 0)
      return (f.prozent * summe(f.dann) + (100 - f.prozent) * summe(f.sonst)) / 100
    }
  }
}
