// Alle Texte, die eine Wirkung beschreiben: Eingang für Karten, Relikte, Leckerli und Zustände. Sie entstehen nur aus den
// Bausteinen, im Kampf mit den laufenden Zahlen aus rechnen.ts. Die Teile stehen in text/.
import { bewirkt, hallendes } from '../sim/echo.ts'
import {
  erfuellt,
  FAKTOR_ECHO,
  FAKTOR_ECHO_VOLL,
  fundFaktor,
  regel,
  wuchtJetzt,
  zahlWert,
} from '../sim/rechnen.ts'
import type {
  Baustein,
  Bedingung,
  Echo,
  Karte,
  KarteDef,
  Lauf,
  Textzeile,
  Wahltat,
  Zaehler,
  Zahl,
  Zustand,
} from '../sim/typen.ts'
import { BEGRIFFE } from './begriffe.ts'
import { GEBIETE, karte as karteDef, leckerli, relikt, schalter, zustand } from './index.ts'
import { zeilen } from './text/bausteine.ts'
import { alsText, mitBegriffen } from './text/fachwoerter.ts'
import { beginnsaetze, hakensatz, regelsaetze, zustandssaetze } from './text/haken.ts'
import { zaehlt } from './text/zaehler.ts'
import {
  faktorWert,
  fest,
  grundzahl,
  jeEinheit,
  OHNE,
  schadenWert,
  schutzWert,
  type Umfeld,
  type Wert,
  zahl,
} from './text/zahlen.ts'

export { BEGRIFFE, type Begriff } from './begriffe.ts'
export { absichttext } from './text/absicht.ts'
export { attributname, attributtext, maschinenname } from './text/attribute.ts'
export { alsText, mitBegriffen } from './text/fachwoerter.ts'
export { folgetext, moeglichkeitstext } from './text/folgen.ts'

/** Name und ein Satz zu einem Fachwort oder Zustand, für das Antippen. Im Kampf an einer Maschine: `lauf` und ihre
 * Nummer mitgeben, dann stimmen auch verstärkte Zahlen. */
export function begriff(id: string, lauf?: Lauf | null, gegnerNr?: number): { name: string; text: string } {
  const b = BEGRIFFE[id]
  return b
    ? { name: b.name, text: b.text }
    : { name: zustand(id).name, text: alsText(zustandstext(id, 1, lauf, gegnerNr)) }
}

// ---------- Karten ----------
const defVon = (was: KarteDef | Karte, plus: boolean): KarteDef => karteDef(was.id, plus)

/** Was die Karte im Kampf besonders macht */
export interface Kartenlage {
  /** Fundstück aus dem Boden */
  fund?: boolean
  /** Liegt noch auf der Hand und zählt sich darum bei «je Handkarte» nicht mit */
  hand?: boolean
}
const lageVon = (was: KarteDef | Karte, lauf?: Lauf | null): Kartenlage =>
  'nr' in was
    ? { fund: was.fund === true, hand: lauf?.kampf?.hand.some((c) => c.nr === was.nr) === true }
    : {}

function umfeldVon(
  plus: boolean,
  lauf?: Lauf | null,
  ziel?: number | null,
  { fund, hand }: Kartenlage = {},
): Umfeld {
  const l = lauf?.kampf ? lauf : null
  const stehen = l?.kampf?.gegner.filter((g) => g.kraft > 0) ?? []
  // Steht nur eine Maschine, ist sie auch ohne Angabe gemeint.
  const g = stehen.find((o) => o.nr === ziel) ?? (stehen.length === 1 ? stehen[0] : undefined)
  const u: Umfeld = { l, plus, ziel: g, stapel: fest(1), karte: true }
  u.kampf = { schwung: null, stapel: 0, ziel: g?.nr ?? null, nochAufDerHand: hand === true }
  if (l && fund) u.faktor = fundFaktor(l)
  return u
}

/** Eigenschaften einer Karte als Kennungen in BEGRIFFE */
export function eigenschaften(was: KarteDef | Karte, plus = 'nr' in was && was.plus): string[] {
  const d = defVon(was, plus)
  return [
    ...(d.kosten === null ? ['unspielbar'] : []),
    ...(d.angeboren ? ['angeboren'] : []),
    ...(d.bleibt ? ['bleibt'] : []),
    ...(d.fluechtig ? ['fluechtig'] : []),
    ...(d.rueckweg ? ['ball'] : []),
    ...(d.echo ? ['echo'] : []),
    ...(d.vergraebtSich ? ['vergraebtSich'] : []),
    ...(d.verbraucht ? ['verbraucht'] : []),
    ...(d.fest ? ['nichtEntfernbar'] : []),
  ]
}

/** Text einer Karte, ein Satz oder Gedanke je Zeile. Mit laufendem Kampf stehen die fertig gerechneten Zahlen da; `ziel`
 * ist die Nummer der Maschine. Umbrechen muss die Oberfläche: Höchstens drei Zeilen zu 34 Zeichen sind zugesichert. */
export function kartentext(
  was: KarteDef | Karte,
  plus = 'nr' in was && was.plus,
  lauf?: Lauf | null,
  ziel?: number | null,
  lage: Kartenlage = lageVon(was, lauf),
): Textzeile[] {
  const d = defVon(was, plus)
  const u = umfeldVon(plus, lauf, ziel, lage)
  const eigen = eigenschaften(was, plus)
    .map((id) => `${BEGRIFFE[id]?.name ?? id}.`)
    .join(' ')
  const wirkung = [
    ...zeilen(d.tu, u),
    ...(d.rueckweg ? [rueckwegsatz(d.rueckweg, u)] : []),
    ...(d.beimZiehen ? [`Beim Ziehen: ${zeilen(d.beimZiehen, { ...u, karte: false }).join(' ')}`] : []),
    ...(d.zugEndeHand
      ? [`Zugende auf der Hand: ${zeilen(d.zugEndeHand, { ...u, karte: false }).join(' ')}`]
      : []),
  ]
  const texte = d.kosten === null ? [eigen, ...wirkung] : [...wirkung, eigen]
  const gesehen = new Set<string>()
  return texte.filter((t) => t !== '').map((t) => mitBegriffen(t, undefined, gesehen))
}

/** Der Rückweg ist keine Wirkung der gespielten Karte: Ein Fundstück ist er nie. */
function rueckwegsatz(tu: readonly Baustein[], { faktor: _, ...u }: Umfeld): string {
  return `Rückweg: ${zeilen(tu, { ...u, rueckweg: true }).join(' ')}`
}

/** Was ein liegender Ball beim Zurückholen tut, mit den Zahlen von jetzt */
export function rueckwegtext(was: Karte, lauf: Lauf, ziel: number | null): Textzeile {
  const d = defVon(was, was.plus)
  return mitBegriffen(rueckwegsatz(d.rueckweg ?? [], umfeldVon(was.plus, lauf, ziel)))
}

/** Der Lauf, wie ihn das Echo an dieser Stelle antrifft: Es selbst und die älteren warten nur noch, wenn sie danach
 * nochmals hallen. */
function beimHallen(l: Lauf, stelle: number): Lauf {
  const k = l.kampf
  return k ? { ...l, kampf: { ...k, echos: k.echos?.filter((e, i) => i > stelle || e.zuege > 1) ?? [] } } : l
}
/** Was von den wartenden Echos abhängt, steht beim Hallen fest: fertige Zahlen, entschiedene Bedingungen */
const nachEchos = (tu: readonly Baustein[], l: Lauf, plus: boolean): Baustein[] => {
  const fertig = (z: Zahl): Zahl => (z.je === 'echos' ? { n: zahlWert(l, z, plus) } : z)
  return tu.flatMap((b): Baustein[] => {
    if (b.t === 'schaden') return [{ ...b, wert: fertig(b.wert), ...(b.mal ? { mal: fertig(b.mal) } : {}) }]
    if (b.t === 'schutz' || b.t === 'heilen' || b.t === 'zustand') return [{ ...b, wert: fertig(b.wert) }]
    if (b.t !== 'wenn') return [b]
    const [dann, sonst] = [b.dann, b.sonst ?? []].map((x) => nachEchos(x, l, plus)) as [
      Baustein[],
      Baustein[],
    ]
    if (b.bed.art === 'ab' && b.bed.was === 'echos')
      return erfuellt(l, b.bed, { schwung: null, stapel: 0 }) ? dann : sonst
    return [{ ...b, dann, ...(b.sonst ? { sonst } : {}) }]
  })
}

/** Was ein wartendes Echo beim nächsten Hallen tut. Leer: Es bewirkt nichts. */
export function echotext(echo: Echo, lauf: Lauf): Textzeile[] {
  const echos = lauf.kampf?.echos ?? []
  const stelle = echos.findIndex((e) => e.nr === echo.nr)
  const wirkt = (e: Echo, i: number) =>
    bewirkt(beimHallen(lauf, i), hallendes(karteDef(e.id, e.plus)), e.ziel)
  // Stumme verbrauchen keine volle Kraft.
  const vorher = echos.slice(0, Math.max(0, stelle)).filter(wirkt).length
  const faktor = vorher < regel(lauf, 'echoVoll') ? FAKTOR_ECHO_VOLL : FAKTOR_ECHO
  const dann = beimHallen(lauf, stelle)
  const u = umfeldVon(echo.plus, dann, echo.ziel)
  const tu = nachEchos(hallendes(karteDef(echo.id, echo.plus)), dann, echo.plus)
  return zeilen(tu, { ...u, faktor, echo: true }).map((t) => mitBegriffen(t))
}

export interface Kurzzahl extends Wert {
  art: 'schaden' | 'schutz' | 'ziehen' | 'puste' | 'heilen' | 'schwung' | 'zustand'
  /** So viele Treffer; `wert` gilt je Treffer */
  mal: number
  /** `wert` gilt je Einheit: Ausserhalb des Kampfs lässt sich die Summe nicht nennen. */
  je?: Zaehler
  /** Bei art «zustand» */
  z?: Zustand
}

/** Verzweigungen, die sich im Kampf schon vor dem Spielen entscheiden */
const ENTSCHEIDET = new Set<Bedingung['art']>([
  'inFahrt',
  'schutzUebrig',
  'zielHat',
  'ab',
  'fundstueck',
  'ersteKarte',
  'kraftUnter',
])

/** Hauptzahl für die Handkarte: Schaden vor Schutz vor allem anderen. null: Die Karte hat keine. */
export function kurzzahl(
  was: KarteDef | Karte,
  plus = 'nr' in was && was.plus,
  lauf?: Lauf | null,
  ziel?: number | null,
  lage: Kartenlage = lageVon(was, lauf),
): Kurzzahl | null {
  const u = umfeldMitWucht(plus, lauf, ziel, lage)
  const b = hauptsache(flach(defVon(was, plus).tu, u).flatMap((x) => (x.offen ? [] : [x.b])))
  return b ? zahlVon(b, u) : null
}

function umfeldMitWucht(
  plus: boolean,
  lauf: Lauf | null | undefined,
  ziel: number | null | undefined,
  lage: Kartenlage,
): Umfeld {
  const u = umfeldVon(plus, lauf, ziel, lage)
  if (u.l) u.kampf = { schwung: null, stapel: 0, ...u.kampf, wucht: wuchtJetzt(u.l).wucht }
  return u
}

const hauptsache = (alle: Baustein[]): Baustein | undefined =>
  alle.find((x) => x.t === 'schaden' || x.t === 'kurzschluss') ??
  alle.find((x) => x.t === 'schutz') ??
  alle[0]

/** Alle Bausteine hintereinander. `offen`: Sie hängen an einer Bedingung, die nicht oder noch nicht erfüllt ist. */
function flach(tu: readonly Baustein[], u: Umfeld, offen = false): { b: Baustein; offen: boolean }[] {
  const nurFaktor = u.faktor === undefined ? {} : { faktor: u.faktor }
  return tu.flatMap((b) => {
    if (b.t === 'entladen' || b.t === 'rempeln')
      return [...flach(b.tu, u, offen), { b: { ...b, tu: [] }, offen }]
    if (b.t !== 'wenn') return [{ b, offen }]
    const ja =
      u.l &&
      ENTSCHEIDET.has(b.bed.art) &&
      erfuellt(u.l, b.bed, { stapel: 0, schwung: null, ...u.kampf, ...nurFaktor })
    return ja ? flach(b.dann, u, offen) : [...flach(b.sonst ?? [], u, offen), ...flach(b.dann, u, true)]
  })
}

function zahlVon(b: Baustein, u: Umfeld): Kurzzahl | null {
  if (!('wert' in b) || !b.wert || b.t === 'eigen' || b.t === 'selbstschaden' || b.t === 'schwelle')
    return null
  if (b.t === 'kurzschluss') return kurzschlusszahl(b.wert, u)
  if (b.t === 'zustand' && !zustand(b.z).erklaerung) return null
  const offen = !u.l && zaehlt(b.wert)
  if (offen && b.wert.je === 'schutz' && b.wert.teiler === 2) return null
  // Mit Grundwert ist der die Hauptzahl, das «dazu» steht im Text.
  const nurJe = offen && (b.wert.n === 0 || b.wert.je === 'schwung')
  const roh = nurJe ? jeEinheit(u, b.wert) : zahl(u, b.wert)
  const oft = b.t === 'schaden' ? b.mal : undefined
  const w =
    b.t === 'schaden'
      ? schadenWert(u, roh, !oft)
      : b.t === 'schutz'
        ? schutzWert(u, roh)
        : b.t === 'heilen' || b.t === 'zustand'
          ? faktorWert(u, roh)
          : roh
  const einheit = nurJe ? b.wert.je : !u.l && oft && zaehlt(oft) ? oft.je : undefined
  return {
    art: b.t,
    ...w,
    mal: !oft ? 1 : einheit ? jeEinheit(u, oft).wert : zahl(u, oft).wert,
    ...(einheit ? { je: einheit } : {}),
    ...(b.t === 'zustand' ? { z: b.z } : {}),
  }
}

/** Eine Wirkung der Karte als Symbol: für den Überblick auf der kleinen Karte */
export interface Wirkung {
  art:
    | Kurzzahl['art']
    | 'selbstschaden'
    | 'pirouette'
    | 'rempler'
    | 'holen'
    | 'hallen'
    | 'ausbuddeln'
    | 'karte'
    | 'schrott'
    | 'echo'
    | 'ball'
    | 'verbraucht'
    | Wahltat
  /** null: Das Symbol steht allein. */
  zahl: Pick<Kurzzahl, 'wert' | 'basis' | 'mal' | 'je'> | null
  z?: Zustand
  /** Trifft alle Maschinen */
  alle?: true
  /** Dazu kommt noch etwas, das sich ausserhalb des Kampfs nicht nennen lässt («5 Schaden, dazu 1 je …»). */
  dazu?: true
  /** Gilt nur unter einer Bedingung, die gerade nicht erfüllt ist */
  bedingt?: true
}
export const WIRKUNGEN_HOECHSTENS = 3

/** Die wichtigsten Wirkungen, höchstens drei. Die Hauptzahl steht zuvorderst, Bedingtes hinten. Der ganze Text steht auf
 * der grossen Karte. */
export function wirkungen(
  was: KarteDef | Karte,
  plus = 'nr' in was && was.plus,
  lauf?: Lauf | null,
  ziel?: number | null,
  lage: Kartenlage = lageVon(was, lauf),
): Wirkung[] {
  const d = defVon(was, plus)
  const u = umfeldMitWucht(plus, lauf, ziel, lage)
  const alle = flach(d.tu, u)
  const sicher = alle.filter((x) => !x.offen)
  const haupt = hauptsache(sicher.map((x) => x.b))
  const vorn = sicher.filter((x) => x.b === haupt)
  const geordnet = [...vorn, ...sicher.filter((x) => x.b !== haupt), ...alle.filter((x) => x.offen)]
  const liste = geordnet.flatMap(({ b, offen }): Wirkung[] => {
    const w = wirkungVon(b, u)
    return w ? [offen ? { ...w, bedingt: true } : w] : []
  })
  // Was ungespielt geschieht: Schrott und Flüche
  for (const { b } of flach([...(d.beimZiehen ?? []), ...(d.zugEndeHand ?? [])], { ...u, karte: false })) {
    const w = wirkungVon(b, { ...u, karte: false })
    if (w) liste.push({ ...w, bedingt: true })
  }
  if (d.rueckweg) liste.push({ art: 'ball', zahl: null })
  if (d.echo) liste.push({ art: 'echo', zahl: null })
  if (d.vergraebtSich) liste.push({ art: 'vergraben', zahl: null })
  if (d.verbraucht) liste.push({ art: 'verbraucht', zahl: null })
  const gesehen = new Set<string>()
  return liste
    .filter((w) => {
      // «Ist das Ziel eingefroren: 9 Schaden und …, sonst: 9 Schaden» steht nur einmal da.
      const stand = JSON.stringify({ ...w, bedingt: undefined })
      return !gesehen.has(stand) && gesehen.add(stand)
    })
    .slice(0, WIRKUNGEN_HOECHSTENS)
}

/** So viele Karten heissen «alle». */
const ALLES = 10
function wirkungVon(b: Baustein, u: Umfeld): Wirkung | null {
  const n = (z: Zahl | undefined): Wirkung['zahl'] =>
    !z || (!u.l && zaehlt(z)) || z.n >= ALLES ? null : { ...zahl(u, z), mal: 1 }
  const an = 'ziel' in b && b.ziel === 'alle' ? { alle: true as const } : {}
  switch (b.t) {
    case 'entladen':
      return { art: 'pirouette', zahl: null }
    case 'rempeln':
      return { art: 'rempler', zahl: null }
    case 'holen':
    case 'hallen':
    case 'ausbuddeln':
      return { art: b.t, zahl: n(b.anzahl) }
    case 'waehlen':
      return { art: b.tat, zahl: n(b.anzahl) }
    case 'karte':
      return { art: karteDef(b.id).art === 'schrott' ? 'schrott' : 'karte', zahl: n(b.anzahl) }
    case 'selbstschaden':
      return { art: 'selbstschaden', zahl: n(b.wert) }
    case 'zustand':
      return { art: 'zustand', z: b.z, zahl: zahlOhneArt(zahlVon(b, u)), ...an }
    default: {
      const dazu = !u.l && 'wert' in b && b.wert && zaehlt(b.wert) && b.wert.n > 0 ? b.wert : null
      const k = zahlVon(b, u)
      if (k) return { art: k.art, zahl: zahlOhneArt(k), ...an, ...(dazu && !k.je ? { dazu: true } : {}) }
      return dazu && (b.t === 'schaden' || b.t === 'schutz')
        ? { art: b.t, zahl: { ...grundzahl(u, dazu), mal: 1 }, ...an, dazu: true }
        : null
    }
  }
}
const zahlOhneArt = (k: Kurzzahl | null): Wirkung['zahl'] =>
  k && { wert: k.wert, basis: k.basis, mal: k.mal, ...(k.je ? { je: k.je } : {}) }

/** Ohne Ziel und ausserhalb des Kampfs steht der Schaden je Nass da. */
function kurzschlusszahl(z: Zahl, u: Umfeld): Kurzzahl {
  const w = zahl(u, z)
  const jeNass = { wert: w.wert + (u.l ? regel(u.l, 'kurzschlussPlus') : 0), basis: w.basis }
  const nass = u.ziel?.zustaende.nass
  if (!u.l || !nass) return { art: 'schaden', ...jeNass, mal: 1, je: 'amZiel', z: 'nass' }
  const { wert } = schadenWert(u, fest(nass * jeNass.wert), true)
  return { art: 'schaden', wert, basis: nass * jeNass.basis, mal: 1 }
}

// ---------- Relikte, Leckerli, Zustände ----------
export function relikttext(id: string): Textzeile {
  const d = relikt(id)
  const saetze = [...regelsaetze(d.regeln, fest(1)), ...(d.haken ?? []).map((h) => hakensatz(h, fest(1)))]
  return mitBegriffen(saetze.join(' '))
}

/** Schalter der Eigenen Regeln */
export function schaltertext(id: string): Textzeile {
  const d = schalter(id)
  return mitBegriffen([...regelsaetze(d.regeln, fest(1)), ...beginnsaetze(d.beginn ?? {})].join(' '))
}

/** Ortsregel eines Gebiets, leer ohne Regel */
export function gebiettext(id: string): Textzeile {
  return mitBegriffen((GEBIETE[id]?.haken ?? []).map((h) => hakensatz(h, fest(1))).join(' '))
}

export function leckerlitext(id: string): Textzeile {
  const d = leckerli(id)
  const ueberall = d.ueberall ? ['Geht auch ausserhalb des Kampfs.'] : []
  return mitBegriffen([...zeilen(d.tu, OHNE), ...ueberall].join(' '))
}

/** Was ein Zustand mit Höhe `n` gerade tut. Hängt er an einer Maschine, gehören `lauf` und ihre Nummer dazu. */
export function zustandstext(id: Zustand, n: number, lauf?: Lauf | null, gegnerNr?: number): Textzeile {
  const traeger = lauf?.kampf?.gegner.find((g) => g.nr === gegnerNr)
  return mitBegriffen(zustandssaetze(id, fest(n), lauf, traeger).join(' '), id)
}
