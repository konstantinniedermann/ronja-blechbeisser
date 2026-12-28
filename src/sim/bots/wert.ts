// Was dem Suchbot Karten, Relikte und Folgen wert sind. Karten schätzt er aus ihren Bausteinen, damit er andere Zahlen
// von selbst anders beurteilt. Ein Punkt entspricht etwa einem Schaden oder einem Schutz.
import { heldDef, karte, relikt, RELIKTE, ZUSTAENDE } from '../../daten/index.ts'
import { hallendes } from '../echo.ts'
import type {
  Anlass,
  Baustein,
  Folge,
  Haken,
  HeldId,
  Karte,
  KarteDef,
  Lauf,
  Regel,
  Regeln,
  Zahl,
} from '../typen.ts'
import { istPirouette } from '../wirkung.ts'
import { stroeme, wuerfel } from '../zufall.ts'
import { chance, flach, HAND_AM_ZUGENDE, type Mechanik, mechanik, ueblich } from './mechanik.ts'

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
  // Die drei Spielweisen sind Ronjas. Was zu den anderen Hunden passt, sagt die Mechanik des Decks.
  if (d.held !== 'ronja' && d.held !== 'neutral') return null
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
  mechanik: Mechanik
  /** Mittlerer Wert eines Rückwegs und eines Echos im Deck */
  rueckweg: number
  hall: number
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
    mechanik: mechanik(l),
    rueckweg: 0,
    hall: 0,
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
    const rund = rundum(d, c.plus, bild)
    bild.schaden += rund.schaden
    bild.schutz += rund.schutz
  }
  const puste = 3 + reliktSumme(l, 'pusteJeZug')
  const jePuste = puste / Math.max(1, kosten)
  bild.schaden *= jePuste
  bild.schutz *= jePuste
  const mittel = (karten: Karte[], wert: (c: Karte) => number) =>
    karten.reduce((s, c) => s + wert(c), 0) / Math.max(1, karten.length)
  bild.rueckweg = mittel(
    l.deck.filter((c) => karte(c.id).rueckweg),
    (c) => rueckwegWert(c, bild),
  )
  bild.hall = mittel(
    l.deck.filter((c) => karte(c.id).echo),
    (c) => 0.5 * hallWert(c, bild),
  )
  return bild
}
/** So oft ist eine Bedingung von Ronja oder einer neutralen Karte erfüllt */
const MEIST = 0.6
/** Schaden und Schutz einer Karte in üblicher Lage, samt Echo, Rückweg und Fundstück */
function rundum(d: KarteDef, plus: boolean, bild: Deckbild): { schaden: number; schutz: number } {
  const m = bild.mechanik
  const summe = { schaden: 0, schutz: 0 }
  const zaehle = (tu: readonly Baustein[], mal: number) => {
    for (const b of tu) {
      if (b.t === 'schaden') summe.schaden += mal * zahl(b.wert, plus, m) * (b.mal ? zahl(b.mal, plus, m) : 1)
      else if (b.t === 'schutz') summe.schutz += mal * zahl(b.wert, plus, m)
      else if (b.t === 'kurzschluss') summe.schaden += mal * zahl(b.wert, plus, m) * m.nass
      else if (b.t === 'entladen' || b.t === 'rempeln') zaehle(b.tu, mal)
      else if (b.t === 'wenn') {
        // Es wirkt immer nur ein Zweig.
        const p = chance(b.bed, m, d.vergraebtSich) ?? MEIST
        zaehle(b.dann, mal * p)
        zaehle(b.sonst ?? [], mal * (1 - p))
      }
    }
  }
  zaehle(d.tu, d.vergraebtSich ? 1 + 0.5 * FUND : 1)
  if (d.echo) zaehle(hallendes(d), 0.5)
  if (d.rueckweg) zaehle(d.rueckweg, rueckkehr(m))
  return summe
}
/** Anteil der Fundstücke an einer Karte, die sich selbst vergräbt */
const FUND = 0.65
/** Wie oft ein geworfener Ball zurückkommt, bevor der Kampf vorbei ist */
export const rueckkehr = (m: Mechanik) => (m.holen > 0 ? Math.min(0.75, 0.35 + 0.5 * m.holen) : 0)

export const reliktSumme = (l: Lauf, regel: string) =>
  l.relikte.reduce((s, r) => s + (RELIKTE[r.id]?.regeln?.[regel] ?? 0), 0)

// ---------- Karten ----------
const SCHWUNG_UEBLICH = 6
/** Zahl in einer üblichen Lage. `stapel`: Höhe des Zustands, zu dem sie gehört */
function zahl(z: Zahl, plus: boolean, m: Mechanik, schutz = m.schutz, stapel = 1): number {
  const n = z.n + (plus ? (z.plus ?? 0) : 0)
  const hoehe = z.jeStapel ? stapel : 1
  if (!z.je) return n * hoehe
  const mal = (z.mal ?? 1) + (plus ? (z.malPlus ?? 0) : 0)
  const fremd = ueblich(z, m)
  // Bei den Hunden schwankt die Höhe stark, da zählt das Mittel ohne Abrunden.
  if (fremd !== null) return (n + (mal * fremd) / (z.teiler ?? 1)) * hoehe
  const zaehler =
    z.je === 'schwung'
      ? SCHWUNG_UEBLICH
      : z.je === 'schutz'
        ? schutz
        : z.je === 'stapel'
          ? stapel
          : z.je === 'hand'
            ? Math.floor(m.hand)
            : 3
  return (n + mal * Math.floor(zaehler / (z.teiler ?? 1))) * hoehe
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
  nachschub: 2,
  jagdfieber: 2,
}
/** Für diese steht der Wert unten in zustandWert. */
const EIGENE_WERTE = 'erholung taeuschung dauerdreher nichtZuBremsen zugluft zugluftPlus leitwoelfin'.split(
  ' ',
)
const ohneWert = (z: string) => ZUSTAND_WERT[z] === undefined && !EIGENE_WERTE.includes(z)

/** Wie oft ein Anlass je Runde kommt */
function haeufig(h: Haken, m: Mechanik): number {
  const oft: Partial<Record<Anlass, number>> = {
    kampfBeginn: 1 / RUNDEN,
    kampfEnde: 1 / RUNDEN,
    zugBeginn: 1,
    zugEnde: 1,
    karteGespielt: h.art ? 1.6 : 3.5,
    getroffen: 1.8,
    gegnerBesiegt: 0.25,
    verbraucht: 0.4,
    rempler: m.rempler,
    rueckweg: Math.min(m.baelle, m.holen * m.liegend),
    kurzschluss: m.kurz,
    eingefroren: m.frieren,
    echo: m.echos,
    aufgetaucht: m.graben,
  }
  const n = oft[h.wann] ?? 0.5
  return h.jede ? n / h.jede : h.jeZugEinmal ? Math.min(0.9, n) : n
}
/** So lange dauert ein Kampf etwa. */
const RUNDEN = 5
/** Was eine Einheit einer Regel je Runde bringt */
function regelwert(r: string, m: Mechanik): number {
  const werte: Partial<Record<Regel, number>> = {
    standfestPlus: 0.25,
    wuchtPlus: 1.4 * m.rempler,
    remplerGratis: 0.4 * m.schutz * m.rempler,
    rueckwegPlus: 0.8 * Math.min(m.baelle, m.holen * m.liegend),
    ballRabatt: 3 * m.baelle,
    kurzschlussPlus: 1.4 * m.kurz * m.nass,
    nassRest: 1.2 * m.kurz * m.jeNass,
    nassDaempft: m.nass > 0 ? 1.6 : 0,
    schwellePlus: -0.8 * Math.min(1, m.frost),
    frostRest: 1.8 * m.frieren,
    eisbruch: 1.3 * m.frieren,
    echoPlus: 0.9 * m.echos,
    echoDauer: 1.6 * m.echos,
    fundPlus: 0.08 * m.graben,
    grabZeit: 2.5 * m.graben,
    // Einmal je Stapel, verteilt auf den Kampf
    naechsteEcho: 3.5 / RUNDEN,
    echoVoll: m.echos > 0 ? 3.5 / RUNDEN : 0,
  }
  return werte[r] ?? 0
}
/** Was Haken und Regeln je Runde bringen: für Talente und Relikte, die nirgends eigens bewertet sind */
function dauerwert(was: { haken?: Haken[]; regeln?: Regeln }, n: number, b: Deckbild): number {
  let s = 0
  // Zwischen den Zügen wartet jedes Echo, und die Hand ist fast leer.
  const m = { ...b.mechanik, hand: HAND_AM_ZUGENDE, wartend: b.mechanik.echos }
  const amRand: Deckbild = { ...b, mechanik: m }
  for (const h of was.haken ?? []) {
    // Was bleibt und sich anhäuft, wirkt im Mittel nur den halben Kampf.
    const haeuft = flach(h.tu).some((t) => t.t === 'zustand' && (t.z === 'biss' || t.z === 'struppig'))
    const lage = h.wann === 'zugEnde' || h.wann === 'zugBeginn' ? amRand : b
    s += haeufig(h, b.mechanik) * wirkung(h.tu, false, lage, n) * (haeuft ? 0.5 : 1)
  }
  for (const r in was.regeln) s += n * (was.regeln[r] ?? 0) * regelwert(r, b.mechanik)
  return s
}
/** Wert eines Zustands der Hunde am Helden je Runde; 0, wenn er anderswo bewertet ist */
export function zustandJeRunde(z: string, n: number, b: Deckbild): number {
  const d = ZUSTAENDE[z]
  return d && ohneWert(z) ? dauerwert(d, d.fest ? 1 : n, b) : 0
}

function zustandWert(z: string, n: number, b: Deckbild): number {
  // Allein tut Nass nichts, es braucht einen Kurzschluss dazu.
  if (z === 'nass')
    return n * Math.min(2.2, 0.4 + 0.5 * b.mechanik.jeNass * Math.min(1, 1.5 * b.mechanik.kurz))
  // Ein Sechstel einer ausgelassenen Handlung, dazu schwächere Treffer
  if (z === 'frost') return n * 2.4
  // Was mit dem Zug endet, wird genau dann gespielt, wenn es passt.
  if (ohneWert(z)) return (ZUSTAENDE[z]?.abbau === 'ganzZugEnde' ? 2.5 : RUNDEN) * zustandJeRunde(z, n, b)
  if (z === 'erholung') return (n * (n + 1)) / 2
  if (z === 'taeuschung') return 1 + 2 * Math.min(3, b.pirouetten)
  if (z === 'dauerdreher') return 5 + 3 * Math.min(4, b.pirouetten)
  if (z === 'nichtZuBremsen') return 14 + Math.max(0, 4 - b.pirouetten)
  if (z === 'zugluft') return 13
  if (z === 'zugluftPlus') return 18
  if (z === 'leitwoelfin') return 4 + n * 0.8 * Math.min(6, b.verbrauchte)
  return (ZUSTAND_WERT[z] ?? 2) * n
}

/** `stapel`: Höhe des Zustands, dessen Haken das ist */
function wirkung(tu: readonly Baustein[], plus: boolean, b: Deckbild, stapel = 1, tief = false): number {
  const m = b.mechanik
  const zahlHier = (z: Zahl, schutz?: number) => zahl(z, plus, m, schutz, stapel)
  let s = 0
  for (const t of tu) {
    switch (t.t) {
      case 'schaden':
        s +=
          zahlHier(t.wert, Math.max(m.schutz - 1, 8 + 1.5 * Math.min(6, b.weisen.decke))) *
          (t.mal ? zahlHier(t.mal) : 1) *
          (t.ziel === 'alle' ? 1.5 : 1)
        break
      case 'schutz':
        s += zahlHier(t.wert) * 0.95
        break
      case 'zustand':
        s += zustandWert(t.z, zahlHier(t.wert), b) * (t.ziel === 'alle' ? 1.5 : 1)
        break
      case 'ziehen':
        s += zahlHier(t.wert) * 3
        break
      case 'puste':
        s += zahlHier(t.wert) * 4.5
        break
      case 'heilen':
        s += zahlHier(t.wert) * 1.2
        break
      case 'schwung':
        s += zahlHier(t.wert) * (b.pirouetten > 0 ? 1.4 : 0.5)
        break
      case 'entladen':
        s += wirkung(t.tu, plus, b, stapel, tief) - 3
        break
      case 'waehlen':
        s +=
          t.tat === 'aufDieHand'
            ? t.gratis
              ? 7.5
              : 5
            : t.tat === 'abwerfen'
              ? -0.5
              : t.tat === 'vergraben'
                ? // Die Karte fehlt jetzt, kommt aber gratis und stärker wieder. Aus der Ablage fehlt sie nicht.
                  Math.min(3, zahlHier(t.anzahl)) * (t.aus === 'ablage' ? 5 : 4)
                : 1
        break
      case 'wenn':
        {
          const p = chance(t.bed, m, tief) ?? MEIST
          s +=
            p * wirkung(t.dann, plus, b, stapel, tief) +
            (1 - p) * wirkung(t.sonst ?? [], plus, b, stapel, tief)
        }
        break
      case 'rempeln':
        // Die Hälfte des Schutzes fehlt danach, ein Teil davon wäre ohnehin verfallen.
        s += wirkung(t.tu, plus, b, stapel, tief) - 0.3 * m.schutz
        break
      case 'holen': {
        const n = Math.min(m.liegend, t.anzahl ? zahlHier(t.anzahl) : 9)
        s += n * (b.rueckweg + (t.bleiben ? 0 : 1.5))
        break
      }
      case 'kurzschluss':
        // Springt auf die anderen nassen Maschinen über. Das Nass ist danach weg.
        s += zahlHier(t.wert) * m.nass * (t.ziel === 'alle' ? 2.2 : 1.4) - (t.rest ? 0 : 0.3 * m.nass)
        break
      case 'schwelle':
        s += -zahlHier(t.wert) * (zahlHier(t.wert) > 0 ? 0.6 : 1.2) * (t.ziel === 'alle' ? 1.5 : 1)
        break
      case 'hallen': {
        // Hallen würden sie auch so, aber erst im nächsten Zug.
        const n = Math.min(2 * m.wartend, t.anzahl ? zahlHier(t.anzahl) : 9)
        s += n * b.hall * (0.4 + (t.mal ?? 1) - 1)
        break
      }
      case 'ausbuddeln':
        s += Math.min(m.vergraben, t.anzahl ? zahlHier(t.anzahl) : 9) * 4
        break
      case 'schutzWeg':
        s += 1
        break
      case 'selbstschaden':
        s -= zahlHier(t.wert)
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
  return kartenwirkung(d, plus, b) - JE_PUSTE * d.kosten * (d.vergraebtSich ? 1 - FUND : 1)
}
/** Die Karte samt Echo, Rückweg und dem, was sie als Fundstück mehr macht */
export function kartenwirkung(d: KarteDef, plus: boolean, b: Deckbild): number {
  let w = wirkung(d.tu, plus, b, 1, d.vergraebtSich)
  if (d.vergraebtSich) w *= 1 + 0.5 * FUND
  if (d.echo) w += 0.45 * wirkung(hallendes(d), plus, b)
  if (d.rueckweg) w += rueckkehr(b.mechanik) * wirkung(d.rueckweg, plus, b)
  return w
}
/** Rückweg eines Balls */
export const rueckwegWert = (c: Pick<Karte, 'id' | 'plus'>, b: Deckbild) =>
  wirkung(karte(c.id, c.plus).rueckweg ?? [], c.plus, b)
/** Was von einer Karte hallt, mit voller Kraft */
export const hallWert = (c: Pick<Karte, 'id' | 'plus'>, b: Deckbild) =>
  wirkung(hallendes(karte(c.id, c.plus)), c.plus, b)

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
const startwert = (d: KarteDef): number => {
  if (d.selten !== 'start') return 0
  const kopien = heldDef(d.held as HeldId).deck.filter((id) => id === d.id).length
  if (kopien >= 3) return d.art === 'angriff' ? 9 : 8
  return d.held === 'ronja' && d.kosten === 0 ? 3 : 0
}
export function lastwert(c: Karte, b: Deckbild): number {
  const d = karte(c.id, c.plus)
  if (d.held === 'fluch') return 20
  if (d.kosten === null) return 15
  return startwert(d) - 0.5 * grundwert(c.id, c.plus, b) - (c.plus ? 3 : 0)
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
  adressbuch: 10,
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
  const d = relikt(id)
  const { stufe } = d
  const eigen = d.held && d.held !== 'ronja' && RELIKT_WERT[id] === undefined
  let w = eigen
    ? Math.min(16, 4 + 0.8 * RUNDEN * dauerwert(d, 1, b))
    : (RELIKT_WERT[id] ??
      { klein: 9, mittel: 9, selten: 12, boss: 12, start: 9, ereignis: 9, stand: 6 }[stufe])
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
