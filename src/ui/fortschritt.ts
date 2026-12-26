// Was über die Läufe hinaus bleibt: Punkte, Pakete, Stufen, Sammlung, letzte Läufe. Nur reine Funktionen;
// speicher.ts liest und schreibt. Ändert sich nichts, kommt dasselbe Objekt zurück.
import { GEBIETE, HELDEN, KARTEN, MASCHINEN, PAKETE, RELIKTE } from '../daten/index.ts'
import { AUFGEGEBEN } from '../sim/lauf.ts'
import { besiegteBosse, endlosReihen, gewohnterBoss, punkte } from '../sim/punkte.ts'
import type { GebietDef, HeldId, Lauf, PaketDef } from '../sim/typen.ts'

/** Nur bei unverträglichen Änderungen erhöhen und in UMWANDLUNGEN den Schritt dazu ergänzen. Neue Felder brauchen das nicht. */
export const FORTSCHRITT_FASSUNG = 1
export const LETZTE_LAEUFE = 20
export const HOECHSTE_STUFE = 10
/** So viele Kennungen bleiben, damit ein alter Tab einen Lauf nicht nochmals zählt. */
const KENNUNGEN = 200
/** In dieser Reihenfolge kommen die Hunde dazu. Ronja ist immer da. */
export const HUNDEFOLGE: readonly HeldId[] = ['gaius', 'hera', 'yuki', 'ivy', 'ava', 'tschiggi']
/** Nach so vielen beendeten Läufen ohne neuen Hund kommt der nächste. */
export const LAEUFE_JE_HUND = 2

export interface HeldStand {
  laeufe: number
  siege: number
  /** Meiste Punkte in einem Lauf */
  beste: number
  /** Höchste gewonnene Stufe; null: noch kein Sieg */
  gewonnen: number | null
  /** Alle Punkte mit diesem Hund; öffnen seine eigenen Pakete */
  punkte: number
  /** Meiste Reihen im Endlos */
  endlos: number
}
export interface LaufEintrag {
  kennung: string
  /** Millisekunden seit 1970 */
  zeit: number
  held: HeldId
  stufe: number
  punkte: number
  sieg: boolean
  akt: number
  reihe: number
  deck: { id: string; plus: boolean }[]
  relikte: string[]
  /** Maschine, die den Lauf beendet hat, oder AUFGEGEBEN */
  ende: string | null
  seed: string
  eigenerSeed: boolean
  /** Fehlt: gewöhnlicher Lauf */
  modus?: string
  /** Gruppen der besiegten Bosse. Fehlt: von der Fassung der Etappe 1 geschrieben */
  bosse?: string[]
}
export interface Gesehen {
  karten: string[]
  relikte: string[]
  maschinen: string[]
}
export interface Fortschritt {
  v: number
  punkte: number
  /** Geöffnete Pakete */
  pakete: string[]
  einfuehrung: boolean
  /** Kennungen der gezeigten Hinweise */
  hinweise: string[]
  gesehen: Gesehen
  /** Der neuste zuerst */
  letzte: LaufEintrag[]
  /** Kennungen der gezählten Läufe, die neuste zuerst */
  gezaehlt: string[]
  helden: Record<string, HeldStand>
  /** Freigeschaltete Hunde ausser Ronja */
  hunde: string[]
  /** Gruppen der je besiegten Bosse */
  bosse: string[]
  /** Beendete Läufe seit dem letzten neuen Hund */
  laeufeSeitHund: number
  /** Punkte des gezählten Tageslaufs je Datum (JJJJ-MM-TT) */
  tage: Record<string, number>
  /** Offen, aber noch nirgends gezeigt. Das Schlussbild streicht, wen man dort sah, der Titel die übrigen. */
  neueHunde: string[]
}

export const leererFortschritt = (): Fortschritt => ({
  v: FORTSCHRITT_FASSUNG,
  punkte: 0,
  pakete: [],
  einfuehrung: false,
  hinweise: [],
  gesehen: { karten: [], relikte: [], maschinen: [] },
  letzte: [],
  gezaehlt: [],
  helden: {},
  hunde: [],
  bosse: [],
  laeufeSeitHund: 0,
  tage: {},
  neueHunde: [],
})

// ---------- Abfragen ----------
export const heldStand = (f: Fortschritt, held: HeldId): HeldStand =>
  f.helden[held] ?? { laeufe: 0, siege: 0, beste: 0, gewonnen: null, punkte: 0, endlos: 0 }

/** Höchste wählbare Stufe: eine über der höchsten gewonnenen */
export function hoechsteStufe(f: Fortschritt, held: HeldId, obergrenze = HOECHSTE_STUFE): number {
  return Math.min(obergrenze, (heldStand(f, held).gewonnen ?? -1) + 1)
}

/** Wer als Nächstes dazukommt und nach wie vielen beendeten Läufen spätestens; null: Alle sind da. */
export function naechsterHund(f: Fortschritt): { held: HeldId; laeufe: number } | null {
  const held = HUNDEFOLGE.find((h) => !f.hunde.includes(h))
  return held ? { held, laeufe: Math.max(1, LAEUFE_JE_HUND - f.laeufeSeitHund) } : null
}

export const istOffen = (f: Fortschritt, held: HeldId): boolean => held === 'ronja' || f.hunde.includes(held)

/** Neue Gebiete, deren gewohnter Boss schon besiegt ist, für `gebiete` in neuerLauf */
export const offeneGebiete = (f: Fortschritt): GebietDef[] =>
  Object.values(GEBIETE).filter((g) => g.haken && f.bosse.includes(gewohnterBoss(g.akt) ?? ''))

const TAG = 'tag-'
/** `datum` als JJJJ-MM-TT; das Datum liest die Oberfläche. */
export const tagSeed = (datum: string): string => TAG + datum
/** null: kein Tageslauf */
const tagVon = (l: Lauf): string | null =>
  l.modus === 'tag' && l.seed.startsWith(TAG) ? l.seed.slice(TAG.length) : null
export const tagGespielt = (f: Fortschritt, datum: string): boolean => Object.hasOwn(f.tage, datum)

export const offenePakete = (f: Fortschritt): PaketDef[] => PAKETE.filter((p) => f.pakete.includes(p.id))

/** Karten und Relikte aus offenen Paketen, für `frei` in neuerLauf */
export const freieInhalte = (f: Fortschritt): string[] =>
  offenePakete(f).flatMap((p) => [...p.karten, ...p.relikte])

/** Die an der Gesamtsumme hängen. Eigene Pakete der Hunde öffnet erst, wer mit ihnen Punkte sammelt. */
const gemeinsame = (): PaketDef[] => PAKETE.filter((p) => p.held === undefined)

/** Die eigenen Pakete eines Hundes. Ronjas Pakete sind die gemeinsamen. */
const eigene = (held: HeldId): PaketDef[] => PAKETE.filter((p) => p.held === held)

/** Die Leiste zum nächsten Paket; null: alle offen. `anteil` in [0, 1]. Mit `held` die zu seinen eigenen. */
export function leiste(
  f: Fortschritt,
  held?: HeldId,
): { paket: PaketDef; von: number; bis: number; anteil: number; stand: number } | null {
  const reihe = held ? eigene(held) : gemeinsame()
  const stand = held ? heldStand(f, held).punkte : f.punkte
  const paket = reihe.find((p) => !f.pakete.includes(p.id))
  if (!paket) return null
  const von = Math.max(0, ...reihe.filter((p) => f.pakete.includes(p.id)).map((p) => p.punkte))
  const bis = paket.punkte
  const anteil = bis > von ? Math.min(1, Math.max(0, (stand - von) / (bis - von))) : 1
  return { paket, von, bis, anteil, stand }
}

/** Alle gemeinsamen Pakete und die eigenen dieses Hundes */
export const allesOffen = (f: Fortschritt, held: HeldId): boolean =>
  leiste(f) === null && leiste(f, held) === null

/** Letzte Läufe ohne alles, was diese Fassung nicht kennt: Der Stand kann aus einer anderen stammen. */
export function zeigbareLaeufe(f: Fortschritt): LaufEintrag[] {
  return f.letzte
    .filter((e) => Object.hasOwn(HELDEN, e.held))
    .map((e) => ({
      ...e,
      deck: e.deck.filter((k) => Object.hasOwn(KARTEN, k.id)),
      relikte: e.relikte.filter((id) => Object.hasOwn(RELIKTE, id)),
      ende: e.ende === AUFGEGEBEN || (e.ende !== null && Object.hasOwn(MASCHINEN, e.ende)) ? e.ende : null,
    }))
}

// ---------- Änderungen ----------
export const einfuehrungGesehen = (f: Fortschritt): Fortschritt =>
  f.einfuehrung ? f : { ...f, einfuehrung: true }

export const hinweisGesehen = (f: Fortschritt, id: string): Fortschritt =>
  f.hinweise.includes(id) ? f : { ...f, hinweise: [...f.hinweise, id] }

/** Einführung und alle Hinweise beginnen von vorn. */
export const hinweiseVonVorn = (f: Fortschritt): Fortschritt =>
  f.einfuehrung || f.hinweise.length > 0 ? { ...f, einfuehrung: false, hinweise: [] } : f

export const neueHundeGezeigt = (f: Fortschritt, gezeigt: readonly string[]): Fortschritt =>
  f.neueHunde.some((h) => gezeigt.includes(h))
    ? { ...f, neueHunde: f.neueHunde.filter((h) => !gezeigt.includes(h)) }
    : f

export function merkeGesehen(f: Fortschritt, neu: Partial<Gesehen>): Fortschritt {
  const dazu = (art: keyof Gesehen) => [...new Set([...f.gesehen[art], ...(neu[art] ?? [])])]
  const gesehen = {
    ...f.gesehen,
    karten: dazu('karten'),
    relikte: dazu('relikte'),
    maschinen: dazu('maschinen'),
  }
  const gleich = (['karten', 'relikte', 'maschinen'] as const).every(
    (art) => gesehen[art].length === f.gesehen[art].length,
  )
  return gleich ? f : { ...f, gesehen }
}

/** Merkt alles, was der Lauf im Augenblick zeigt: Deck, Lohn, Auslage, Kiste, Kampf. */
export function seheLauf(f: Fortschritt, l: Lauf): Fortschritt {
  const karten = l.deck.map((k) => k.id)
  const relikte = l.relikte.map((r) => r.id)
  for (const p of l.lohn?.posten ?? []) {
    if (p?.art === 'karte') karten.push(...p.wahl.map((k) => k.id))
    else if (p?.art === 'relikt') relikte.push(p.id)
    else if (p?.art === 'reliktWahl') relikte.push(...p.wahl)
  }
  for (const w of l.stand?.waren ?? []) {
    if (w.art === 'karte') karten.push(w.id)
    else if (w.art === 'relikt') relikte.push(w.id)
  }
  if (l.kiste?.relikt) relikte.push(l.kiste.relikt)
  const k = l.kampf
  if (k) {
    const stapel = [k.hand, k.zug, k.ablage, k.verbraucht, ...k.gegner.map((g) => g.eingesaugt?.karten ?? [])]
    karten.push(...stapel.flat().map((c) => c.id))
  }
  return merkeGesehen(f, { karten, relikte, maschinen: k?.gegner.map((g) => g.id) })
}

export interface Abschluss {
  fortschritt: Fortschritt
  /** false: Dieser Lauf war schon gezählt. */
  gezaehlt: boolean
  /** Punkte dieses Laufs */
  punkte: number
  /** Neu geöffnete Pakete */
  pakete: string[]
  /** Neu geöffnete Stufe */
  stufe: number | null
  /** Neue Hunde und Gebiete */
  hunde: HeldId[]
  gebiete: string[]
  /** Nur nach dem Endlos: geschaffte Reihen, und ob das mehr sind als je zuvor */
  endlos: { reihen: number; rekord: boolean } | null
}

/** Ohne Kennung unterscheidet wenigstens der Endstand die Läufe. */
const kennungVon = (l: Lauf): string =>
  l.kennung ?? JSON.stringify([l.seed, l.held, l.stufe, l.phase, l.akt, l.reihe, l.knochen, l.zaehler])

/** Öffnet der Reihe nach, was die Punkte erlauben. Eine gehobene Schwelle schliesst nichts mehr. */
function oeffnePakete(reihe: PaketDef[], offen: string[], stand: number): string[] {
  const neu: string[] = []
  for (const p of reihe) {
    if (offen.includes(p.id)) continue
    if (p.punkte > stand) break
    neu.push(p.id)
  }
  return neu
}

type Freischaltung = Pick<Fortschritt, 'hunde' | 'bosse' | 'laeufeSeitHund'>
/** Je neuem Boss ein Hund; kam lange keiner, trotzdem einer. Aufgeben zählt nicht als beendeter Lauf. */
function schalteFrei(f: Fortschritt, l: Lauf): Freischaltung & { neu: HeldId[] } {
  const bosse = [...new Set([...f.bosse, ...besiegteBosse(l)])]
  const rest = HUNDEFOLGE.filter((h) => !f.hunde.includes(h))
  const laeufe = f.laeufeSeitHund + (l.ende === AUFGEGEBEN ? 0 : 1)
  const neueBosse = bosse.length - f.bosse.length
  const neu = rest.slice(0, neueBosse > 0 ? neueBosse : laeufe >= LAEUFE_JE_HUND ? 1 : 0)
  return { bosse, hunde: [...f.hunde, ...neu], laeufeSeitHund: neu.length > 0 ? 0 : laeufe, neu }
}

/** Der Sieg ist schon gebucht. Aus dem Endlos bleibt nur der Rekord. */
function beendeEndlos(f: Fortschritt, l: Lauf): Abschluss {
  const reihen = endlosReihen(l)
  const held = heldStand(f, l.held)
  const rekord = !l.eigenerSeed && reihen > held.endlos
  return {
    fortschritt: rekord ? { ...f, helden: { ...f.helden, [l.held]: { ...held, endlos: reihen } } } : f,
    gezaehlt: rekord,
    ...NICHTS,
    punkte: punkte(l),
    endlos: { reihen, rekord },
  }
}
const NICHTS = { pakete: [], stufe: null, hunde: [], gebiete: [], endlos: null }

/** Zählt einen beendeten oder aufgegebenen Lauf, jeden nur einmal. Vom Tageslauf zählt je Datum nur der erste. `jetzt` in Millisekunden seit 1970 */
export function beendeLauf(f: Fortschritt, l: Lauf, jetzt: number, obergrenze = HOECHSTE_STUFE): Abschluss {
  if (l.modus === 'endlos') return beendeEndlos(f, l)
  const kennung = kennungVon(l)
  const summe = punkte(l)
  if (f.gezaehlt.includes(kennung)) return { ...NICHTS, fortschritt: f, gezaehlt: false, punkte: summe }
  const sieg = l.phase === 'sieg'
  const tag = tagVon(l)
  // Auch wenn er als erster begann: Ein anderer Tab kann den Tag inzwischen gezählt haben.
  const ohneWertung = l.eigenerSeed || (tag !== null && tagGespielt(f, tag))
  const eintrag: LaufEintrag = {
    kennung,
    zeit: jetzt,
    held: l.held,
    stufe: l.stufe,
    punkte: summe,
    sieg,
    akt: l.akt,
    reihe: l.reihe,
    deck: l.deck.map(({ id, plus }) => ({ id, plus })),
    relikte: l.relikte.map((r) => r.id),
    ende: l.ende,
    seed: l.seed,
    eigenerSeed: ohneWertung,
    ...(l.modus ? { modus: l.modus } : {}),
    bosse: besiegteBosse(l),
  }
  const mitEintrag: Fortschritt = {
    ...f,
    letzte: [eintrag, ...f.letzte].slice(0, LETZTE_LAEUFE),
    gezaehlt: [kennung, ...f.gezaehlt].slice(0, KENNUNGEN),
  }
  if (ohneWertung) return { ...NICHTS, fortschritt: mitEintrag, gezaehlt: true, punkte: summe }

  const held = heldStand(f, l.held)
  const pakete = [
    ...oeffnePakete(gemeinsame(), f.pakete, f.punkte + summe),
    ...oeffnePakete(eigene(l.held), f.pakete, held.punkte + summe),
  ]
  const { neu: hunde, ...frei } = schalteFrei(f, l)
  const fortschritt: Fortschritt = {
    ...mitEintrag,
    punkte: f.punkte + summe,
    pakete: [...f.pakete, ...pakete],
    ...frei,
    neueHunde: [...f.neueHunde, ...hunde],
    ...(tag === null ? {} : { tage: { ...f.tage, [tag]: summe } }),
    helden: {
      ...f.helden,
      [l.held]: {
        ...held,
        laeufe: held.laeufe + 1,
        siege: held.siege + (sieg ? 1 : 0),
        beste: Math.max(held.beste, summe),
        punkte: held.punkte + summe,
        // Der Tageslauf läuft immer auf Stufe 1, auch mit Hunden, die dort noch nicht sind: Er öffnet keine.
        gewonnen: sieg && tag === null ? Math.max(held.gewonnen ?? 0, l.stufe) : held.gewonnen,
      },
    },
  }
  const stufe = hoechsteStufe(fortschritt, l.held, obergrenze)
  const neu = stufe > hoechsteStufe(f, l.held, obergrenze)
  const vorher = offeneGebiete(f)
  const gebiete = offeneGebiete(fortschritt).filter((g) => !vorher.includes(g))
  return {
    fortschritt,
    gezaehlt: true,
    punkte: summe,
    pakete,
    stufe: neu ? stufe : null,
    hunde,
    gebiete: gebiete.map((g) => g.id),
    endlos: null,
  }
}

// ---------- Lesen ----------
export type Roh = Record<string, unknown>
/** UMWANDLUNGEN[n] macht aus Fassung n die Fassung n + 1. */
export const UMWANDLUNGEN: Record<number, (alt: Roh) => Roh> = {}

export const istObjekt = (x: unknown): x is Roh => typeof x === 'object' && x !== null && !Array.isArray(x)
const istText = (x: unknown): x is string => typeof x === 'string'
const istJaNein = (x: unknown): x is boolean => typeof x === 'boolean'
const istAnzahl = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0

function istEintrag(x: unknown): x is LaufEintrag {
  if (!istObjekt(x)) return false
  return (
    [x.kennung, x.held, x.seed].every(istText) &&
    [x.zeit, x.stufe, x.punkte, x.akt, x.reihe].every(istAnzahl) &&
    typeof x.sieg === 'boolean' &&
    typeof x.eigenerSeed === 'boolean' &&
    (x.ende === null || istText(x.ende)) &&
    Array.isArray(x.relikte) &&
    x.relikte.every(istText) &&
    Array.isArray(x.deck) &&
    x.deck.every((k) => istObjekt(k) && istText(k.id) && typeof k.plus === 'boolean')
  )
}

/** Stand aus Etappe 1: Bosse und Hunde ergeben sich aus dem, was er über die Läufe weiss (docs/spec-hunde.md §17). */
function leiteAb(
  helden: Record<string, HeldStand>,
  letzte: LaufEintrag[],
): { bosse: string[]; hunde: string[] } {
  const ronja = helden.ronja
  const weit = Math.max(0, ...letzte.filter((e) => !e.eigenerSeed).map((e) => e.akt))
  const besiegt = ronja && ronja.siege > 0 ? 3 : Math.min(2, Math.max(0, weit - 1))
  const bosse = [1, 2, 3].slice(0, besiegt).flatMap((akt) => gewohnterBoss(akt) ?? [])
  const laeufe = Object.values(helden).reduce((summe, h) => summe + h.laeufe, 0)
  return { bosse, hunde: HUNDEFOLGE.slice(0, Math.max(besiegt, Math.floor(laeufe / LAEUFE_JE_HUND))) }
}

/**
 * Bosse aus Läufen, die ein Tab der Etappe 1 nach dem Update noch zählte: Er führt `bosse` nicht nach. Seine Einträge
 * erkennt man am fehlenden Feld. Es kommt nur dazu; nach dem nächsten Schreiben ist nichts mehr nachzutragen.
 */
function trageNach(letzte: LaufEintrag[], bosse: string[]): string[] {
  const akte = letzte
    .filter((e) => e.bosse === undefined && !e.eigenerSeed)
    .map((e) => (e.sieg ? 3 : Math.min(2, e.akt - 1)))
  return [1, 2, 3]
    .slice(0, Math.max(0, ...akte))
    .flatMap((akt) => gewohnterBoss(akt) ?? [])
    .filter((b) => !bosse.includes(b))
}

/**
 * Liest Feld für Feld und rettet, was brauchbar ist. Unbekannte Felder und ids bleiben für neuere Fassungen stehen.
 * null: gar kein Fortschritt. `neuer`: von einer neueren Fassung, darf nicht überschrieben werden.
 * `gerettet`: Etwas war unbrauchbar und fehlt jetzt. Fehlende Felder zählen nicht, ein Update kann neue bringen.
 */
export function liesFortschritt(
  x: unknown,
  fassung = FORTSCHRITT_FASSUNG,
  kette = UMWANDLUNGEN,
): { wert: Fortschritt; neuer: boolean; gerettet: boolean } | null {
  if (!istObjekt(x)) return null
  let gerettet = !istAnzahl(x.v) || x.v === 0
  const nimm = <T>(y: unknown, ok: (y: unknown) => y is T, leer: T): T => {
    if (y === undefined) return leer
    if (ok(y)) return y
    gerettet = true
    return leer
  }
  const anzahl = (y: unknown) => nimm(y, istAnzahl, 0)
  const liste = <T>(y: unknown, ok: (y: unknown) => y is T): T[] => {
    const alle = nimm<unknown[]>(y, Array.isArray, [])
    const gut = alle.filter(ok)
    if (gut.length < alle.length) gerettet = true
    return gut
  }
  const texte = (y: unknown) => [...new Set(liste(y, istText))]
  const von = istAnzahl(x.v) && x.v > 0 ? x.v : 1
  let roh = x
  for (let v = von; v < fassung; v++) roh = kette[v]?.(roh) ?? roh
  const gesehen = nimm(roh.gesehen, istObjekt, {})
  const helden: Record<string, HeldStand> = {}
  for (const [id, y] of Object.entries(nimm(roh.helden, istObjekt, {}))) {
    const h = nimm<Roh | null>(y, istObjekt, null)
    if (!h) continue
    helden[id] = {
      ...h,
      laeufe: anzahl(h.laeufe),
      siege: anzahl(h.siege),
      beste: anzahl(h.beste),
      gewonnen: h.gewonnen === null ? null : nimm<number | null>(h.gewonnen, istAnzahl, null),
      // In Etappe 1 gehörten alle Punkte Ronja.
      punkte: h.punkte === undefined && id === 'ronja' ? anzahl(roh.punkte) : anzahl(h.punkte),
      endlos: anzahl(h.endlos),
    }
  }
  const letzte = liste(roh.letzte, istEintrag).slice(0, LETZTE_LAEUFE)
  const tage = Object.entries(nimm(roh.tage, istObjekt, {})).filter(([, n]) => nimm(n, istAnzahl, -1) >= 0)
  // Auch wenn nur eines der beiden fehlt oder unlesbar ist: Lieber ableiten als verlieren.
  const abgeleitet = leiteAb(helden, letzte)
  const stehtDa = (y: unknown, sonst: string[]) => (texte(y), Array.isArray(y) ? texte(y) : sonst)
  const standHunde = stehtDa(roh.hunde, abgeleitet.hunde)
  const standBosse = stehtDa(roh.bosse, abgeleitet.bosse)
  // Fehlen die Felder ganz, ist das eben Abgeleitete schon vollständig.
  const spaet = Array.isArray(roh.hunde) && Array.isArray(roh.bosse) ? trageNach(letzte, standBosse) : []
  const spaeteHunde = HUNDEFOLGE.filter((h) => !standHunde.includes(h)).slice(0, spaet.length)
  const wert: Fortschritt = {
    ...roh,
    v: Math.max(von, fassung),
    punkte: anzahl(roh.punkte),
    pakete: texte(roh.pakete),
    einfuehrung: nimm(roh.einfuehrung, istJaNein, false),
    hinweise: texte(roh.hinweise),
    gesehen: {
      ...gesehen,
      karten: texte(gesehen.karten),
      relikte: texte(gesehen.relikte),
      maschinen: texte(gesehen.maschinen),
    },
    letzte,
    gezaehlt: texte(roh.gezaehlt),
    helden,
    hunde: [...standHunde, ...spaeteHunde],
    bosse: [...standBosse, ...spaet],
    laeufeSeitHund: spaeteHunde.length > 0 ? 0 : anzahl(roh.laeufeSeitHund),
    tage: Object.fromEntries(tage) as Record<string, number>,
    neueHunde: [
      ...(roh.neueHunde === undefined && roh.hunde === undefined ? standHunde : texte(roh.neueHunde)),
      ...spaeteHunde,
    ],
  }
  return { wert, neuer: von > fassung, gerettet }
}
