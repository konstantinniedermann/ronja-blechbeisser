// Lohn nach dem Kampf, die Töpfe für Karten, Relikte und Leckerli, und alles, was der Held ausserhalb des Kampfs erhält.
import { KARTEN, LECKERLI, PAKETE, RELIKTE, relikt } from '../daten/index.ts'
import type {
  Ereignis,
  HeldId,
  Kartenart,
  Karte,
  KarteDef,
  Lauf,
  LeckerliDef,
  LohnPosten,
  Regel,
  ReliktDef,
  SchalterDef,
  Seltenheit,
} from './typen.ts'
import { schalterRegel } from './rechnen.ts'
import { ganz, gewichtet, mische, waehleAus, wuerfel, type MitZufall, type Strom } from './zufall.ts'

const KNOCHEN = { normal: [10, 20], hart: [25, 35], boss: [100, 100] } as const
/** Statt eines Relikts, wenn keines mehr übrig ist */
export const RELIKT_ERSATZ = 25
const KARTEN_CHANCE = { mittel: 34, selten: 4 }
const RELIKT_CHANCE = { klein: 55, mittel: 35, selten: 10 }
const LECKERLI_CHANCE = { klein: 65, mittel: 25, selten: 10 }
const LECKERLI_SCHRITT = 10
/** Chance in Prozent, dass eine Karte schon ausgebaut ist, je Akt */
const PLUS_JE_AKT = { lohn: [0, 20, 35], orte: [10, 25, 40] }
/** Ab dieser Stufe nie */
const OHNE_PLUS = 7
const AUSWAHL = 3
const LETZTER_AKT = 3

/** Im Endlos bleibt sie wie in Akt 3. */
const plusChance = (l: Lauf, wo: keyof typeof PLUS_JE_AKT) =>
  PLUS_JE_AKT[wo][l.endlos === undefined ? l.akt - 1 : LETZTER_AKT - 1] ?? 0

// ---------- Töpfe ----------
type Topfwahl = Pick<Lauf, 'held' | 'frei'>
const frei = (l: Topfwahl, id: string) =>
  l.frei.includes(id) || !PAKETE.some((p) => p.karten.includes(id) || p.relikte.includes(id))
const fuerHeld = (l: Lauf, d: { held?: HeldId }) => d.held === undefined || d.held === l.held

function kartenTopf(l: Lauf, von: KarteDef['held'], selten: Seltenheit, ohne: string[]): KarteDef[] {
  return Object.values(KARTEN).filter(
    (k) =>
      k.held === von &&
      (k.nurHeld === undefined || k.nurHeld === l.held) &&
      k.selten === selten &&
      !ohne.includes(k.id) &&
      frei(l, k.id),
  )
}

/** Eine Karte mit 62/34/4 (und `zuschlag` für seltene) oder nur aus `nur`. null: nichts mehr da */
export function ziehKarte(
  l: Lauf,
  strom: Strom,
  o: { von?: KarteDef['held']; ohne?: string[]; zuschlag?: number; nur?: Seltenheit } = {},
): KarteDef | null {
  const topf = (s: Seltenheit) => kartenTopf(l, o.von ?? l.held, s, o.ohne ?? [])
  if (o.nur) {
    const karten = topf(o.nur)
    return karten.length > 0 ? waehleAus(l, strom, karten) : null
  }
  const selteneKarten = topf('selten')
  // Ohne seltene Karten darf der Zuschlag die kleinen nicht verdrängen.
  const selten = selteneKarten.length > 0 ? Math.min(100, KARTEN_CHANCE.selten + (o.zuschlag ?? 0)) : 0
  const mittel = Math.min(KARTEN_CHANCE.mittel, 100 - selten)
  const toepfe = [
    { karten: topf('klein'), gewicht: 100 - Math.max(selten, KARTEN_CHANCE.selten) - mittel },
    { karten: topf('mittel'), gewicht: mittel },
    { karten: selteneKarten, gewicht: selten },
  ].filter((t) => t.karten.length > 0 && t.gewicht > 0)
  return toepfe.length > 0 ? waehleAus(l, strom, gewichtet(l, strom, toepfe).karten) : null
}

/** Ein Relikt, das der Lauf noch nicht gesehen hat: 55/35/10 oder nur aus `stufe`. null: keines mehr da */
export function ziehRelikt(
  l: Lauf,
  strom: Strom,
  o: { stufe?: ReliktDef['stufe']; ohne?: string[] } = {},
): string | null {
  const topf = (s: ReliktDef['stufe']) =>
    Object.values(RELIKTE).filter(
      (r) =>
        r.stufe === s &&
        fuerHeld(l, r) &&
        frei(l, r.id) &&
        !l.gesehen.relikte.includes(r.id) &&
        !o.ohne?.includes(r.id),
    )
  const toepfe = o.stufe
    ? [{ relikte: topf(o.stufe), gewicht: 1 }]
    : (['klein', 'mittel', 'selten'] as const).map((s) => ({ relikte: topf(s), gewicht: RELIKT_CHANCE[s] }))
  const voll = toepfe.filter((t) => t.relikte.length > 0)
  return voll.length > 0 ? waehleAus(l, strom, gewichtet(l, strom, voll).relikte).id : null
}

export function ziehLeckerli(l: Lauf, strom: Strom, ohne: string[] = []): LeckerliDef | null {
  const toepfe = (['klein', 'mittel', 'selten'] as const)
    .map((s) => ({
      sorten: Object.values(LECKERLI).filter((d) => d.selten === s && fuerHeld(l, d) && !ohne.includes(d.id)),
      gewicht: LECKERLI_CHANCE[s],
    }))
    .filter((t) => t.sorten.length > 0)
  return toepfe.length > 0 ? waehleAus(l, strom, gewichtet(l, strom, toepfe).sorten) : null
}

/** Summe einer Regel über alle Relikte und die Schalter des Laufs */
export const reliktRegel = (l: Lauf, regel: Regel): number =>
  l.relikte.reduce((summe, r) => summe + (relikt(r.id).regeln?.[regel] ?? 0), schalterRegel(l, regel))

/** Zufällige eigene Karten statt des Startdecks. Leer: Der Hund hat keine. */
export function wuerfeldeck(
  l: Topfwahl & MitZufall,
  { karten, angriffe, tricks }: NonNullable<NonNullable<SchalterDef['beginn']>['deck']>,
): string[] {
  const eigene = mische(
    l,
    'lohn',
    Object.values(KARTEN).filter((k) => k.held === l.held && k.selten !== 'start' && frei(l, k.id)),
  )
  const vonArt = (art: Kartenart, n: number) => eigene.filter((k) => k.art === art).slice(0, n)
  const pflicht = [...vonArt('angriff', angriffe), ...vonArt('trick', tricks)]
  const wahl = [...pflicht, ...eigene.filter((k) => !pflicht.includes(k))].slice(0, karten)
  // Hat ein Hund noch zu wenige, kommen sie mehrmals.
  return wahl.length === 0 ? [] : Array.from({ length: karten }, (_, i) => wahl[i % wahl.length]!.id)
}

// ---------- Erhalten ----------
/** Verändert die Knochen, nie unter 0. */
export function bucheKnochen(l: Lauf, n: number, e: Ereignis[]): void {
  const wirklich = Math.max(-l.knochen, n)
  if (wirklich === 0) return
  l.knochen += wirklich
  e.push({ art: 'knochen', n: wirklich })
}

export function heile(l: Lauf, n: number, e: Ereignis[]): void {
  const wirklich = Math.min(n, l.maxKraft - l.kraft)
  if (wirklich <= 0) return
  l.kraft += wirklich
  e.push({ art: 'heilen', wer: 'held', n: wirklich })
}

/** Verlust ausserhalb des Kampfs, nie unter 1 */
export function verliereKraft(l: Lauf, n: number, e: Ereignis[]): void {
  const verlust = Math.min(n, l.kraft - 1)
  if (verlust <= 0) return
  l.kraft -= verlust
  e.push({ art: 'schaden', wer: 'held', kraft: verlust, schutz: 0, quelle: 'sonst' })
}

/** Mehr Kraft im Ganzen heilt um gleich viel. */
export function aendereMaxKraft(l: Lauf, n: number, e: Ereignis[]): void {
  const vorher = l.maxKraft
  l.maxKraft = Math.max(1, vorher + n)
  if (l.maxKraft !== vorher) e.push({ art: 'maxKraft', n: l.maxKraft - vorher, jetzt: l.maxKraft })
  verliereKraft(l, l.kraft - l.maxKraft, e)
  heile(l, n, e)
}

export function erhalteKarte(l: Lauf, id: string, plus: boolean, e: Ereignis[]): Karte {
  const karte: Karte = { nr: l.naechsteNr++, id, plus }
  l.deck.push(karte)
  e.push({ art: 'erhalten', was: 'karte', id })
  return karte
}

/** false: kein Platz frei */
export function erhalteLeckerli(l: Lauf, id: string, e: Ereignis[]): boolean {
  const platz = l.leckerli.indexOf(null)
  if (platz < 0) return false
  l.leckerli[platz] = id
  e.push({ art: 'erhalten', was: 'leckerli', id })
  return true
}

// ---------- Nach dem Kampf ----------
export function sieheRelikt(l: Lauf, id: string): void {
  if (!l.gesehen.relikte.includes(id)) l.gesehen.relikte.push(id)
}

/** Im Lohn oder am Marktstand (`orte`). Gewürfelt wird auch, wenn es nie gelingt: Der Rest bleibt so auf jeder Stufe gleich. */
export const schonAusgebaut = (l: Lauf, wo: keyof typeof PLUS_JE_AKT): boolean =>
  wuerfel(l, wo) * 100 < (l.stufe >= OHNE_PLUS ? 0 : plusChance(l, wo))

function kartenLohn(l: Lauf): LohnPosten[] {
  const ids: string[] = []
  const wahl: { id: string; plus: boolean }[] = []
  while (wahl.length < AUSWAHL) {
    const gibtSeltene = kartenTopf(l, l.held, 'selten', ids).length > 0
    const k = ziehKarte(l, 'lohn', { ohne: ids, zuschlag: l.seltenPlus })
    if (!k) break
    if (k.selten === 'selten') l.seltenPlus = 0
    else if (gibtSeltene) l.seltenPlus++
    ids.push(k.id)
    wahl.push({ id: k.id, plus: schonAusgebaut(l, 'lohn') })
  }
  return wahl.length > 0 ? [{ art: 'karte', wahl }] : []
}

/** Drei seltene Karten. Sind zu wenige freigeschaltet, füllen mittlere und kleine auf. */
function bossKarten(l: Lauf): LohnPosten[] {
  const karten = (['selten', 'mittel', 'klein'] as const)
    .flatMap((s) => mische(l, 'lohn', kartenTopf(l, l.held, s, [])))
    .slice(0, AUSWAHL)
  const wahl = karten.map((k) => ({ id: k.id, plus: schonAusgebaut(l, 'lohn') }))
  return wahl.length > 0 ? [{ art: 'karte', wahl }] : []
}

function bossRelikte(l: Lauf): string[] {
  const wahl: string[] = []
  while (wahl.length < AUSWAHL) {
    const id = ziehRelikt(l, 'lohn', { stufe: 'boss', ohne: wahl })
    if (id === null) break
    wahl.push(id)
  }
  return wahl
}

function leckerliLohn(l: Lauf): LohnPosten[] {
  const kommt = wuerfel(l, 'lohn') * 100 < l.leckerliChance
  const d = kommt ? ziehLeckerli(l, 'lohn') : null
  const chance = l.leckerliChance + (d ? -LECKERLI_SCHRITT : LECKERLI_SCHRITT)
  l.leckerliChance = Math.min(100, Math.max(0, chance))
  return d ? [{ art: 'leckerli', id: d.id }] : []
}

const knochenLohn = (l: Lauf, n: number): LohnPosten[] =>
  n > 0 && reliktRegel(l, 'keineKnochen') === 0 ? [{ art: 'knochen', n }] : []

/** Eine von drei Karten und eines von drei Bossrelikten */
export function bossLohn(l: Lauf): LohnPosten[] {
  const karten = bossKarten(l)
  const wahl = bossRelikte(l)
  return [
    ...karten,
    ...(wahl.length > 0 ? [{ art: 'reliktWahl' as const, wahl }] : knochenLohn(l, RELIKT_ERSATZ)),
  ]
}

/** Ruft kampf.ts nach einem Sieg auf, wenn `kampf` noch steht: Lohn legen, Zähler nachführen, kampf auf null, Phase wechseln. */
export function nachSieg(l: Lauf, e: Ereignis[]): void {
  const { art, gruppe } = l.kampf!
  const imEndlos = l.endlos !== undefined
  l.kampf = null
  l.zaehler.kaempfeImAkt++
  if (art === 'hart') l.zaehler.harte++
  if (art === 'boss') {
    l.zaehler.bosse++
    if (!imEndlos) l.bosse = [...(l.bosse ?? []), gruppe]
  }
  if (art === 'boss' && l.akt >= LETZTER_AKT && !imEndlos) {
    l.phase = 'sieg'
    e.push({ art: 'laufEnde', sieg: true })
    return
  }
  heile(l, art === 'boss' ? l.maxKraft : reliktRegel(l, 'heilenNachKampf'), e)

  const posten: LohnPosten[] = []
  const knochen = (n: number) => posten.push(...knochenLohn(l, n))
  const [von, bis] = KNOCHEN[art]
  knochen(ganz(l, 'lohn', von, bis) + reliktRegel(l, 'knochenNachKampf'))
  if (art === 'boss') posten.push(...bossLohn(l))
  else {
    if (art === 'hart') {
      const id = ziehRelikt(l, 'lohn')
      if (id === null) knochen(RELIKT_ERSATZ)
      else {
        sieheRelikt(l, id)
        posten.push({ art: 'relikt', id })
      }
    } else posten.push(...leckerliLohn(l))
    posten.push(...kartenLohn(l))
  }
  l.lohn = { posten, boss: art === 'boss' }
  l.phase = 'lohn'
}
