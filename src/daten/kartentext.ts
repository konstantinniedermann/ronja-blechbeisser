// Alle Texte, die eine Wirkung beschreiben. Sie entstehen nur aus den Bausteinen, im Kampf mit den laufenden Zahlen
// aus rechnen.ts. Gebaut wird zuerst eine Zeichenkette mit Zahlmarken ⟦wert:basis⟧, `mitBegriffen` macht daraus Teile.
//
// Zahlen: Ausserhalb des Kampfs ist `basis` der Wert der nicht ausgebauten Karte, im Kampf der Wert dieser Karte ohne
// Biss, Flink, Matt und so weiter. Weicht `wert` ab, gehört die Zahl hervorgehoben.
import { absichtSchaden } from '../sim/kampf.ts'
import { IN_FAHRT, maschinenSchaden, schadenGerechnet, schutzGerechnet, zahlWert } from '../sim/rechnen.ts'
import type {
  Baustein,
  Bedingung,
  Folge,
  Gegner,
  Haken,
  Karte,
  KarteDef,
  Lauf,
  MaschinenBaustein,
  Moeglichkeit,
  Regeln,
  Seltenheit,
  Textzeile,
  Zahl,
  Zaehler,
  Zustand,
} from '../sim/typen.ts'
import { BEGRIFFE } from './begriffe.ts'
import {
  gruppe,
  karte as karteDef,
  leckerli,
  MASCHINEN,
  maschine,
  relikt,
  ZUSTAENDE,
  zustand,
} from './index.ts'

export { BEGRIFFE, type Begriff } from './begriffe.ts'

// ---------- Zahlen und Wörter ----------
interface Wert {
  wert: number
  basis: number
}
const marke = ({ wert, basis }: Wert) => `⟦${wert}:${basis}⟧`
const fest = (n: number): Wert => ({ wert: n, basis: n })
const mehrzahl = (n: number, eins: string, viele: string) => (n === 1 ? eins : viele)
const zahlwort = (w: Wert, eins: string, viele = eins) => `${marke(w)} ${mehrzahl(w.wert, eins, viele)}`
const karten = (w: Wert) => zahlwort(w, 'Karte', 'Karten')
/** Nur wo die Mehrzahl anders lautet als die Einzahl */
const VIELE: Record<string, string> = {
  schraube: 'Schrauben',
  oelfleck: 'Ölflecke',
  drohne: 'Drohnen',
  waschmaschine: 'Waschmaschinen',
  mikrowelle: 'Mikrowellen',
}
/** «1 Drohne», «2 Schrauben» */
const stueck = (w: Wert, { id, name }: { id: string; name: string }) => zahlwort(w, name, VIELE[id] ?? name)
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «a, b und c» */
const reihe = (teile: string[]): string =>
  teile.length < 2 ? (teile[0] ?? '') : `${teile.slice(0, -1).join(', ')} und ${teile.at(-1) ?? ''}`

// ---------- Umfeld ----------
interface Umfeld {
  /** Nur gesetzt, wenn ein Kampf läuft */
  l: Lauf | null
  plus: boolean
  ziel?: Gegner | undefined
  /** Höhe des Zustands, zu dem der Haken gehört */
  stapel: Wert
  /** Nur Karten zählen Biss, Flink und so weiter */
  karte: boolean
}
const OHNE: Umfeld = { l: null, plus: false, stapel: fest(1), karte: false }

/** Eine Zahl ohne Zustände; `je` nur bei Stapeln und im Kampf */
function zahl(u: Umfeld, z: Zahl): Wert {
  if (z.je === 'stapel') {
    const mal = z.mal ?? 1
    return { wert: z.n + mal * u.stapel.wert, basis: z.n + mal * u.stapel.basis }
  }
  if (u.l) return fest(zahlWert(u.l, z, u.plus))
  return { wert: zahlWert(null, z, u.plus), basis: zahlWert(null, z, false) }
}
/** Was je Einheit des Zählers dazukommt: die 2 in «2 Schaden je Schwung» */
function jeEinheit(u: Umfeld, z: Zahl): Wert {
  const basis = z.mal ?? 1
  const wert = basis + (u.plus ? (z.malPlus ?? 0) : 0)
  return u.l ? fest(wert) : { wert, basis }
}
/** Der feste Teil einer Zahl mit Zähler: die 3 in «3 Schaden und dazu dein halber Schutz» */
function grundzahl(u: Umfeld, z: Zahl): Wert {
  const wert = z.n + (u.plus ? (z.plus ?? 0) : 0)
  return u.l ? fest(wert) : { wert, basis: z.n }
}
const schadenWert = (u: Umfeld, w: Wert, ersterTreffer: boolean): Wert =>
  u.l && u.karte ? { wert: schadenGerechnet(u.l, w.wert, u.ziel, ersterTreffer), basis: w.wert } : w
const schutzWert = (u: Umfeld, w: Wert): Wert =>
  u.l && u.karte ? { wert: schutzGerechnet(u.l, w.wert), basis: w.wert } : w

// ---------- Bausteine ----------
interface Teil {
  /** nomen: «5 Schutz»; tat: «ziehe 1 Karte»; satz: steht für sich auf einer eigenen Zeile */
  art: 'nomen' | 'tat' | 'satz'
  text: string
  /** Wen es trifft; gilt bei mehreren gleichen nur einmal am Schluss */
  wen?: string
  /** Summe im Kampf */
  jetzt?: string
  /** Bindewort zum folgenden Nomen, sonst «dazu» */
  bindewort?: string
}
const nomen = (text: string, wen = '', jetzt = ''): Teil => ({ art: 'nomen', text, wen, jetzt })
const tat = (text: string, bindewort = 'dazu'): Teil => ({ art: 'tat', text, bindewort })
const satz = (text: string): Teil => ({ art: 'satz', text })

const ZAEHLER: Record<Zaehler, [eins: string, viele: string]> = {
  schwung: ['Schwung', 'Schwung'],
  schutz: ['Schutz', 'Schutz'],
  gespielt: ['gespielte Karte', 'gespielte Karten'],
  verbraucht: ['verbrauchte Karte', 'verbrauchte Karten'],
  hand: ['Handkarte', 'Handkarten'],
  fehlendeKraft: ['fehlende Kraft', 'fehlende Kraft'],
  stapel: ['Stapel', 'Stapel'],
  oelfleck: ['Ölfleck', 'Ölflecke'],
}
const jeZaehler = (z: Zahl): string => {
  const [eins, viele] = ZAEHLER[z.je ?? 'stapel']
  const teiler = z.teiler ?? 1
  return teiler > 1 ? `je ${teiler} ${viele}` : `je ${eins}`
}
const zaehlt = (z: Zahl) => z.je !== undefined && z.je !== 'stapel'
const jetzt = (u: Umfeld, w: Wert) => (u.l ? ` (jetzt ${marke(w)})` : '')

function schadenTeil(b: Extract<Baustein, { t: 'schaden' }>, u: Umfeld): Teil {
  const { ziel } = b
  if (ziel === 'selbst') return tat(`du nimmst ${marke(zahl(u, b.wert))} Schaden`)
  const mehrere = b.mal !== undefined
  const wen =
    ziel === 'alle'
      ? ' an alle'
      : ziel === 'zufall'
        ? mehrere
          ? ' an zufällige Gegner'
          : ' an einen zufälligen Gegner'
        : ''
  if (zaehlt(b.wert)) {
    const summe = schadenWert(u, zahl(u, b.wert), !mehrere)
    if (b.wert.je === 'schutz' && b.wert.teiler === 2)
      return nomen(
        `${marke(grundzahl(u, b.wert))} Schaden und dazu dein halber Schutz`,
        `,${wen}`,
        jetzt(u, summe),
      )
    return nomen(`${marke(jeEinheit(u, b.wert))} Schaden ${jeZaehler(b.wert)}`, wen, jetzt(u, summe))
  }
  const grund = zahl(u, b.wert)
  const w = schadenWert(u, grund, !mehrere)
  if (!b.mal) return nomen(`${marke(w)} Schaden`, wen)
  const mal = zahl(u, b.mal)
  if (!zaehlt(b.mal)) return nomen(`${marke(mal)}× ${marke(w)} Schaden`, wen)
  const einheit = jeEinheit(u, b.mal)
  const oft = einheit.wert === 1 ? '' : `${marke(einheit)}× `
  // Nur der erste Treffer trägt den Zuschlag für den ersten Angriff.
  const summe = mal.wert > 0 ? schadenWert(u, grund, true).wert + (mal.wert - 1) * w.wert : 0
  return nomen(
    `${jeZaehler(b.mal)} ${oft}${marke(w)} Schaden`,
    wen,
    jetzt(u, { wert: summe, basis: mal.wert * w.basis }),
  )
}

/** Zustände wie Vorrat: ein Haken zu Zugbeginn, dann verschwinden sie. Gibt «1 Puste» zurück. */
function naechsterZug(z: Zustand, u: Umfeld): string | null {
  const d = zustand(z)
  const b = d.haken?.[0]?.tu[0]
  if (d.abbau !== 'ganzZugBeginn' || d.erklaerung || !b) return null
  if (b.t === 'puste') return `${marke(zahl(u, b.wert))} Puste`
  if (b.t === 'ziehen') return karten(zahl(u, b.wert))
  return null
}

function waehlenTeil(b: Extract<Baustein, { t: 'waehlen' }>, u: Umfeld, nachZiehen: boolean): Teil {
  const n = zahl(u, b.anzahl)
  const woher = b.aus === 'hand' ? '' : b.aus === 'ablage' ? ' aus der Ablage' : ' aus dem Nachziehstapel'
  switch (b.tat) {
    case 'abwerfen':
      return tat(nachZiehen ? `wirf ${marke(n)} ab` : `wirf ${karten(n)}${woher} ab`)
    case 'verbrauchen':
      return tat(`verbrauche ${karten(n)}${woher || ' von der Hand'}`)
    case 'ausbauen':
      return tat(`baue ${karten(n)}${woher || ' auf der Hand'} für diesen Kampf aus`)
    case 'aufDieHand': {
      const gratis = b.gratis ? `. ${mehrzahl(n.wert, 'Sie kostet', 'Sie kosten')} 0` : ''
      return tat(`nimm ${karten(n)}${woher} auf die Hand${gratis}`)
    }
  }
}

function teil(b: Baustein, u: Umfeld, davor: Baustein | undefined): Teil[] {
  switch (b.t) {
    case 'schaden':
      return [schadenTeil(b, u)]
    case 'selbstschaden': {
      const w = marke(zahl(u, b.wert))
      return [tat(b.durchSchutz ? `du verlierst ${w} Kraft` : `du nimmst ${w} Schaden`)]
    }
    case 'schutz': {
      const w = zahl(u, b.wert)
      if (!zaehlt(b.wert)) return [nomen(`${marke(schutzWert(u, w))} Schutz`)]
      return [
        nomen(`${marke(jeEinheit(u, b.wert))} Schutz ${jeZaehler(b.wert)}`, '', jetzt(u, schutzWert(u, w))),
      ]
    }
    case 'schutzWeg':
      return [tat(b.ziel === 'alle' ? 'reiss allen den Schutz weg' : 'reiss dem Ziel den Schutz weg', 'dann')]
    case 'zustand': {
      const w = zahl(u, b.wert)
      const d = zustand(b.z)
      // Gutes für alle bekommen nur die Maschinen: Das soll niemand auf sich beziehen.
      const wen = d.art === 'gut' ? ' an alle Maschinen' : ' an alle'
      if (d.erklaerung) return [nomen(`${marke(w)} ${d.name}`, b.ziel === 'alle' ? wen : '')]
      const spaeter = naechsterZug(b.z, { ...u, stapel: w })
      return spaeter ? [satz(`Im nächsten Zug ${spaeter} mehr.`)] : zustandssaetze(b.z, w).map(satz)
    }
    case 'ziehen': {
      if (!zaehlt(b.wert)) return [tat(`ziehe ${karten(zahl(u, b.wert))}`)]
      const fix = grundzahl(u, b.wert)
      const dazu = fix.wert ? ` und ${marke(fix)} mehr` : ''
      return [
        tat(`ziehe ${karten(jeEinheit(u, b.wert))} ${jeZaehler(b.wert)}${dazu}${jetzt(u, zahl(u, b.wert))}`),
      ]
    }
    case 'puste': {
      const w = zahl(u, b.wert)
      if (w.wert >= 0) return [nomen(`${marke(w)} Puste`)]
      return [nomen(`${marke({ wert: -w.wert, basis: -w.basis })} Puste weniger`)]
    }
    case 'heilen':
      return [tat(`heile ${marke(zahl(u, b.wert))} Kraft`)]
    case 'schwung':
      return [nomen(`${marke(zahl(u, b.wert))} Schwung`)]
    case 'entladen':
      return [satz(`Entladen: ${zeilen(b.tu, u).join(' ')}`)]
    case 'karte': {
      const wohin = { hand: 'auf die Hand', ablage: 'in die Ablage', zug: 'in den Nachziehstapel' }[b.nach]
      const n = zahl(u, b.anzahl)
      return [nomen(`${stueck(n, karteDef(b.id))} ${wohin}`)]
    }
    case 'waehlen':
      return [waehlenTeil(b, u, davor?.t === 'ziehen')]
    case 'wenn':
      return [satz(wennSatz(b, u))]
    case 'eigen':
      throw new Error(`Eigene Wirkung «${b.id}» hat keinen Text`)
  }
}

const BEDINGUNG = (b: Bedingung): string => {
  switch (b.art) {
    case 'inFahrt':
      return 'In Fahrt'
    case 'zielHat':
      return `Ist das Ziel ${zustand(b.z).name}`
    case 'ersteKarte':
      return 'Als erste Karte im Zug'
    case 'kraftUnter':
      return `Unter ${Math.round(b.anteil * 100)} % Kraft`
    case 'keinSchutz':
      return 'Ohne Schutz'
    case 'schutzUebrig':
      return 'Mit Schutz'
  }
}

function wennSatz(b: Extract<Baustein, { t: 'wenn' }>, u: Umfeld): string {
  const [ja, nein] = [b.dann[0], b.sonst?.[0]]
  // «7 Schutz, in Fahrt 10.»
  if (
    b.bed.art === 'inFahrt' &&
    ja?.t === 'schutz' &&
    nein?.t === 'schutz' &&
    b.dann.length + (b.sonst?.length ?? 0) === 2
  ) {
    const w = (z: Zahl) => marke(schutzWert(u, zahl(u, z)))
    return `${w(nein.wert)} Schutz, in Fahrt ${w(ja.wert)}.`
  }
  const sonst = b.sonst ? ` Sonst: ${zeilen(b.sonst, u).join(' ')}` : ''
  return `${BEDINGUNG(b.bed)}: ${zeilen(b.dann, u).join(' ')}${sonst}`
}

/** Fügt Nomen und Taten zu Sätzen: «5 Schaden und 5 Schutz.», «Ziehe 2 Karten, wirf 1 ab.», «…, dazu 1 Schwung.» */
function fuegeZusammen(teile: Teil[]): string {
  const saetze: string[] = []
  for (let i = 0; i < teile.length;) {
    const lauf = (art: Teil['art']) => {
      const von = i
      while (teile[i]?.art === art) i++
      return teile.slice(von, i)
    }
    const taten = lauf('tat')
    const dinge = lauf('nomen')
    const wen = dinge[0]?.wen ?? ''
    const alleGleich = dinge.every((d) => (d.wen ?? '') === wen)
    const liste =
      reihe(dinge.map((d) => d.text + (alleGleich ? '' : (d.wen ?? '')))) +
      (alleGleich ? wen : '') +
      dinge.map((d) => d.jetzt ?? '').join('')
    const getan = taten.map((t) => t.text).join(', ')
    const bindewort = taten.at(-1)?.bindewort ?? 'dazu'
    saetze.push(gross(getan && liste ? `${getan}, ${bindewort} ${liste}` : getan || liste) + '.')
  }
  return saetze.join(' ')
}

function zeilen(tu: readonly Baustein[], u: Umfeld): string[] {
  const alle = tu.flatMap((b, i) => teil(b, u, tu[i - 1]))
  const fertig: string[] = []
  for (let i = 0; i < alle.length;) {
    const t = alle[i]
    if (t?.art === 'satz') {
      fertig.push(t.text)
      i++
      continue
    }
    const von = i
    while (i < alle.length && alle[i]?.art !== 'satz') i++
    fertig.push(fuegeZusammen(alle.slice(von, i)))
  }
  return fertig
}

// ---------- Haken und Regeln ----------
function anlass(h: Haken): string {
  const [der, was] =
    h.art === 'angriff' ? ['Jeder', 'Angriff'] : h.art === 'trick' ? ['Jeder', 'Trick'] : ['Jede', 'Karte']
  switch (h.wann) {
    case 'kampfBeginn':
      return 'Kampfbeginn'
    case 'zugBeginn':
      return 'Zugbeginn'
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
      return h.nurErste ? 'Beim ersten Treffer gegen dich' : 'Bei jedem Treffer gegen dich'
    case 'gegnerBesiegt':
      return 'Fällt eine Maschine aus'
    case 'gemischt':
      return 'Beim Mischen'
  }
}
const ANHANG: Partial<Record<Bedingung['art'], string>> = {
  inFahrt: ' in Fahrt',
  keinSchutz: ' ohne Schutz',
  schutzUebrig: ' mit Schutz',
}

function hakensatz(h: Haken, stapel: Wert): string {
  const u: Umfeld = { ...OHNE, stapel }
  const [b] = h.tu
  // Was am Ende des ersten Zugs für den nächsten angelegt wird: «Im 2. Zug: 1 Puste und 1 Karte mehr.»
  if (h.wann === 'zugEnde' && h.nurErste) {
    const spaeter = h.tu.map((x) =>
      x.t === 'zustand' ? naechsterZug(x.z, { ...u, stapel: zahl(u, x.wert) }) : null,
    )
    if (spaeter.every((x) => x !== null)) return `Im 2. Zug: ${reihe(spaeter)} mehr.`
  }
  // «Zugende ohne Schutz: 5 Schutz.»
  const anhang = h.tu.length === 1 && b?.t === 'wenn' && !b.sonst ? ANHANG[b.bed.art] : undefined
  const tu = anhang && b?.t === 'wenn' ? b.dann : h.tu
  if (h.wann === 'zugBeginn' && anhang && b?.t === 'wenn' && b.bed.art === 'inFahrt')
    return `Beginnt dein Zug in Fahrt: ${zeilen(tu, u).join(' ')}`
  return `${anlass(h)}${anhang ?? ''}: ${zeilen(tu, u).join(' ')}`
}

const mehrOderWeniger = (w: Wert) => (w.wert < 0 ? 'weniger' : 'mehr')
const steigt = (n: number) => (n < 0 ? 'sinkt' : 'steigt')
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
  ladenRabatt: (w) => `Der Marktstand ist ${marke(w)} % billiger.`,
}
function regelsaetze(regeln: Regeln | undefined, stapel: Wert): string[] {
  return Object.entries(regeln ?? {}).map(([r, n = 0]) => {
    const text = REGELTEXT[r]
    if (!text) throw new Error(`Regel «${r}» hat keinen Text`)
    return text({ wert: n * stapel.wert, basis: n * stapel.basis })
  })
}

/** Schaden beim Ausfallen, im Kampf so verstärkt wie die Maschine; sonst der Grundwert der Art, die diesen Zustand trägt */
function platzen(id: Zustand, lauf?: Lauf | null, maschinenart?: string): Wert {
  const d = maschinenart ? maschine(maschinenart) : Object.values(MASCHINEN).find((m) => m.beimKo?.z === id)
  const n = d?.beimKo?.schaden ?? 0
  return { wert: lauf?.kampf && d ? maschinenSchaden(lauf, d.id, n) : n, basis: n }
}

/** Zustand mit Höhe als Sätze. `lauf` und `maschinenart`: an welcher Maschine er hängt */
function zustandssaetze(id: Zustand, hoehe: Wert, lauf?: Lauf | null, maschinenart?: string): string[] {
  const d = zustand(id)
  if (d.erklaerung) {
    return [
      d.erklaerung
        .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, eins: string, viele: string) =>
          mehrzahl(hoehe.wert, eins, viele),
        )
        .replaceAll('{n}', marke(hoehe))
        .replaceAll('{platzen}', marke(platzen(id, lauf, maschinenart))),
    ]
  }
  const spaeter = naechsterZug(id, { ...OHNE, stapel: hoehe })
  if (spaeter) return [`Im nächsten Zug ${spaeter} mehr.`]
  return [
    ...(d.haken ?? []).map((h) => hakensatz(h, hoehe)),
    ...regelsaetze(d.regeln, d.fest ? fest(1) : hoehe),
  ]
}

// ---------- Fachwörter ----------
let suche: { alle: RegExp; einzeln: [string, RegExp][] } | null = null
function fachwoerter() {
  if (suche) return suche
  const paare: [string, string][] = Object.values(BEGRIFFE).flatMap((b): [string, string][] =>
    b.muster ? [[b.id, b.muster]] : [],
  )
  // Talente und Kartenfolgen erklären sich im Satz selbst.
  for (const d of Object.values(ZUSTAENDE)) if (d.erklaerung) paare.push([d.id, d.name])
  suche = {
    alle: new RegExp(
      `⟦(-?\\d+):(-?\\d+)⟧|(?<![\\p{L}-])(?:${paare.map(([, m]) => m).join('|')})(?![\\p{L}-])`,
      'gu',
    ),
    einzeln: paare.map(([id, m]) => [id, new RegExp(`^(?:${m})$`, 'u')]),
  }
  return suche
}

/** Zerlegt einen Text in Teile: Zahlen, Fachwörter (je Text nur beim ersten Mal) und den Rest. `ohne` wird nicht verlinkt. */
export function mitBegriffen(text: string, ohne?: string, gesehen = new Set<string>()): Textzeile {
  const { alle, einzeln } = fachwoerter()
  const teile: Textzeile = []
  let von = 0
  for (const t of text.matchAll(alle)) {
    const [ganz, wert, basis] = t
    const id = wert === undefined ? einzeln.find(([, m]) => m.test(ganz))?.[0] : undefined
    if (wert === undefined && (id === undefined || id === ohne || gesehen.has(id))) continue
    if (t.index > von) teile.push({ art: 'text', text: text.slice(von, t.index) })
    if (id === undefined) teile.push({ art: 'zahl', wert: Number(wert), basis: Number(basis) })
    else {
      gesehen.add(id)
      teile.push({ art: 'begriff', id, text: ganz })
    }
    von = t.index + ganz.length
  }
  if (von < text.length) teile.push({ art: 'text', text: text.slice(von) })
  return teile
}

/** Reiner Text einer Zeile, zum Beispiel für Vorlesehilfen */
export const alsText = (zeile: Textzeile): string =>
  zeile.map((t) => (t.art === 'zahl' ? `${t.wert}` : t.text)).join('')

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

function umfeldVon(plus: boolean, lauf?: Lauf | null, ziel?: number | null): Umfeld {
  const l = lauf?.kampf ? lauf : null
  const stehen = l?.kampf?.gegner.filter((g) => g.kraft > 0) ?? []
  // Steht nur eine Maschine, ist sie auch ohne Angabe gemeint.
  const g = stehen.find((o) => o.nr === ziel) ?? (stehen.length === 1 ? stehen[0] : undefined)
  return { l, plus, ziel: g, stapel: fest(1), karte: true }
}

/** Eigenschaften einer Karte als Kennungen in BEGRIFFE */
export function eigenschaften(was: KarteDef | Karte, plus = 'nr' in was && was.plus): string[] {
  const d = defVon(was, plus)
  return [
    ...(d.kosten === null ? ['unspielbar'] : []),
    ...(d.angeboren ? ['angeboren'] : []),
    ...(d.bleibt ? ['bleibt'] : []),
    ...(d.fluechtig ? ['fluechtig'] : []),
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
): Textzeile[] {
  const d = defVon(was, plus)
  const u = umfeldVon(plus, lauf, ziel)
  const eigen = eigenschaften(was, plus)
    .map((id) => `${BEGRIFFE[id]?.name ?? id}.`)
    .join(' ')
  const wirkung = [
    ...zeilen(d.tu, u),
    ...(d.beimZiehen ? [`Beim Ziehen: ${zeilen(d.beimZiehen, { ...u, karte: false }).join(' ')}`] : []),
    ...(d.zugEndeHand
      ? [`Zugende auf der Hand: ${zeilen(d.zugEndeHand, { ...u, karte: false }).join(' ')}`]
      : []),
  ]
  const texte = d.kosten === null ? [eigen, ...wirkung] : [...wirkung, eigen]
  const gesehen = new Set<string>()
  return texte.filter((t) => t !== '').map((t) => mitBegriffen(t, undefined, gesehen))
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

/** Hauptzahl für die Handkarte: Schaden vor Schutz vor allem anderen. null: Die Karte hat keine. */
export function kurzzahl(
  was: KarteDef | Karte,
  plus = 'nr' in was && was.plus,
  lauf?: Lauf | null,
  ziel?: number | null,
): Kurzzahl | null {
  const u = umfeldVon(plus, lauf, ziel)
  const flach = (tu: readonly Baustein[]): Baustein[] =>
    tu.flatMap((b) => {
      if (b.t === 'entladen') return flach(b.tu)
      if (b.t !== 'wenn') return [b]
      const { schwung = 0, schutz = 0 } = u.l?.kampf ?? {}
      const ja =
        (b.bed.art === 'inFahrt' && schwung >= IN_FAHRT) || (b.bed.art === 'schutzUebrig' && schutz > 0)
      return flach(ja ? b.dann : (b.sonst ?? []))
    })
  const alle = flach(defVon(was, plus).tu)
  const b = alle.find((x) => x.t === 'schaden') ?? alle.find((x) => x.t === 'schutz') ?? alle[0]
  if (!b || !('wert' in b) || !b.wert || b.t === 'eigen' || b.t === 'selbstschaden') return null
  if (b.t === 'zustand' && !zustand(b.z).erklaerung) return null
  const offen = !u.l && zaehlt(b.wert)
  if (offen && b.wert.je === 'schutz') return null
  const roh = offen ? jeEinheit(u, b.wert) : zahl(u, b.wert)
  const oft = b.t === 'schaden' ? b.mal : undefined
  const w = b.t === 'schaden' ? schadenWert(u, roh, !oft) : b.t === 'schutz' ? schutzWert(u, roh) : roh
  const einheit = offen ? b.wert.je : !u.l && oft && zaehlt(oft) ? oft.je : undefined
  return {
    art: b.t,
    ...w,
    mal: !oft ? 1 : einheit ? jeEinheit(u, oft).wert : zahl(u, oft).wert,
    ...(einheit ? { je: einheit } : {}),
    ...(b.t === 'zustand' ? { z: b.z } : {}),
  }
}

// ---------- Relikte, Leckerli, Zustände ----------
export function relikttext(id: string): Textzeile {
  const d = relikt(id)
  const saetze = [...regelsaetze(d.regeln, fest(1)), ...(d.haken ?? []).map((h) => hakensatz(h, fest(1)))]
  return mitBegriffen(saetze.join(' '))
}

export function leckerlitext(id: string): Textzeile {
  const d = leckerli(id)
  const ueberall = d.ueberall ? ['Geht auch ausserhalb des Kampfs.'] : []
  return mitBegriffen([...zeilen(d.tu, OHNE), ...ueberall].join(' '))
}

/** Was ein Zustand mit Höhe `n` gerade tut. Hängt er an einer Maschine, gehören `lauf` und ihre Nummer dazu. */
export function zustandstext(id: Zustand, n: number, lauf?: Lauf | null, gegnerNr?: number): Textzeile {
  const art = lauf?.kampf?.gegner.find((g) => g.nr === gegnerNr)?.id
  return mitBegriffen(zustandssaetze(id, fest(n), lauf, art).join(' '), id)
}

// ---------- Absicht ----------
/** Was sie tut, als Verb und Rest: Gleiche Verben hintereinander fallen zusammen. */
function handelt(
  b: MaschinenBaustein,
  schaden: string,
  lauf: Lauf,
  art: string,
): [verb: string, rest: string] {
  switch (b.t) {
    case 'angriff':
      return ['macht', `${schaden} Schaden${b.je ? ' (mehr mit jedem Ölfleck)' : ''}`]
    case 'schutz':
      return [b.ziel === 'selbst' ? 'bekommt' : 'gibt den anderen', `${marke(fest(b.n))} Schutz`]
    case 'zustand': {
      const { name, erklaerung = '' } = zustand(b.z)
      if (b.n < 0) return ['verliert', `«${name}»`]
      if (b.z === 'ausweichen' && b.ziel === 'selbst') return ['weicht', 'aus']
      if (b.z === 'druck' && b.ziel === 'selbst')
        return [
          'setzt',
          `sich unter Druck (platzt beim Ausfallen: ${marke(platzen(b.z, lauf, art))} Schaden)`,
        ]
      const verb = { selbst: 'bekommt', held: 'gibt dir', andere: 'gibt den anderen' }[b.ziel]
      // Bei Zuständen ohne Höhe sagt die Zahl nichts.
      return [verb, erklaerung.includes('{n}') ? `${marke(fest(b.n))} ${name}` : `«${name}»`]
    }
    case 'karte': {
      const wohin = { hand: 'auf deine Hand', ablage: 'in deine Ablage', zug: 'in deinen Nachziehstapel' }
      return ['legt', `${stueck(fest(b.anzahl), karteDef(b.id))} ${wohin[b.nach]}`]
    }
    case 'ruf':
      return ['ruft', stueck(fest(b.anzahl), maschine(b.maschine))]
    case 'heilen':
      return ['heilt', `${marke(fest(b.n))} Kraft`]
    case 'einsaugen':
      return [
        'saugt',
        `${zahlwort(fest(b.anzahl), 'Handkarte', 'Handkarten')} ein, bis sie ${marke(fest(b.bis))} Kraft verliert`,
      ]
    case 'eigen':
      throw new Error(`Eigene Wirkung «${b.id}» hat keinen Text`)
  }
}

/** Klartext der Absicht mit dem Schaden, der wirklich kommt. Leer, wenn die Maschine nicht mehr steht. */
export function absichttext(lauf: Lauf, gegnerNr: number): Textzeile {
  const g = lauf.kampf?.gegner.find((o) => o.nr === gegnerNr && o.kraft > 0)
  if (!g) return []
  const zug = maschine(g.id).zuege[g.absicht.zug]
  if (!zug) return []
  const angriff = zug.tu.find((b) => b.t === 'angriff')
  const kommt = absichtSchaden(lauf, gegnerNr)
  let schaden = ''
  if (angriff && kommt) {
    // Bei Ölflecken ist die Grundzahl 0, dort gilt der gerechnete Wert.
    const basis = angriff.je ? kommt.schaden : maschinenSchaden(lauf, g.id, angriff.schaden)
    schaden = `${kommt.mal > 1 ? `${marke(fest(kommt.mal))}× ` : ''}${marke({ wert: kommt.schaden, basis })}`
  }
  const allein = !lauf.kampf?.gegner.some((o) => o.kraft > 0 && o.nr !== gegnerNr)
  const taten = zug.tu
    // Steht sonst niemand mehr, geht es ins Leere.
    .filter((b) => !(allein && 'ziel' in b && b.ziel === 'andere'))
    // Was sie gar nicht hat, verliert sie auch nicht.
    .filter((b) => b.t !== 'zustand' || b.n > 0 || (g.zustaende[b.z] ?? 0) > 0)
    .map((b) => handelt(b, schaden, lauf, g.id))
    .map(([verb, rest], i, alle) => (alle[i - 1]?.[0] === verb ? rest : `${verb} ${rest}`))
  if (taten.length === 0) {
    const leer = zug.absicht.includes('pause') ? 'macht Pause' : 'läuft ins Leere'
    taten.push(zug.absicht.includes('laden') ? 'holt aus' : leer)
  }
  return mitBegriffen(`${zug.name}: ${reihe(taten)}.`)
}

// ---------- Folgen am Weg ----------
const SELTENHEIT: Record<Seltenheit, string> = {
  start: 'einfache ',
  klein: 'kleine ',
  mittel: 'mittlere ',
  selten: 'seltene ',
}
const STUFE = { start: '', klein: 'kleines ', mittel: 'mittleres ', selten: 'seltenes ', boss: 'grosses ' }
const TAT = {
  entfernen: 'entfernen',
  ausbauen: 'ausbauen',
  verwandeln: 'verwandeln',
  verdoppeln: 'verdoppeln',
}
const zurueckOderNicht = (n: number, was: string) =>
  `${marke(fest(Math.abs(n)))}${was} ${n < 0 ? 'verlieren' : 'zurück'}`

function folgensatz(f: Folge): string {
  switch (f.t) {
    case 'kraft':
      return zurueckOderNicht(f.n, ' Kraft')
    case 'kraftAnteil':
      return zurueckOderNicht(f.prozent, ' % Kraft')
    case 'maxKraft':
      return `volle Kraft ${steigt(f.n)} um ${marke(fest(Math.abs(f.n)))}`
    case 'knochen':
      return `${marke(fest(Math.abs(f.n)))} Knochen${f.n < 0 ? ' bezahlen' : ''}`
    case 'karte': {
      const d = karteDef(f.id)
      const art = d.art === 'fluch' ? 'Fluch' : d.art === 'schrott' ? 'Schrott' : 'Karte'
      return `${art} «${d.name}»${f.plus ? ' (ausgebaut)' : ''}`
    }
    case 'zufallskarte': {
      const n = fest(f.anzahl)
      const wie = f.selten ? `zufällige ${SELTENHEIT[f.selten]}` : 'zufällige '
      return `${marke(n)} ${wie}${mehrzahl(f.anzahl, 'Karte', 'Karten')}${f.plus ? ' (ausgebaut)' : ''}`
    }
    case 'relikt':
      if (f.id) return `Relikt «${relikt(f.id).name}»`
      return `${marke(fest(1))} ${f.stufe && f.stufe !== 'ereignis' ? STUFE[f.stufe] : ''}Relikt`
    case 'leckerli':
      return f.id ? `Leckerli «${leckerli(f.id).name}»` : `${marke(fest(1))} Leckerli`
    case 'deck':
      return `${karten(fest(f.anzahl))} ${TAT[f.tat]}`
    case 'ausbauenZufall':
      return `${zahlwort(fest(f.anzahl), 'zufällige Karte', 'zufällige Karten')} ausbauen`
    case 'kampf': {
      const { maschinen, art } = gruppe(f.gruppe)
      const ids = [...new Set(maschinen)]
      const wer = ids.map((id) => {
        const n = maschinen.filter((m) => m === id).length
        return n === 1 ? maschine(id).name : stueck(fest(n), maschine(id))
      })
      return `${art === 'normal' ? 'Kampf' : 'harter Kampf'} gegen ${reihe(wer)}`
    }
    case 'chance':
      return `${marke(fest(f.prozent))} % Chance: ${gross(folgenliste(f.dann))}. Sonst: ${gross(folgenliste(f.sonst))}`
  }
}
const folgenliste = (liste: Folge[]) => liste.map(folgensatz).join(', ')

/** Eine Folge in Worten, ohne Punkt */
export const folgetext = (f: Folge): Textzeile => mitBegriffen(gross(folgensatz(f)))
/** Alle Folgen einer Möglichkeit als ein Satz */
export const moeglichkeitstext = (m: Moeglichkeit): Textzeile =>
  mitBegriffen(`${gross(folgenliste(m.folgen))}.`)
