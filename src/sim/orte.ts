// Weg gehen, Lohn, Marktstand, Schlafplatz, Kiste, Spur.
import { GEBIETE, SPUREN, gruppe, karte, leckerli, relikt, spur } from '../daten/index.ts'
import { type Begegnung, merke, reihum, waehleBegegnung } from './begegnung.ts'
import { starteKampf } from './kampf.ts'
import {
  RELIKT_ERSATZ,
  aendereMaxKraft,
  bucheKnochen,
  erhalteKarte,
  erhalteLeckerli,
  heile,
  reliktRegel,
  schonAusgebaut,
  sieheRelikt,
  verliereKraft,
  ziehKarte,
  ziehLeckerli,
  ziehRelikt,
} from './lohn.ts'
import { aktNummer } from './punkte.ts'
import type {
  Befehl,
  DeckWahl,
  Ereignis,
  Folge,
  Karte,
  Knoten,
  Lauf,
  LohnPosten,
  Moeglichkeit,
  Ortsart,
  ReliktDef,
  Ware,
} from './typen.ts'
import { baueWeg } from './weg.ts'
import { ganz, gewichtet, mische, waehleAus, wuerfel } from './zufall.ts'

// ---------- Zahlen ----------
type Spanne = readonly [number, number]
const PREISE = {
  karte: { start: [45, 55], klein: [45, 55], mittel: [75, 90], selten: [190, 230] },
  relikt: { stand: [60, 85], klein: [100, 125], mittel: [170, 200], selten: [290, 330] },
  leckerli: { klein: [48, 56], mittel: [60, 68], selten: [72, 80] },
} satisfies Record<string, Record<string, Spanne>>
/** Neutrale Karten sind Zugaben: gut zu haben, aber keine Grundlage für ein Deck. */
const NEUTRAL_ANTEIL = 0.7
/** Eine ausgebaute Karte kostet so viel mal ihren Preis. */
const PLUS_AUFSCHLAG = 1.25
const ENTFERNEN_AUFSCHLAG = 25
const ANGEBOT = { karten: 5, eigeneRelikte: 2, leckerli: 3 }
/** Das dritte Relikt */
const GUTES_RELIKT = [
  { stufe: 'klein', gewicht: 75 },
  { stufe: 'mittel', gewicht: 15 },
  { stufe: 'selten', gewicht: 10 },
] as const
/** Ist eine Stufe leer, rückt die nächste nach. */
const NACHRUECKEN = {
  stand: ['stand', 'klein', 'mittel', 'selten'],
  klein: ['klein', 'mittel', 'selten'],
  mittel: ['mittel', 'klein', 'selten'],
  selten: ['selten', 'mittel', 'klein'],
} as const satisfies Partial<Record<ReliktDef['stufe'], readonly ReliktDef['stufe'][]>>

export const schlafProzent = (l: Lauf) => (l.stufe >= 4 ? 15 : 50)

const SPUR_ORTE = [
  { ort: 'spur', gewicht: 75 },
  { ort: 'kampf', gewicht: 12 },
  { ort: 'stand', gewicht: 6 },
  { ort: 'kiste', gewicht: 7 },
] as const

// ---------- Deck ----------
const istLast = (k: Pick<Karte, 'id'>) => ['schrott', 'fluch'].includes(karte(k.id).art)
const PASST: Record<DeckWahl['tat'], (k: Karte) => boolean> = {
  entfernen: (k) => !karte(k.id).fest,
  verwandeln: (k) => !karte(k.id).fest,
  ausbauen: (k) => !k.plus && !istLast(k),
  verdoppeln: (k) => !istLast(k),
}
const passende = (l: Lauf, tat: DeckWahl['tat']) => l.deck.filter(PASST[tat])

/** Ohne passende Karte bleibt die Wahl zu. */
function oeffneWahl(l: Lauf, tat: DeckWahl['tat'], anzahl: number, abbrechbar: boolean): void {
  const nrn = passende(l, tat).map((k) => k.nr)
  if (nrn.length > 0) l.wahl = { tat, nrn, anzahl: Math.min(anzahl, nrn.length), abbrechbar }
}

function baueAus(k: Karte, e: Ereignis[]): void {
  k.plus = true
  e.push({ art: 'ausgebaut', id: k.id })
}

function wendeAn(l: Lauf, tat: DeckWahl['tat'], nr: number, e: Ereignis[]): void {
  const i = l.deck.findIndex((k) => k.nr === nr)
  const k = l.deck[i]!
  if (tat === 'ausbauen') return baueAus(k, e)
  if (tat === 'verdoppeln') return void erhalteKarte(l, k.id, k.plus, e)
  const neu = tat === 'verwandeln' ? ziehKarte(l, 'orte', { ohne: [k.id] }) : null
  if (tat === 'verwandeln' && !neu) return
  l.deck.splice(i, 1)
  e.push({ art: 'entfernt', id: k.id })
  if (neu) erhalteKarte(l, neu.id, false, e)
}

function gueltigeWahl(w: DeckWahl, nrn: number[]): boolean {
  return nrn.length === w.anzahl && new Set(nrn).size === nrn.length && nrn.every((n) => w.nrn.includes(n))
}

/** Je Karte ein Beispiel mit der verlangten Anzahl */
const wahlBeispiele = (w: DeckWahl): Befehl[] =>
  w.nrn.map((_, i) => ({
    art: 'waehle',
    nrn: Array.from({ length: w.anzahl }, (_, j) => w.nrn[(i + j) % w.nrn.length]!),
  }))

function waehle(l: Lauf, nrn: number[], e: Ereignis[]): void {
  const { tat } = l.wahl!
  l.wahl = null
  if (l.phase === 'stand') {
    bucheKnochen(l, -entfernKosten(l), e)
    l.entfernPreis += ENTFERNEN_AUFSCHLAG
    l.stand!.entfernt = true
  }
  if (l.phase === 'rast') l.rast!.getan = true
  for (const nr of nrn) wendeAn(l, tat, nr, e)
}

// ---------- Relikte ----------
/** Relikt anlegen samt Wirkung beim Erhalt (maxKraft, Karten) */
export function erhalteRelikt(l: Lauf, id: string, e: Ereignis[]): void {
  if (l.relikte.some((r) => r.id === id)) return
  const d = relikt(id)
  l.relikte.push({ id, stand: 0 })
  sieheRelikt(l, id)
  e.push({ art: 'erhalten', was: 'relikt', id })
  if (d.regeln?.maxKraft) aendereMaxKraft(l, d.regeln.maxKraft, e)
  for (const k of d.karten ?? []) erhalteKarte(l, k, false, e)
  const rabatt = d.regeln?.ladenRabatt ?? 0
  for (const w of l.stand?.waren ?? []) w.preis = mitRabatt(w.preis, rabatt)
}

/** null: keines mehr da, dafür Knochen */
function reliktOderKnochen(l: Lauf, id: string | null, e: Ereignis[]): void {
  if (id !== null && !l.relikte.some((r) => r.id === id)) erhalteRelikt(l, id, e)
  else bucheKnochen(l, RELIKT_ERSATZ, e)
}

// ---------- Marktstand ----------
const mitRabatt = (preis: number, prozent: number) =>
  Math.round((preis * (100 - Math.min(100, prozent))) / 100)

/** Was das nächste Entfernen kostet, mit Rabatt */
export const entfernKosten = (l: Lauf): number => mitRabatt(l.entfernPreis, reliktRegel(l, 'ladenRabatt'))

function baueStand(l: Lauf): Ware[] {
  const preis = ([von, bis]: Spanne) => ganz(l, 'orte', von, bis)
  const waren: Ware[] = []
  const ids: string[] = []
  const lege = (w: Ware) => {
    waren.push(w)
    ids.push(w.id)
  }
  const legeKarte = (von: Lauf['held'] | 'neutral', anteil: number) => {
    const k = ziehKarte(l, 'orte', { von, ohne: ids })
    if (!k) return
    const plus = schonAusgebaut(l, 'orte') && !istLast(k)
    const p = Math.round(preis(PREISE.karte[k.selten]) * anteil * (plus ? PLUS_AUFSCHLAG : 1))
    lege({ art: 'karte', id: k.id, plus, preis: p, verkauft: false })
  }
  for (let i = 0; i < ANGEBOT.karten; i++) legeKarte(l.held, 1)
  if (waren.length > 0) {
    const billig = waehleAus(l, 'orte', waren)
    billig.preis = Math.round(billig.preis / 2)
  }
  legeKarte('neutral', NEUTRAL_ANTEIL)
  const legeRelikt = (wunsch: keyof typeof NACHRUECKEN) => {
    for (const stufe of NACHRUECKEN[wunsch]) {
      const id = ziehRelikt(l, 'orte', { stufe, ohne: ids })
      if (id === null) continue
      return lege({ art: 'relikt', id, preis: preis(PREISE.relikt[stufe]), verkauft: false })
    }
  }
  for (let i = 0; i < ANGEBOT.eigeneRelikte; i++) legeRelikt('stand')
  legeRelikt(gewichtet(l, 'orte', GUTES_RELIKT).stufe)
  for (let i = 0; i < ANGEBOT.leckerli; i++) {
    const d = ziehLeckerli(l, 'orte', ids)
    if (!d) break
    lege({ art: 'leckerli', id: d.id, preis: preis(PREISE.leckerli[d.selten]), verkauft: false })
  }
  const rabatt = reliktRegel(l, 'ladenRabatt')
  for (const w of waren) w.preis = mitRabatt(w.preis, rabatt)
  return waren
}

const hatPlatz = (l: Lauf) => l.leckerli.includes(null)

function erlaubtStand(l: Lauf): Befehl[] {
  const { waren, entfernt } = l.stand!
  const b: Befehl[] = []
  waren.forEach((w, i) => {
    if (!w.verkauft && w.preis <= l.knochen && (w.art !== 'leckerli' || hatPlatz(l)))
      b.push({ art: 'kaufe', was: `${i}` })
  })
  if (!entfernt && entfernKosten(l) <= l.knochen && passende(l, 'entfernen').length > 0)
    b.push({ art: 'kaufe', was: 'entfernen' })
  return [...b, { art: 'weiter' }]
}

function kaufe(l: Lauf, was: string, e: Ereignis[]): void {
  if (was === 'entfernen') return oeffneWahl(l, 'entfernen', 1, true)
  const w = l.stand!.waren[Number(was)]!
  w.verkauft = true
  bucheKnochen(l, -w.preis, e)
  if (w.art === 'karte') erhalteKarte(l, w.id, w.plus, e)
  else if (w.art === 'relikt') erhalteRelikt(l, w.id, e)
  else erhalteLeckerli(l, w.id, e)
}

// ---------- Lohn und Kiste ----------
function erlaubtLohn(l: Lauf): Befehl[] {
  const b = l.lohn!.posten.flatMap((p, i): Befehl[] => {
    if (!p || (p.art === 'leckerli' && !hatPlatz(l))) return []
    if ('wahl' in p) return p.wahl.map((_, j) => ({ art: 'nimm', was: `${i}:${j}` }))
    return [{ art: 'nimm', was: `${i}` }]
  })
  return [...b, { art: 'weiter' }]
}

function nimm(l: Lauf, was: string, e: Ereignis[]): void {
  if (l.phase === 'kiste') {
    erhalteRelikt(l, l.kiste!.relikt!, e)
    l.kiste!.relikt = null
    return
  }
  const [stelle = 0, auswahl = 0] = was.split(':').map(Number)
  const p = l.lohn!.posten[stelle] as LohnPosten
  l.lohn!.posten[stelle] = null
  if (p.art === 'knochen') bucheKnochen(l, p.n, e)
  else if (p.art === 'relikt') erhalteRelikt(l, p.id, e)
  else if (p.art === 'leckerli') erhalteLeckerli(l, p.id, e)
  else if (p.art === 'reliktWahl') erhalteRelikt(l, p.wahl[auswahl]!, e)
  else erhalteKarte(l, p.wahl[auswahl]!.id, p.wahl[auswahl]!.plus, e)
}

// ---------- Spur ----------
function erfuellt(l: Lauf, m: Moeglichkeit): boolean {
  const { knochen = 0, kraft = 0, leckerliplatz = false } = m.braucht ?? {}
  return l.knochen >= knochen && l.kraft >= kraft && (!leckerliplatz || hatPlatz(l))
}

function erlaubtSpur(l: Lauf): Befehl[] {
  const { id, ergebnis } = l.spur!
  if (ergebnis !== null) return [{ art: 'weiter' }]
  const b = spur(id).wahl.flatMap((m, nr): Befehl[] => (erfuellt(l, m) ? [{ art: 'option', nr }] : []))
  return b.length > 0 ? b : [{ art: 'weiter' }]
}

function aendereKraft(l: Lauf, n: number, e: Ereignis[]): void {
  if (n >= 0) heile(l, n, e)
  else verliereKraft(l, -n, e)
}

type DeckFolge = Extract<Folge, { t: 'deck' }>

/** Führt eine Folge aus, Deckwahlen kommen nach `spaeter`. false: Eine Chance ging schief. */
function folge(l: Lauf, f: Folge, spaeter: DeckFolge[], e: Ereignis[]): boolean {
  switch (f.t) {
    case 'kraft':
      aendereKraft(l, f.n, e)
      break
    case 'kraftAnteil':
      aendereKraft(l, Math.trunc((l.maxKraft * f.prozent) / 100), e)
      break
    case 'maxKraft':
      aendereMaxKraft(l, f.n, e)
      break
    case 'knochen':
      bucheKnochen(l, f.n, e)
      break
    case 'karte':
      erhalteKarte(l, f.id, f.plus ?? false, e)
      break
    case 'zufallskarte': {
      const ohne: string[] = []
      for (let i = 0; i < f.anzahl; i++) {
        const k = ziehKarte(l, 'orte', { ohne, nur: f.selten })
        if (!k) break
        ohne.push(k.id)
        erhalteKarte(l, k.id, f.plus ?? false, e)
      }
      break
    }
    case 'relikt':
      reliktOderKnochen(l, f.id ?? ziehRelikt(l, 'orte', { stufe: f.stufe }), e)
      break
    case 'leckerli': {
      const id = f.id ?? ziehLeckerli(l, 'orte')?.id
      if (id !== undefined) erhalteLeckerli(l, id, e)
      break
    }
    case 'ausbauenZufall':
      for (const k of mische(l, 'orte', passende(l, 'ausbauen')).slice(0, f.anzahl)) baueAus(k, e)
      break
    case 'deck':
      spaeter.push(f)
      break
    case 'kampf':
      l.spur!.kampf = f.gruppe
      break
    case 'chance': {
      const gut = wuerfel(l, 'orte') * 100 < f.prozent
      return folgen(l, gut ? f.dann : f.sonst, spaeter, e) && gut
    }
  }
  return true
}

function folgen(l: Lauf, liste: Folge[], spaeter: DeckFolge[], e: Ereignis[]): boolean {
  return liste.map((f) => folge(l, f, spaeter, e)).every(Boolean)
}

function option(l: Lauf, nr: number, e: Ereignis[]): void {
  const m = spur(l.spur!.id).wahl[nr]!
  const spaeter: DeckFolge[] = []
  const gut = folgen(l, m.folgen, spaeter, e)
  // Die Wahl kommt zuletzt, damit sie das fertige Deck zeigt.
  if (spaeter.length > 1) throw new Error('Nur eine Folge «deck» je Möglichkeit')
  for (const f of spaeter) oeffneWahl(l, f.tat, f.anzahl, false)
  l.spur!.ergebnis = gut ? m.danach : (m.danachSonst ?? m.danach)
}

// ---------- Orte betreten und verlassen ----------
function kaempfe(l: Lauf, b: Begegnung, e: Ereignis[]): void {
  l.phase = 'kampf'
  starteKampf(l, b.gruppe, e, b.attribute)
}

function betrete(l: Lauf, ort: Ortsart, e: Ereignis[]): void {
  switch (ort) {
    case 'kampf':
      return kaempfe(l, waehleBegegnung(l, 'normal'), e)
    case 'hart':
      return kaempfe(l, waehleBegegnung(l, 'hart'), e)
    case 'boss':
      return kaempfe(l, { gruppe: l.weg.boss, attribute: [] }, e)
    case 'rast':
      l.rast = { getan: false }
      break
    case 'stand':
      l.stand = { waren: baueStand(l), entfernt: false }
      break
    case 'kiste': {
      const id = ziehRelikt(l, 'orte')
      if (id === null) bucheKnochen(l, RELIKT_ERSATZ, e)
      else sieheRelikt(l, id)
      l.kiste = { relikt: id }
      break
    }
    case 'spur': {
      const { ort: was } = gewichtet(l, 'orte', SPUR_ORTE)
      if (was !== 'spur') return betrete(l, was, e)
      const passend = Object.values(SPUREN).filter((s) => s.akte.includes(l.akt) && s.hund !== l.held)
      if (passend.length === 0) return betrete(l, 'kampf', e)
      const { id } = waehleAus(l, 'orte', reihum(passend, l.gesehen.spuren))
      merke(l.gesehen.spuren, id)
      l.spur = { id, ergebnis: null }
      break
    }
  }
  l.phase = ort
}

function naechsteKnoten(l: Lauf): Knoten[] {
  const hier = l.weg.knoten.find((k) => k.reihe === l.reihe && k.spalte === l.spalte)
  return l.weg.knoten.filter(
    (k) => k.reihe === l.reihe + 1 && (l.reihe === 0 || hier?.nach.includes(k.spalte)),
  )
}

function gehe(l: Lauf, reihe: number, spalte: number, e: Ereignis[]): void {
  const ziel = naechsteKnoten(l).find((k) => k.reihe === reihe && k.spalte === spalte)!
  l.reihe = reihe
  l.spalte = spalte
  l.zaehler.reihen++
  e.push({ art: 'gegangen', reihe, spalte, ort: ziel.art })
  betrete(l, ziel.art, e)
}

/** Kennung des Gebiets, auch der gewohnten, die nicht im Lauf stehen */
export const gebietVon = (l: Lauf): string =>
  l.gebiet ?? Object.values(GEBIETE).find((g) => g.akt === l.akt && !g.haken)!.id

/** Endlos: irgendein Gebiet aus allen Akten, nur nicht das eben verlassene */
function naechstesGebiet(l: Lauf): void {
  const hier = gebietVon(l)
  const ziel = waehleAus(
    l,
    'weg',
    Object.values(GEBIETE).filter((g) => g.id !== hier),
  )
  l.akt = ziel.akt
  // Die gewohnten Gebiete stehen nie im Lauf.
  if (ziel.haken) l.gebiet = ziel.id
  else delete l.gebiet
}

function naechsterAkt(l: Lauf, e: Ereignis[]): void {
  if (l.endlos === undefined) l.akt++
  else {
    l.endlos++
    naechstesGebiet(l)
  }
  l.reihe = 0
  l.spalte = 0
  l.zaehler.kaempfeImAkt = 0
  l.gesehen.gruppen = []
  l.weg = baueWeg(l)
  e.push({ art: 'aktBeginn', akt: aktNummer(l) })
}

function weiter(l: Lauf, e: Ereignis[]): void {
  if (l.wahl) {
    l.wahl = null
    return
  }
  const kampf = l.spur?.kampf
  const boss = l.lohn?.boss ?? false
  l.lohn = l.stand = l.kiste = l.spur = l.rast = null
  l.phase = 'weg'
  if (boss) naechsterAkt(l, e)
  // Die Spur nennt, wovon sie erzählt; wer kommt, muss auch zu dieser Reihe passen.
  if (kampf !== undefined) kaempfe(l, waehleBegegnung(l, gruppe(kampf).art, kampf), e)
}

// ---------- Leckerli ----------
/** Ausserhalb des Kampfs wirken nur Leckerli, die heilen. */
function essbar(id: string): boolean {
  const d = leckerli(id)
  return !!d.ueberall && d.tu.every((b) => b.t === 'heilen')
}

function erlaubtLeckerli(l: Lauf): Befehl[] {
  return l.leckerli.flatMap((id, platz): Befehl[] => {
    if (id === null) return []
    const weg: Befehl = { art: 'leckerliWeg', platz }
    return essbar(id) && l.kraft < l.maxKraft ? [{ art: 'leckerli', platz }, weg] : [weg]
  })
}

function iss(l: Lauf, platz: number, e: Ereignis[]): void {
  const d = leckerli(l.leckerli[platz]!)
  l.leckerli[platz] = null
  for (const b of d.tu) if (b.t === 'heilen') heile(l, b.wert.n, e)
}

// ---------- Eingang ----------
function erlaubtHier(l: Lauf): Befehl[] {
  if (l.wahl) return [...wahlBeispiele(l.wahl), ...(l.wahl.abbrechbar ? [{ art: 'weiter' } as const] : [])]
  switch (l.phase) {
    case 'weg':
      return naechsteKnoten(l).map(({ reihe, spalte }) => ({ art: 'gehe', reihe, spalte }))
    case 'lohn':
      return erlaubtLohn(l)
    case 'stand':
      return erlaubtStand(l)
    case 'spur':
      return erlaubtSpur(l)
    case 'kiste':
      return [...(l.kiste!.relikt ? [{ art: 'nimm', was: '0' } as const] : []), { art: 'weiter' }]
    case 'rast': {
      const b: Befehl[] = []
      if (!l.rast!.getan) {
        if (reliktRegel(l, 'keinSchlafen') === 0) b.push({ art: 'rast', tat: 'schlafen' })
        if (reliktRegel(l, 'keinUeben') === 0 && passende(l, 'ausbauen').length > 0)
          b.push({ art: 'rast', tat: 'ueben' })
      }
      return [...b, { art: 'weiter' }]
    }
    default:
      return []
  }
}

export function erlaubtOrt(l: Lauf): Befehl[] {
  if (l.phase === 'sieg' || l.phase === 'niederlage' || l.phase === 'kampf') return []
  return [...erlaubtHier(l), ...erlaubtLeckerli(l)]
}

/** Erlaubt ist genau, was erlaubtOrt nennt; nur Wahlen mit mehreren Karten dürfen anders zusammengesetzt sein. */
function istErlaubt(l: Lauf, b: Befehl): boolean {
  if (b.art === 'waehle') return l.wahl !== null && gueltigeWahl(l.wahl, b.nrn)
  const felder = b as Record<string, unknown>
  return erlaubtOrt(l).some((x) => Object.entries(x).every(([feld, wert]) => felder[feld] === wert))
}

/** false: unerlaubt, nichts ist verändert */
export function befehlOrt(l: Lauf, b: Befehl, e: Ereignis[]): boolean {
  if (!istErlaubt(l, b)) return false
  switch (b.art) {
    case 'gehe':
      gehe(l, b.reihe, b.spalte, e)
      break
    case 'nimm':
      nimm(l, b.was, e)
      break
    case 'kaufe':
      kaufe(l, b.was, e)
      break
    case 'waehle':
      waehle(l, b.nrn, e)
      break
    case 'option':
      option(l, b.nr, e)
      break
    case 'rast':
      if (b.tat === 'ueben') oeffneWahl(l, 'ausbauen', 1, true)
      else {
        l.rast!.getan = true
        heile(l, Math.floor((l.maxKraft * schlafProzent(l)) / 100), e)
      }
      break
    case 'leckerli':
      iss(l, b.platz, e)
      break
    case 'leckerliWeg':
      l.leckerli[b.platz] = null
      break
    case 'weiter':
      weiter(l, e)
      break
    default:
      return false
  }
  return true
}
