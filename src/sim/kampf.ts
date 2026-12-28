// Ablauf des Kampfs: Beginn, Befehle, eigener Zug, Ende. Alle Funktionen verändern den übergebenen Lauf
// (Arbeitskopie aus lauf.ts), ausser wo «Kopie» steht.
import { attribut, gruppe, karte as karteDef, leckerli, maschine } from '../daten/index.ts'
import { pruefeAttribute } from './attribute.ts'
import { hallen } from './echo.ts'
import { gegnerzug, stelleAuf } from './gegner.ts'
import { zaehleGrubenHerunter } from './gruben.ts'
import { loeseAus } from './haken.ts'
import { istBall, wirktAufEins, zieltAufEins } from './kartenart.ts'
import { kopiere, kopiereKampf } from './kopie.ts'
import { type Lage, lebende, lebender, melde, neueLage } from './lage.ts'
import { nachSieg } from './lohn.ts'
import { angriffSchaden, hatZustand, regel, regelAus, standfest, wartetNoch } from './rechnen.ts'
import { nimmAus, saugeEin, verbrauche, wirfAb, ziehe } from './stapel.ts'
import { baueAb, nimmSchutz } from './treffer.ts'
import type { Befehl, Ereignis, Kampf, Karte, Lauf } from './typen.ts'
import { vollzieheWahl } from './wahl.ts'
import { fuehre, spieleKarte } from './wirkung.ts'
import { mische } from './zufall.ts'

const PUSTE = 3
const KARTEN_JE_ZUG = 5
/** Danach endet der Zug: Karten, die sich gegenseitig ziehen und Puste geben, liefen sonst ewig. */
const KARTEN_OBERGRENZE = 60

// ---------- Beginn und Ende ----------
/** `attribute`: je Maschine der Gruppe eine Liste von ids aus ATTRIBUTE; ohne sie hat keine eines. Wirft, wenn eine
 * Maschine zu viele oder zweimal dasselbe hätte: Ein so gespeicherter Lauf liesse sich nicht mehr laden. */
export function starteKampf(l: Lauf, id: string, e: Ereignis[], attribute: string[][] = []): void {
  const g = gruppe(id)
  attribute.forEach(pruefeAttribute)
  const karten = mische(
    l,
    'kampf',
    l.deck.map((c): Karte => ({ nr: c.nr, id: c.id, plus: c.plus })),
  )
  const angeboren = (c: Karte) => karteDef(c.id, c.plus).angeboren ?? false
  const k: Kampf = {
    art: g.art,
    gruppe: id,
    runde: 0,
    puste: 0,
    schwung: 0,
    schutz: 0,
    zustaende: {},
    hand: [],
    zug: [...karten.filter((c) => !angeboren(c)), ...karten.filter(angeboren)],
    ablage: [],
    verbraucht: [],
    gegner: [],
    wahl: null,
    rest: [],
    gespieltImZug: 0,
    gespieltImKampf: 0,
    angriffeImKampf: 0,
    verbrauchtImKampf: 0,
    haken: {},
    naechsteNr: l.naechsteNr,
  }
  l.kampf = k
  l.phase = 'kampf'
  for (const r of l.relikte) if (r.stand > 0) r.stand = 0
  const x = neueLage(l, e)
  g.maschinen.forEach((m, i) => stelleAuf(x, m, g.versatz?.[i], attribute[i]))
  for (const geber of k.gegner)
    for (const a of geber.attribute ?? []) {
      const { schutz = 0 } = attribut(a).startAndere ?? {}
      for (const o of k.gegner) if (o !== geber) o.schutz += schutz
    }
  melde(x, { art: 'kampfBeginn', gruppe: id })
  loeseAus(x, 'kampfBeginn')
  zugBeginn(x)
  schluss(x)
}

/** Ist der Kampf entschieden, räumt das hier auf und übergibt. Bei einer Niederlage bleibt er für das Schlussbild stehen. */
function schluss(x: Lage): void {
  if (!x.ende || x.vorschau) return
  const { k, l } = x
  k.wahl = null
  k.rest = []
  if (x.ende === 'sieg') {
    x.ende = null
    loeseAus(x, 'kampfEnde')
    k.wahl = null
    k.rest = []
  }
  const sieg = x.ende !== 'niederlage'
  melde(x, { art: 'kampfEnde', sieg })
  if (sieg) return nachSieg(l, x.e ?? [])
  l.phase = 'niederlage'
  melde(x, { art: 'laufEnde', sieg: false })
}

// ---------- Eigener Zug ----------
function zugBeginn(x: Lage): void {
  if (x.ende) return
  const { k, l } = x
  k.runde++
  l.zaehler.zuege++
  k.gespieltImZug = 0
  for (const g of k.gegner) {
    g.schadenImZug = 0
    delete g.schadenJeKarte
  }
  melde(x, { art: 'zugBeginn', runde: k.runde })
  // Was der Kampfbeginn bringt, gilt für den ganzen ersten Zug.
  if (k.runde > 1) {
    if (regel(l, 'behaeltSchutz') <= 0) nimmSchutz(x, null, Math.min(k.schutz, standfest(l)))
    baueAb(x, null, 'zugBeginn', false)
  }
  const puste = Math.max(0, PUSTE + regel(l, 'pusteJeZug'))
  k.puste += puste
  melde(x, { art: 'puste', n: puste })
  ziehe(x, Math.max(0, KARTEN_JE_ZUG + regel(l, 'kartenJeZug')))
  // Vor den Haken: Eine Wahl, die sie öffnen, soll nur Karten zeigen, die danach noch da sind.
  for (const g of lebende(k)) saugeEin(x, g)
  zaehleGrubenHerunter(x)
  loeseAus(x, 'zugBeginn')
  hallen(x, Infinity)
  baueAb(x, null, 'zugBeginn', true)
}

function beendeZug(x: Lage): void {
  raeumeAuf(x)
  if (x.ende) return
  gegnerzug(x)
  x.automatisch = false
  zugBeginn(x)
}

/** Der eigene Teil des Zugendes, bevor die Maschinen handeln */
function raeumeAuf(x: Lage): void {
  const { k } = x
  x.automatisch = true
  melde(x, { art: 'zugEnde' })
  for (const g of k.gegner) delete g.schadenJeKarte
  loeseAus(x, 'zugEnde')
  for (const c of [...k.hand]) {
    const { zugEndeHand } = karteDef(c.id, c.plus)
    if (zugEndeHand) fuehre(x, { tu: zugEndeHand, plus: c.plus, ziel: null, schwung: null, stapel: 0 })
  }
  // Einzeln suchen: Haken beim Verbrauchen können Karten ziehen.
  for (let i = 0; i < KARTEN_OBERGRENZE && !x.ende; i++) {
    const c = k.hand.find((h) => karteDef(h.id, h.plus).fluechtig)
    if (!c) break
    nimmAus(k.hand, c.nr)
    verbrauche(x, c)
  }
  if (x.ende) return
  const hand = k.hand
  k.hand = hand.filter((c) => karteDef(c.id, c.plus).bleibt)
  for (const c of hand) if (!karteDef(c.id, c.plus).bleibt) wirfAb(x, c)
  baueAb(x, null, 'zugEnde')
  if (k.puste > 0) {
    melde(x, { art: 'puste', n: -k.puste })
    k.puste = 0
  }
}

// ---------- Befehle ----------

/** Für Bots: führt den Befehl auf einer Kopie ohne Ereignisse aus. null: unerlaubt */
export function probiere(l: Lauf, b: Befehl): Lauf | null {
  const neu = kopiere(l)
  return befehlKampf(neu, b, null) ? neu : null
}

/** false: unerlaubt, nichts ist verändert. Ohne Liste entstehen keine Ereignisse. */
export function befehlKampf(l: Lauf, b: Befehl, e: Ereignis[] | null): boolean {
  if (l.phase !== 'kampf' || !l.kampf) return false
  const x = neueLage(l, e)
  const { k } = x
  if (b.art === 'waehle' ? !waehle(x, b.nrn) : k.wahl !== null || !handle(x, b)) return false
  if (!x.ende && !k.wahl && k.gespieltImZug >= KARTEN_OBERGRENZE) {
    melde(x, { art: 'zugObergrenze' })
    beendeZug(x)
  }
  schluss(x)
  return true
}

function handle(x: Lage, b: Befehl): boolean {
  const { k, l } = x
  switch (b.art) {
    case 'spiele': {
      const c = k.hand.find((h) => h.nr === b.nr)
      if (!c) return false
      const kosten = kostenVon(l, c)
      if (kosten === null || kosten > k.puste) return false
      const ziel = zielFuer(k, brauchtZiel(c), b.ziel)
      if (ziel === undefined) return false
      spieleKarte(x, c, kosten, ziel)
      return true
    }
    case 'leckerli': {
      const id = l.leckerli[b.platz]
      if (!id) return false
      const { tu } = leckerli(id)
      const ziel = zielFuer(k, wirktAufEins(tu), b.ziel)
      if (ziel === undefined) return false
      l.leckerli[b.platz] = null
      for (const g of k.gegner) delete g.schadenJeKarte
      fuehre(x, { tu, plus: false, ziel, schwung: null, stapel: 0 })
      return true
    }
    case 'leckerliWeg':
      if (!l.leckerli[b.platz]) return false
      l.leckerli[b.platz] = null
      return true
    case 'zugEnde':
      beendeZug(x)
      return true
    default:
      return false
  }
}

/** Nummer des Ziels, null ohne Ziel, undefined: unerlaubt. Steht nur eine Maschine, muss man sie nicht nennen. */
function zielFuer(k: Kampf, noetig: boolean, ziel: number | undefined): number | null | undefined {
  if (!noetig) return null
  if (ziel !== undefined) return lebender(k, ziel)?.nr
  const alle = lebende(k)
  return alle.length === 1 ? alle[0]?.nr : undefined
}

function waehle(x: Lage, nrn: number[]): boolean {
  const { k } = x
  const w = k.wahl
  if (!w || nrn.length !== w.anzahl || new Set(nrn).size !== nrn.length) return false
  if (!nrn.every((nr) => w.nrn.includes(nr))) return false
  const rest = k.rest
  k.wahl = null
  k.rest = []
  vollzieheWahl(x, w, nrn)
  // Öffnet sich dabei eine neue Wahl, hängen sich die übrigen Aufträge von selbst wieder hinten an.
  for (const a of rest) fuehre(x, a)
  return true
}

export function erlaubtKampf(l: Lauf): Befehl[] {
  const k = l.kampf
  if (!k || l.phase !== 'kampf') return []
  if (k.wahl) {
    const { nrn, anzahl } = k.wahl
    return nrn.map((_, i) => ({
      art: 'waehle',
      nrn: Array.from({ length: anzahl }, (_, j) => nrn[(i + j) % nrn.length] as number),
    }))
  }
  const alle = lebende(k)
  const liste: Befehl[] = []
  for (const c of k.hand) {
    const kosten = kostenVon(l, c)
    if (kosten === null || kosten > k.puste) continue
    if (brauchtZiel(c)) for (const g of alle) liste.push({ art: 'spiele', nr: c.nr, ziel: g.nr })
    else liste.push({ art: 'spiele', nr: c.nr })
  }
  l.leckerli.forEach((id, platz) => {
    if (!id) return
    if (wirktAufEins(leckerli(id).tu))
      for (const g of alle) liste.push({ art: 'leckerli', platz, ziel: g.nr })
    else liste.push({ art: 'leckerli', platz })
    liste.push({ art: 'leckerliWeg', platz })
  })
  liste.push({ art: 'zugEnde' })
  return liste
}

// ---------- Auskunft ----------
/** Kosten jetzt, mit Rabatt und Eisfach; null: unspielbar */
export function kostenVon(l: Lauf, c: Karte): number | null {
  const def = karteDef(c.id, c.plus)
  if (def.kosten === null) return null
  if (c.kostenJetzt !== undefined) return c.kostenJetzt
  const rabatt = (def.ruf ? regel(l, 'rufRabatt') : 0) + (istBall(def) ? regel(l, 'ballRabatt') : 0)
  const kosten = Math.max(0, def.kosten - rabatt)
  if (!l.kampf || l.kampf.gespieltImZug > 0) return kosten
  let teurer = 0
  for (const g of lebende(l.kampf)) teurer += regelAus(g.zustaende, 'ersteKarteTeurer')
  return kosten + teurer
}

export interface AbsichtSchaden {
  /** Erster Treffer */
  schaden: number
  mal: number
  /** Nur wenn sie sich unterscheiden: jeder Treffer einzeln (Raureif) */
  treffer?: number[]
}

/** Zugende samt Gegnerzug auf einer Kopie, ohne Zufall und ohne Folgen */
function rechneZugende(l: Lauf, e: Ereignis[] | null, dazu = 0): NonNullable<Lage['voraus']> {
  const voraus: NonNullable<Lage['voraus']> = new Map()
  const x: Lage = { ...neueLage(kopiereKampf(l), e), vorschau: true, voraus }
  x.k.wahl = null
  x.k.rest = []
  x.k.schutz += dazu
  raeumeAuf(x)
  if (!x.ende) gegnerzug(x)
  return voraus
}

/** Was das Zugende kostet, wenn der Zug jetzt endet und der Held noch `dazu` Schutz bekäme: Verlust nach Erholung, auch
 * durch Karten auf der Hand. Was vom Zufall abhängt, zählt nicht mit. */
export function kommtDurch(l: Lauf, dazu = 0): { verlust: number; schlaeftEin: boolean } {
  if (!l.kampf) return { verlust: 0, schlaeftEin: false }
  const e: Ereignis[] = []
  rechneZugende(l, e, dazu)
  let kraft = l.kraft
  let aufgestanden = false
  for (const [i, x] of e.entries()) {
    if (x.art === 'heilen' && x.wer === 'held') kraft += x.n
    if (x.art === 'aufgestanden') {
      kraft = x.kraft
      aufgestanden = true
    }
    if (x.art !== 'schaden' || x.wer !== 'held') continue
    kraft -= x.kraft
    if (kraft <= 0 && e[i + 1]?.art !== 'aufgestanden') return { verlust: l.kraft, schlaeftEin: true }
  }
  return { verlust: aufgestanden ? l.kraft : Math.max(0, l.kraft - kraft), schlaeftEin: false }
}

/** Schaden je Treffer für jede stehende Maschine, null ohne Angriff: was geschähe, wenn der Zug jetzt endete. Dafür läuft
 * das Zugende samt Gegnerzug auf einer Kopie ab, also zählt auch, was Maschinen weiter links vorher tun. Was von
 * verdeckten Karten oder vom Zufall abhängt, bleibt offen. Wer alle Zahlen braucht, ruft das hier einmal auf statt absichtSchaden je Maschine. */
export function absichten(l: Lauf): Map<number, AbsichtSchaden | null> {
  const ergebnis = new Map<number, AbsichtSchaden | null>()
  if (!l.kampf) return ergebnis
  const angriffe = lebende(l.kampf).map((g) => ({
    g,
    // Eingefrorene lassen die angezeigte Handlung aus, Träge tun noch nichts.
    b:
      hatZustand(g, 'eingefroren') || wartetNoch(l.kampf, g)
        ? undefined
        : maschine(g.id).zuege[g.absicht.zug]?.tu.find((b) => b.t === 'angriff'),
  }))
  let voraus: Lage['voraus'] = null
  if (angriffe.some((a) => a.b)) voraus = rechneZugende(l, null)
  for (const { g, b } of angriffe) {
    if (!b) {
      ergebnis.set(g.nr, null)
      continue
    }
    const voll = b.mal ?? 1
    const kommt = voraus?.get(g.nr)
    const treffer = kommt?.zug === g.absicht.zug ? kommt.treffer.slice(0, voll) : []
    // Fällt sie mitten im Angriff an Struppig aus, kommen die übrigen Treffer nicht mehr.
    const mal = kommt?.faellt && treffer.length > 0 ? treffer.length : voll
    // Käme die Maschine gar nicht mehr dazu, gilt, was sie jetzt anrichten würde.
    const schaden = treffer[0] ?? angriffSchaden(l, g, b)
    const verschieden = treffer.some((n) => n !== schaden)
    ergebnis.set(g.nr, { schaden, mal, ...(verschieden ? { treffer } : {}) })
  }
  return ergebnis
}

/** Fertig gerechneter Schaden der angezeigten Absicht oder null, wenn kein Angriff */
export function absichtSchaden(l: Lauf, gegner: number): AbsichtSchaden | null {
  return absichten(l).get(gegner) ?? null
}

export function brauchtZiel(c: Karte): boolean {
  return zieltAufEins(karteDef(c.id, c.plus))
}

/** Kommender Verlust je Maschine, die jetzt steht (0: keiner), und der Schutz, den der Held dazubekommt. */
export interface Vorschau {
  gegner: { nr: number; kraft: number; schutz: number; ko: boolean }[]
  schutz: number
}

/** Kommender Verlust ohne Zufall: gerechnet, nicht ausgeführt. Zufällige Ziele zählen nicht mit, ausser es steht nur
 * eine Maschine. Gerechnet wird mit denselben Regeln auf einer Kopie; die Kosten spielen keine Rolle. */
export function vorschau(l: Lauf, nr: number, ziel?: number): Vorschau {
  const vorher = l.kampf ? lebende(l.kampf) : []
  const neu = kopiere(l)
  const c = neu.kampf?.hand.find((h) => h.nr === nr)
  if (neu.kampf && c && !neu.kampf.wahl && karteDef(c.id, c.plus).kosten !== null) {
    const x = { ...neueLage(neu, null), vorschau: true }
    spieleKarte(x, c, 0, zielFuer(x.k, brauchtZiel(c), ziel) ?? null)
  }
  const nachher = neu.kampf?.gegner ?? []
  return {
    gegner: vorher.map((g) => {
      const n = nachher.find((o) => o.nr === g.nr)
      const kraft = n?.kraft ?? 0
      return {
        nr: g.nr,
        kraft: Math.max(0, g.kraft - kraft),
        schutz: Math.max(0, g.schutz - (n?.schutz ?? 0)),
        ko: kraft <= 0,
      }
    }),
    schutz: Math.max(0, (neu.kampf?.schutz ?? 0) - (l.kampf?.schutz ?? 0)),
  }
}
