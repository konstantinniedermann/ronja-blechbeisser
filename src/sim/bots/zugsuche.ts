// Durchsucht einen Zug: Strahlsuche über Reihenfolgen, jede Stellung bewertet nach dem gezeigten Gegnerzug.
// Der Bot kennt nur, was auf dem Bildschirm steht. Darum rechnet er nie mit dem echten Lauf, sondern mit einer
// verdeckten Kopie: Nachziehstapel ohne Gesichter, Zufall neu gesetzt. Gezogene Karten sind darin unbekannt.
import { karte, maschine } from '../../daten/index.ts'
import { erlaubtKampf, probiere } from '../kampf.ts'
import { lebende } from '../lage.ts'
import { hatZustand, maschinenSchaden, regel, regelAus } from '../rechnen.ts'
import type { Befehl, Gegner, Kampf, Karte, Lauf, MaschinenBaustein, Muster } from '../typen.ts'
import { hundelage } from './hundelage.ts'
import { type Deckbild, deckbild, grundwert } from './wert.ts'

const BREITE = 14
const TIEFE = 14
/** Unspielbar und ohne Wirkung: steht für «eine Karte, die ich noch nicht kenne» */
const UNBEKANNT = 'schraube'

// ---------- Was man sieht ----------
/** Kopie ohne alles Verborgene. Zwei Läufe, die gleich aussehen, ergeben dieselbe Kopie. */
export function verdecke(l: Lauf): Lauf {
  const k = l.kampf!
  // Wer aus dem Nachziehstapel wählen darf, sieht hinein, aber nicht in welcher Reihenfolge.
  const offen = k.wahl?.aus === 'zug'
  const stoert = (c: Karte) => {
    const d = karte(c.id, c.plus)
    return d.beimZiehen || d.zugEndeHand ? 0 : 1
  }
  const zug = [...k.zug]
    // Ölflecke zählen mit, wo immer sie liegen. Sie bleiben kenntlich und kommen zuletzt.
    .sort((a, b) => stoert(a) - stoert(b) || a.nr - b.nr)
    .map((c) => (offen || !stoert(c) ? c : { nr: c.nr, id: UNBEKANNT, plus: false }))
  return {
    ...l,
    seed: '',
    zufall: { weg: 1, kampf: 1, lohn: 1, orte: 1 },
    // Braucht der Kampf nicht, macht nur das Kopieren langsamer
    deck: [],
    frei: [],
    gesehen: { gruppen: [], spuren: [], relikte: [] },
    kampf: { ...k, zug },
  }
}

/** Kennung einer Stellung, unabhängig von der Reihenfolge der Handkarten */
function kennung(l: Lauf): string {
  const k = l.kampf
  if (!k || l.phase !== 'kampf') return `${l.phase}${l.kraft}`
  const hand = k.hand
    .map((c) => `${c.id}${c.plus ? '+' : ''}${c.kostenJetzt ?? ''}${c.fund ? 'f' : ''}`)
    .sort()
  const gegner = k.gegner.map(
    (g) =>
      `${g.nr}:${g.kraft}:${g.schutz}:${g.absicht.zug}:${JSON.stringify(g.zustaende)}${g.schwelle ?? ''}`,
  )
  return [
    [l.kraft, k.schutz, k.puste, k.schwung, k.zug.length, k.ablage.length, k.runde, k.wahl?.tat ?? ''],
    hand,
    gegner,
    [JSON.stringify(k.zustaende), l.leckerli],
    // Bei Bällen, Echos und Vergrabenem zählt die Reihenfolge.
    JSON.stringify([k.baelle, k.echos, k.gruben]),
  ].join('|')
}

// ---------- Maschinen einschätzen ----------
/** `frostWeg`: So viel Frost zählt nicht mit. */
function schadenVon(l: Lauf, g: Gegner, tu: MaschinenBaustein[], oel: number, frostWeg = 0): number {
  const mehr = regelAus(g.zustaende, 'schadenPlus') + frostWeg
  const nass = g.zustaende.nass ? regel(l, 'nassDaempft') : 0
  const roh = (b: Extract<MaschinenBaustein, { t: 'angriff' }>) =>
    maschinenSchaden(l, g.id, b.schaden + (b.je ? b.je.schaden * oel : 0), g.attribute)
  let s = 0
  for (const b of tu) {
    if (b.t === 'angriff')
      s +=
        // Frost und Nass machen einen Treffer schwächer, nie zu Gewinn.
        Math.max(0, roh(b) + mehr - nass) * Math.max(1, b.mal ?? 1)
    else if (b.t === 'ruf') s += 5 * b.anzahl
    else if (b.t === 'karte') s += 1.5 * b.anzahl
    else if (b.t === 'einsaugen') s += 3
    else if (b.t === 'zustand' && b.n > 0)
      s += b.z === 'biss' ? 1.5 * b.n : b.ziel === 'selbst' ? 0 : 1.5 * b.n
  }
  return s
}

const VORAUS = 3
/** Üblicher Schaden je Runde. Feste Abfolgen hat ein Spieler nach ein paar Kämpfen im Kopf, bei gewürfelten zählt das Mittel. */
function gefahr(l: Lauf, g: Gegner, oel: number): { bald: number; mittel: number } {
  const def = maschine(g.id)
  // Mit dem Einfrieren ist der Frost weg, auf Dauer zählt er hier nicht. Was er in den nächsten Runden bringt, steht in hundelage.ts.
  const taut = g.zustaende.frost ?? 0
  const m: Muster = def.phasen?.[g.phase - 1]?.muster ?? def.muster
  if (m.art === 'wahl') {
    let summe = 0
    let gewicht = 0
    for (const z of m.zuege) {
      summe += z.gewicht * schadenVon(l, g, def.zuege[z.zug]!.tu, oel, taut)
      gewicht += z.gewicht
    }
    return { bald: summe / gewicht, mittel: summe / gewicht }
  }
  let bald = 0
  let summe = 0
  let stelle = g.stelle
  for (let i = 0; i < VORAUS; i++) {
    const s = schadenVon(l, g, def.zuege[m.zuege[stelle] ?? '']?.tu ?? [], oel, i === 0 ? 0 : taut)
    if (i === 0) bald = s
    summe += s
    stelle = stelle + 1 < m.zuege.length ? stelle + 1 : (m.ab ?? 0)
  }
  return { bald, mittel: summe / VORAUS }
}

// ---------- Bewerten ----------
interface Umfeld {
  bild: Deckbild
  /** Schaden je Runde, mit dem der Bot rechnet */
  schlag: number
  /** Chance, nächste Runde eine Pirouette zu ziehen */
  drehChance: number
  verdeckt: Set<number>
  /** Wert einer unbekannten Karte, gemittelt über das, was noch im Stapel liegt */
  jeUnbekannte: number
  leckerliPreis: number
  leckerliZahl: number
}

/** So viel vom kommenden Schaden kommt trotz Schutz durch. */
const DURCH = 0.45

function kraftNutzen(l: Lauf, boss: boolean): number {
  const anteil = l.kraft / l.maxKraft
  // Nach dem Boss kommt volle Kraft. Bis dahin zählt sie trotzdem: Wer wenig hat, verliert den Kampf.
  let n = l.kraft * (boss ? 0.7 : 1)
  if (anteil < 0.35) n -= (0.35 - anteil) * l.maxKraft * 0.9
  return n
}

const zahlLeckerli = (l: Lauf) => l.leckerli.filter((x) => x !== null).length

/** Wert der Stellung zu Beginn der nächsten Runde (`l` nach «Zug beenden») */
function bewerteLage(l: Lauf, u: Umfeld, boss: boolean): number {
  if (l.phase === 'niederlage') return -2000 - (l.kampf ? offeneKraft(l.kampf) : 0)
  const preis = (u.leckerliZahl - zahlLeckerli(l)) * u.leckerliPreis
  const jetzt = kraftNutzen(l, boss) - preis
  const k = l.kampf
  if (l.phase !== 'kampf' || !k) return jetzt
  // Ab hier: was der Rest des Kampfs voraussichtlich kostet (negativ) und was ihn billiger macht
  let w = 0

  let oel = 0
  for (const stapel of [k.hand, k.zug, k.ablage]) for (const c of stapel) if (c.id === 'oelfleck') oel++
  const alle = lebende(k).map((g) => ({
    g,
    ...gefahr(l, g, oel),
    zaeh: g.kraft + (regelAus(g.zustaende, 'behaeltSchutz') ? g.schutz : g.schutz * 0.5),
  }))
  // Zuerst fällt, was für wenig Schaden viel Gefahr wegnimmt.
  alle.sort((a, b) => a.zaeh / (a.mittel + 0.5) - b.zaeh / (b.mittel + 0.5))
  let bis = 0
  let kommt = 0
  let bald = 0
  let summe = 0
  for (const a of alle) {
    bis += a.zaeh
    kommt += a.mittel * (0.5 + bis / u.schlag)
    // Eingefroren lässt sie die nächste Handlung aus.
    if (!hatZustand(a.g, 'eingefroren')) bald += a.bald * (a.g.zustaende.matt ? 0.75 : 1)
    summe += a.mittel
  }
  const runden = Math.min(8, bis / u.schlag)
  const jeSchaden = Math.max(0.25, (DURCH * summe) / u.schlag)
  w -= DURCH * kommt

  for (const { g, mittel } of alle) {
    if (g.zustaende.matt) w += Math.min(g.zustaende.matt, runden + 1) * 0.25 * mittel * 0.6
    if (g.zustaende.markiert)
      w += Math.min(g.zustaende.markiert, runden) * 0.5 * (u.schlag / alle.length) * 0.6 * jeSchaden
    if (g.zustaende.struppig) w -= 1.5 * g.zustaende.struppig
  }

  const z = k.zustaende
  if (z.biss) w += z.biss * runden * 2.5 * jeSchaden
  if (z.flink) w += z.flink * runden * 0.9
  if (z.struppig) w += z.struppig * runden * 1.5 * alle.length * jeSchaden
  if (z.matt) w -= Math.min(z.matt, runden) * 0.25 * u.schlag * jeSchaden
  if (z.markiert) w -= 0.5 * bald * DURCH * Math.min(2, z.markiert)
  if (z.zerzaust) w -= 1.5 * Math.min(3, z.zerzaust)
  if (z.erholung) w += ((z.erholung * (z.erholung + 1)) / 2) * 0.7
  if (z.blech) w += 1.5 * z.blech
  if (z.decke) w += (1.2 + 0.08 * k.schutz) * Math.min(3, z.decke)
  if (z.taeuschung) w += 1.5 * Math.min(2, z.taeuschung)
  if (z.doppelt) w += 5 * z.doppelt
  // Talente: was sie in den übrigen Runden bringen
  if (z.leitwoelfin) {
    let rest = 0
    for (const stapel of [k.hand, k.ablage])
      for (const c of stapel) if (karte(c.id, c.plus).verbraucht) rest++
    rest += Math.max(0, u.bild.verbrauchte - rest - k.verbraucht.length)
    w += z.leitwoelfin * 0.8 * Math.min(rest, runden * 1.5)
  }
  if (z.dauerdreher) w += Math.min(1, u.drehChance) * runden * 3 * 1.2 * jeSchaden * alle.length
  if (z.nichtZuBremsen) w += z.nichtZuBremsen * runden * 0.6 * (5 + 2)
  const zug = (z.zugluft ?? 0) + 1.33 * (z.zugluftPlus ?? 0)
  if (zug) w += zug * 4 * runden * alle.length * jeSchaden
  if (z.kuschelkoenigin) w += (z.kuschelkoenigin + 2) * runden * 0.55

  // Nahe an der Obergrenze geht der Schwung der nächsten Karten verloren.
  const schwung = Math.min(k.schwung, 7) + 0.3 * Math.max(0, k.schwung - 7)
  w += schwung * (0.1 + Math.min(1, u.drehChance) * 2 * Math.min(2, alle.length) * jeSchaden * 0.8)
  if (k.schwung >= 5) w += 0.4
  // Schutz, der liegen blieb, fängt die nächste Runde ab.
  w += Math.min(k.schutz, bald) * 0.6 + Math.max(0, k.schutz - bald) * (z.decke ? 0.2 : 0.05)
  w += Math.max(0, k.puste - 3) * 2.5 + Math.max(0, k.hand.length - 5) * 2
  if (l.held !== 'ronja') w += hundelage(l, u.bild, { gegner: alle, runden, jeSchaden, bald })
  // Auch wer nichts mehr abbekommt, muss den Kampf irgendwann gewinnen.
  const zaudern = LANG_JE_RUNDE * Math.max(0, k.runde - LANG_AB) ** 2 * (bis / u.schlag)
  return jetzt - restverlust(-w) - 0.3 * runden - zaudern
}

/** Ab dieser Runde drängt der Bot auf das Ende, jede Runde etwas mehr. */
const LANG_AB = 20
const LANG_JE_RUNDE = 0.05

/** Kein Vorteil ist mehr wert als das Ende des Kampfs: Der erwartete Verlust nähert sich der Null, erreicht sie aber nie. */
const GLATT = 6
const restverlust = (n: number) => (n > GLATT ? n : GLATT * Math.exp(n / GLATT - 1))
const offeneKraft = (k: Kampf) => lebende(k).reduce((s, g) => s + g.kraft, 0)

/** Unbekannte Karten auf der Hand sind etwas wert, soweit die Puste noch reicht. */
function unbekannteWert(l: Lauf, u: Umfeld): number {
  const k = l.kampf
  if (!k || l.phase !== 'kampf') return 0
  let n = 0
  for (const c of k.hand) if (u.verdeckt.has(c.nr)) n++
  if (n === 0) return 0
  const spielbar = Math.min(n * 0.75, k.puste + 0.2 * n)
  return spielbar * u.jeUnbekannte + 0.2 * n
}

// ---------- Suchen ----------
interface Ast {
  l: Lauf
  wert: number
  vor: Ast | null
  b: Befehl | null
}

/** Gleiche Karten nur einmal, Weggeworfenes nie */
function zuege(l: Lauf): Befehl[] {
  const k = l.kampf!
  if (k.wahl) {
    const { wahl } = k
    // Was unbekannt ist, braucht man nicht mehrmals zu wählen.
    const gesehen = new Set<string>()
    const woher = { hand: k.hand, ablage: k.ablage, zug: k.zug }[wahl.aus]
    return erlaubtKampf(l).filter((b) => {
      const c = woher.find((x) => b.art === 'waehle' && x.nr === b.nrn[0])
      const s = `${c?.id}${c?.plus}`
      return wahl.anzahl > 1 || (!gesehen.has(s) && gesehen.add(s))
    })
  }
  const gesehen = new Set<string>()
  return erlaubtKampf(l).filter((b) => {
    if (b.art === 'zugEnde' || b.art === 'leckerliWeg') return false
    if (b.art !== 'spiele') return true
    const c = k.hand.find((h) => h.nr === b.nr)!
    const s = `${c.id}${c.plus}${c.kostenJetzt ?? ''}:${b.ziel ?? ''}`
    return !gesehen.has(s) && !!gesehen.add(s)
  })
}

function umfeld(l: Lauf): Umfeld {
  const k = l.kampf!
  const bild = deckbild(l)
  let summe = 0
  for (const c of k.zug) summe += Math.max(0, 4.5 + grundwert(c.id, c.plus, bild) * 0.5)
  const kampfart = { normal: 7, hart: 4, boss: l.akt === 3 ? 0.3 : 1.5 }[k.art]
  const voll = !l.leckerli.includes(null)
  return {
    bild,
    schlag: Math.max(8, bild.schaden * 0.95 + 2),
    drehChance: (bild.pirouetten * 5) / Math.max(5, bild.groesse),
    verdeckt: new Set(k.wahl?.aus === 'zug' ? [] : k.zug.map((c) => c.nr)),
    jeUnbekannte: 0.45 * Math.min(8, k.zug.length > 0 ? summe / k.zug.length : 4.5),
    leckerliPreis: kampfart * (voll ? 0.6 : 1),
    leckerliZahl: zahlLeckerli(l),
  }
}

/** Beste Befehlsfolge für den Rest des Zugs, bis dahin, wo Neues sichtbar wird. */
export function suche(echt: Lauf): { befehle: Befehl[]; danach: string[] } {
  const u = umfeld(echt)
  const wurzel: Ast = { l: verdecke(echt), wert: -Infinity, vor: null, b: null }
  const boss = echt.kampf!.art === 'boss'
  const bewerte = (l: Lauf, sonst: number): number => {
    if (l.phase !== 'kampf') return bewerteLage(l, u, boss)
    if (l.kampf!.wahl) return sonst
    const danach = probiere(l, { art: 'zugEnde' })
    return danach ? bewerteLage(danach, u, boss) + unbekannteWert(l, u) : sonst
  }
  wurzel.wert = bewerte(wurzel.l, -Infinity)
  let bester = wurzel
  let strahl = [wurzel]
  const gesehen = new Set([kennung(wurzel.l)])
  for (let t = 0; t < TIEFE && strahl.length > 0; t++) {
    const neue: Ast[] = []
    for (const ast of strahl) {
      if (ast.l.phase !== 'kampf') continue
      for (const b of zuege(ast.l)) {
        const l = probiere(ast.l, b)
        if (!l) continue
        const s = kennung(l)
        if (gesehen.has(s)) continue
        gesehen.add(s)
        const neu: Ast = { l, wert: bewerte(l, ast.wert), vor: ast, b }
        neue.push(neu)
        // Mitten in einer Wahl kann man nicht aufhören.
        if ((!l.kampf?.wahl || l.phase !== 'kampf') && neu.wert > bester.wert + 1e-9) bester = neu
      }
    }
    // Übrige Puste ist noch eine Möglichkeit, am Zugende nicht mehr.
    const rang = (a: Ast) => a.wert + (a.l.kampf?.puste ?? 0)
    neue.sort((a, b) => rang(b) - rang(a))
    strahl = neue.slice(0, BREITE)
  }
  // Steht eine Wahl offen, muss sie jetzt beantwortet werden.
  if (bester === wurzel && wurzel.l.kampf?.wahl) {
    const b = erlaubtKampf(wurzel.l)[0]!
    return { befehle: [b], danach: [] }
  }
  return folge(wurzel, bester)
}

/** Der Weg zum besten Ast. Er endet nach dem ersten Befehl, der Karten zieht oder würfelt: Dann sieht man mehr. */
function folge(wurzel: Ast, bester: Ast): { befehle: Befehl[]; danach: string[] } {
  const pfad: Ast[] = []
  for (let a: Ast | null = bester; a && a !== wurzel; a = a.vor) pfad.unshift(a)
  const start = wurzel.l
  const befehle: Befehl[] = []
  const danach: string[] = []
  for (const a of pfad) {
    befehle.push(a.b!)
    danach.push(kennung(a.l))
    const k = a.l.kampf
    if (!k || k.zug.length !== start.kampf!.zug.length || a.l.zufall.kampf !== start.zufall.kampf)
      return { befehle, danach }
  }
  befehle.push({ art: 'zugEnde' })
  return { befehle, danach }
}

/** Spielt Kämpfe. Merkt sich den Plan für den Zug, solange alles so kommt wie gedacht. */
export function kampfspieler(): (l: Lauf) => Befehl {
  let plan: Befehl[] = []
  let danach: string[] = []
  let erwartet: string | null = null
  return (l) => {
    if (plan.length === 0 || erwartet === null || erwartet !== kennung(l)) {
      const s = suche(l)
      plan = s.befehle
      danach = s.danach
    }
    const b = plan.shift()!
    erwartet = plan.length > 0 ? (danach.shift() ?? null) : null
    return b
  }
}
