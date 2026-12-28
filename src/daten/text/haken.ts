// Haken und Regeln in Worten, daraus die Texte von Relikten, Talenten und Zuständen.
import { maschinenSchaden } from '../../sim/rechnen.ts'
import type { Gegner, Haken, Lauf, Regeln, SchalterDef, Zustand } from '../../sim/typen.ts'
import { MASCHINEN, maschine, zustand } from '../index.ts'
import { naechsterZug, zeilen } from './bausteine.ts'
import { bedingungsanhang } from './zaehler.ts'
import {
  fest,
  karten,
  marke,
  mehrzahl,
  OHNE,
  reihe,
  type Umfeld,
  type Wert,
  zahl,
  zahlwort,
} from './zahlen.ts'

/** Jedes n-te Mal, das erste Mal je Zug, immer */
const wieOft = (h: Haken, jedes: string, erstes: string, immer: string) =>
  h.jede ? jedes.replace('#', String(h.jede)) : h.jeZugEinmal ? erstes : immer

function anlass(h: Haken): string {
  const [der, was] =
    h.art === 'angriff' ? ['Jeder', 'Angriff'] : h.art === 'trick' ? ['Jeder', 'Trick'] : ['Jede', 'Karte']
  switch (h.wann) {
    case 'kampfBeginn':
      return 'Kampfbeginn'
    case 'zugBeginn':
      return h.jede ? `Jeder ${h.jede}. Zugbeginn` : 'Zugbeginn'
    case 'zugEnde':
      return h.jede ? `Jedes ${h.jede}. Zugende` : 'Zugende'
    case 'karteGespielt':
      return h.jede ? `${der} ${h.jede}. ${was}` : `${der} ${was}`
    case 'pirouette':
      return h.jede ? `Jede ${h.jede}. Pirouette` : 'Nach jeder Pirouette'
    case 'verbraucht':
      return h.jeZugEinmal ? 'Erste verbrauchte Karte je Zug' : 'Je verbrauchte Karte'
    case 'kampfEnde':
      return 'Nach jedem Kampf'
    case 'getroffen':
      if (h.jeZugEinmal) return 'Beim ersten Treffer je Zug'
      return h.nurErste ? 'Beim ersten Treffer gegen dich' : 'Bei jedem Treffer gegen dich'
    case 'gegnerBesiegt':
      return 'Fällt eine Maschine aus'
    case 'gemischt':
      return 'Beim Mischen'
    case 'rempler':
      return wieOft(h, 'Jeder #. Rempler', 'Erster Rempler je Zug', 'Nach jedem Rempler')
    case 'rueckweg':
      return wieOft(h, 'Jeder #. Rückweg', 'Erster Rückweg je Zug', 'Jeder Rückweg')
    case 'kurzschluss':
      return wieOft(h, 'Jeder #. Kurzschluss', 'Erster Kurzschluss je Zug', 'Nach jedem Kurzschluss')
    case 'eingefroren':
      return 'Friert eine Maschine ein'
    case 'echo':
      return wieOft(h, 'Jedes #. Echo', 'Erstes Echo je Zug', 'Jedes Echo')
    case 'aufgetaucht':
      return wieOft(
        h,
        'Jede #. aufgetauchte Karte',
        'Taucht je Zug die erste Karte auf',
        'Taucht eine Karte auf',
      )
  }
}
export function hakensatz(h: Haken, stapel: Wert): string {
  const u: Umfeld = { ...OHNE, stapel, angreifer: h.wann === 'getroffen' }
  const [b] = h.tu
  // Was am Ende des ersten Zugs für den nächsten angelegt wird: «Im 2. Zug: 1 Puste und 1 Karte mehr.»
  if (h.wann === 'zugEnde' && h.nurErste) {
    const spaeter = h.tu.map((x) =>
      x.t === 'zustand' ? naechsterZug(x.z, { ...u, stapel: zahl(u, x.wert) }) : null,
    )
    if (spaeter.every((x) => x !== null)) return `Im 2. Zug: ${reihe(spaeter)} mehr.`
  }
  // «Zugende ohne Schutz: 5 Schutz.»
  const anhang = h.tu.length === 1 && b?.t === 'wenn' && !b.sonst ? bedingungsanhang(b.bed) : undefined
  const tu = anhang && b?.t === 'wenn' ? b.dann : h.tu
  if (h.wann === 'zugBeginn' && anhang && b?.t === 'wenn' && b.bed.art === 'inFahrt')
    return `Beginnt dein Zug in Fahrt: ${zeilen(tu, u).join(' ')}`
  return `${anlass(h)}${anhang ?? ''}: ${zeilen(tu, u).join(' ')}`
}

const mehrOderWeniger = (w: Wert) => (w.wert < 0 ? 'weniger' : 'mehr')
export const steigt = (n: number) => (n < 0 ? 'sinkt' : 'steigt')
const betrag = (w: Wert): Wert => ({ wert: Math.abs(w.wert), basis: Math.abs(w.basis) })
/** Nur Regeln, die an Relikten, Talenten und Kartenfolgen stehen. Die übrigen Zustände haben eine Erklärung. */
const REGELTEXT: Record<string, (w: Wert) => string> = {
  pusteJeZug: (w) => `${marke(betrag(w))} Puste ${mehrOderWeniger(w)} je Zug.`,
  kartenJeZug: (w) => `${karten(betrag(w))} ${mehrOderWeniger(w)} je Zug.`,
  rufRabatt: (w) => `Ruf-Karten kosten ${marke(w)} weniger.`,
  ersterAngriff: (w) => `Der erste Angriff je Kampf macht ${marke(w)} Schaden mehr.`,
  schwungRest: (w) => `Pirouetten setzen den Schwung auf ${marke(w)} statt 0.`,
  halberSchwungBleibt: (w) =>
    w.wert === 1
      ? 'Die nächste Pirouette behält die Hälfte des Schwungs.'
      : `Die nächsten ${marke(w)} Pirouetten behalten die Hälfte des Schwungs.`,
  naechsteDoppelt: (w) =>
    w.wert === 1 ? 'Die nächste Karte wirkt zweimal.' : `Die nächsten ${marke(w)} Karten wirken zweimal.`,
  schutzBleibt: (w) => `Bis zu ${marke(w)} Schutz verfallen nie.`,
  maxKraft: (w) => `Deine volle Kraft ${steigt(w.wert)} um ${marke(betrag(w))}.`,
  knochenNachKampf: (w) => `Nach jedem Kampf ${marke(w)} Knochen mehr.`,
  heilenNachKampf: (w) => `Nach jedem Kampf: Heile ${marke(w)} Kraft.`,
  keineKnochen: () => 'Nach Kämpfen gibt es keine Knochen.',
  keinUeben: () => 'Am Schlafplatz kein Üben.',
  keinSchlafen: () => 'Am Schlafplatz kein Schlafen.',
  maschinenBiss: (w) => `Maschinen beginnen mit ${marke(w)} Biss.`,
  aufstehen: (w) => `Einmal je Lauf: Statt einzuschlafen, stehst du mit ${marke(w)} % Kraft auf.`,
  standfestPlus: (w) => `Standfest hält ${marke(w)} Schutz mehr.`,
  wuchtPlus: (w) => `Jeder Rempler hat ${marke(w)} Wucht mehr.`,
  remplerGratis: () => 'Bis Zugende kosten Rempler keinen Schutz.',
  rueckwegPlus: (w) => `Rückwege machen ${marke(w)} Schaden mehr.`,
  ballRabatt: (w) => `Bälle kosten diesen Zug ${marke(w)} weniger.`,
  kurzschlussPlus: (w) => `Kurzschlüsse machen ${marke(w)} Schaden je Nass mehr.`,
  nassRest: (w) =>
    `Nach einem Kurzschluss ${mehrzahl(w.wert, 'bleibt', 'bleiben')} ${marke(w)} Nass am Ziel.`,
  nassDaempft: (w) => `Nasse Maschinen machen je Treffer ${marke(w)} Schaden weniger.`,
  schwellePlus: (w) => `Alle Schwellen sind ${marke(betrag(w))} ${w.wert < 0 ? 'tiefer' : 'höher'}.`,
  frostRest: (w) => `Beim Einfrieren ${mehrzahl(w.wert, 'bleibt', 'bleiben')} ${marke(w)} Frost.`,
  eisbruch: (w) => `Eingefrorene nehmen je Treffer ${marke(w)} Schaden mehr.`,
  naechsteEcho: (w) =>
    w.wert === 1 ? 'Die nächste Karte hat Echo.' : `Die nächsten ${marke(w)} Karten haben Echo.`,
  echoPlus: (w) => `Echos machen ${marke(w)} Schaden und Schutz mehr.`,
  echoVoll: (w) =>
    w.wert === 1
      ? 'Das nächste Echo wirkt mit voller Kraft.'
      : `Die nächsten ${marke(w)} Echos wirken mit voller Kraft.`,
  echoDauer: (w) => `Neue Echos hallen ${zahlwort(w, 'Zug', 'Züge')} länger.`,
  fundPlus: (w) => `Fundstücke sind um ${marke(w)} % stärker.`,
  grabZeit: (w) => `Vergrabenes taucht ${zahlwort(w, 'Zug', 'Züge')} früher auf.`,
  ladenRabatt: (w) => `Der Marktstand ist ${marke(w)} % billiger.`,
  maschinenKraft: (w) => `Maschinen haben ${marke(betrag(w))} % ${mehrOderWeniger(w)} Kraft.`,
  maschinenSchaden: (w) => `Maschinen machen ${marke(betrag(w))} % ${mehrOderWeniger(w)} Schaden.`,
}
export function regelsaetze(regeln: Regeln | undefined, stapel: Wert): string[] {
  return Object.entries(regeln ?? {}).map(([r, n = 0]) => {
    const text = REGELTEXT[r]
    if (!text) throw new Error(`Regel «${r}» hat keinen Text`)
    return text({ wert: n * stapel.wert, basis: n * stapel.basis })
  })
}

/** Was ein Schalter beim Anlegen des Laufs tut */
export function beginnsaetze({ knochen, deck, relikte }: NonNullable<SchalterDef['beginn']>): string[] {
  const n = (x: number) => marke(fest(x))
  const saetze: string[] = []
  if (knochen !== undefined) saetze.push(`Beginn mit ${n(knochen)} Knochen.`)
  if (deck)
    saetze.push(
      `Das Startdeck sind ${n(deck.karten)} zufällige eigene Karten, davon mindestens ${n(deck.angriffe)} ${mehrzahl(deck.angriffe, 'Angriff', 'Angriffe')} und ${n(deck.tricks)} ${mehrzahl(deck.tricks, 'Trick', 'Tricks')}.`,
    )
  if (relikte !== undefined)
    saetze.push(`Beginn mit ${n(relikte)} ${mehrzahl(relikte, 'zufälligem Relikt', 'zufälligen Relikten')}.`)
  return saetze
}

export type Traeger = Pick<Gegner, 'id' | 'attribute'>
/** Schaden beim Ausfallen, im Kampf so verstärkt wie die Maschine; sonst der Grundwert der Art, die diesen Zustand trägt */
export function platzen(id: Zustand, lauf?: Lauf | null, traeger?: Traeger): Wert {
  const d = traeger ? maschine(traeger.id) : Object.values(MASCHINEN).find((m) => m.beimKo?.z === id)
  const n = d?.beimKo?.schaden ?? 0
  return { wert: lauf?.kampf && d ? maschinenSchaden(lauf, d.id, n, traeger?.attribute) : n, basis: n }
}

/** Zustand mit Höhe als Sätze. `lauf` und `traeger`: an welcher Maschine er hängt */
export function zustandssaetze(id: Zustand, hoehe: Wert, lauf?: Lauf | null, traeger?: Traeger): string[] {
  const d = zustand(id)
  if (d.erklaerung) {
    return [
      d.erklaerung
        .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, eins: string, viele: string) =>
          mehrzahl(hoehe.wert, eins, viele),
        )
        .replaceAll('{n}', marke(hoehe))
        .replaceAll('{platzen}', marke(platzen(id, lauf, traeger))),
    ]
  }
  const spaeter = naechsterZug(id, { ...OHNE, stapel: hoehe })
  if (spaeter) return [`Im nächsten Zug ${spaeter} mehr.`]
  return [
    ...(d.haken ?? []).map((h) => hakensatz(h, hoehe)),
    ...regelsaetze(d.regeln, d.fest ? fest(1) : hoehe),
  ]
}
