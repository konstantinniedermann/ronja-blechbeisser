// Was über die Läufe hinaus bleibt: Punkte, Pakete, Stufen, Sammlung, letzte Läufe. Nur reine Funktionen;
// speicher.ts liest und schreibt. Ändert sich nichts, kommt dasselbe Objekt zurück.
import { HELDEN, KARTEN, MASCHINEN, PAKETE, RELIKTE } from '../daten/index.ts'
import { AUFGEGEBEN } from '../sim/lauf.ts'
import { punkte } from '../sim/punkte.ts'
import type { HeldId, Lauf, PaketDef } from '../sim/typen.ts'

/** Nur bei unverträglichen Änderungen erhöhen und in UMWANDLUNGEN den Schritt dazu ergänzen. Neue Felder brauchen das nicht. */
export const FORTSCHRITT_FASSUNG = 1
export const LETZTE_LAEUFE = 20
export const HOECHSTE_STUFE = 10
/** So viele Kennungen bleiben, damit ein alter Tab einen Lauf nicht nochmals zählt. */
const KENNUNGEN = 200

export interface HeldStand {
  laeufe: number
  siege: number
  /** Meiste Punkte in einem Lauf */
  beste: number
  /** Höchste gewonnene Stufe; null: noch kein Sieg */
  gewonnen: number | null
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
  gesehen: Gesehen
  /** Der neuste zuerst */
  letzte: LaufEintrag[]
  /** Kennungen der gezählten Läufe, die neuste zuerst */
  gezaehlt: string[]
  helden: Record<string, HeldStand>
}

export const leererFortschritt = (): Fortschritt => ({
  v: FORTSCHRITT_FASSUNG,
  punkte: 0,
  pakete: [],
  einfuehrung: false,
  gesehen: { karten: [], relikte: [], maschinen: [] },
  letzte: [],
  gezaehlt: [],
  helden: {},
})

// ---------- Abfragen ----------
export const heldStand = (f: Fortschritt, held: HeldId): HeldStand =>
  f.helden[held] ?? { laeufe: 0, siege: 0, beste: 0, gewonnen: null }

/** Höchste wählbare Stufe: eine über der höchsten gewonnenen */
export function hoechsteStufe(f: Fortschritt, held: HeldId, obergrenze = HOECHSTE_STUFE): number {
  return Math.min(obergrenze, (heldStand(f, held).gewonnen ?? -1) + 1)
}

export const offenePakete = (f: Fortschritt): PaketDef[] => PAKETE.filter((p) => f.pakete.includes(p.id))

/** Karten und Relikte aus offenen Paketen, für `frei` in neuerLauf */
export const freieInhalte = (f: Fortschritt): string[] =>
  offenePakete(f).flatMap((p) => [...p.karten, ...p.relikte])

/** Die an der Gesamtsumme hängen. Eigene Pakete der Hunde öffnet erst, wer mit ihnen Punkte sammelt. */
const gemeinsame = (): PaketDef[] => PAKETE.filter((p) => p.held === undefined)

/** Die Leiste zum nächsten Paket; null: alle offen. `anteil` in [0, 1] */
export function leiste(f: Fortschritt): { paket: PaketDef; von: number; bis: number; anteil: number } | null {
  const paket = gemeinsame().find((p) => !f.pakete.includes(p.id))
  if (!paket) return null
  const von = Math.max(
    0,
    ...offenePakete(f)
      .filter((p) => p.held === undefined)
      .map((p) => p.punkte),
  )
  const bis = paket.punkte
  const anteil = bis > von ? Math.min(1, Math.max(0, (f.punkte - von) / (bis - von))) : 1
  return { paket, von, bis, anteil }
}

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
}

/** Ohne Kennung unterscheidet wenigstens der Endstand die Läufe. */
const kennungVon = (l: Lauf): string =>
  l.kennung ?? JSON.stringify([l.seed, l.held, l.stufe, l.phase, l.akt, l.reihe, l.knochen, l.zaehler])

/** Öffnet der Reihe nach, was die Punkte erlauben. Eine gehobene Schwelle schliesst nichts mehr. */
function oeffnePakete(offen: string[], stand: number): string[] {
  const neu: string[] = []
  for (const p of gemeinsame()) {
    if (offen.includes(p.id)) continue
    if (p.punkte > stand) break
    neu.push(p.id)
  }
  return neu
}

/** Zählt einen beendeten oder aufgegebenen Lauf, jeden nur einmal. `jetzt` in Millisekunden seit 1970 */
export function beendeLauf(f: Fortschritt, l: Lauf, jetzt: number, obergrenze = HOECHSTE_STUFE): Abschluss {
  const kennung = kennungVon(l)
  const summe = punkte(l)
  if (f.gezaehlt.includes(kennung))
    return { fortschritt: f, gezaehlt: false, punkte: summe, pakete: [], stufe: null }
  const sieg = l.phase === 'sieg'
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
    eigenerSeed: l.eigenerSeed,
  }
  const mitEintrag: Fortschritt = {
    ...f,
    letzte: [eintrag, ...f.letzte].slice(0, LETZTE_LAEUFE),
    gezaehlt: [kennung, ...f.gezaehlt].slice(0, KENNUNGEN),
  }
  if (l.eigenerSeed)
    return { fortschritt: mitEintrag, gezaehlt: true, punkte: summe, pakete: [], stufe: null }

  const held = heldStand(f, l.held)
  const pakete = oeffnePakete(f.pakete, f.punkte + summe)
  const fortschritt: Fortschritt = {
    ...mitEintrag,
    punkte: f.punkte + summe,
    pakete: [...f.pakete, ...pakete],
    helden: {
      ...f.helden,
      [l.held]: {
        ...held,
        laeufe: held.laeufe + 1,
        siege: held.siege + (sieg ? 1 : 0),
        beste: Math.max(held.beste, summe),
        gewonnen: sieg ? Math.max(held.gewonnen ?? 0, l.stufe) : held.gewonnen,
      },
    },
  }
  const stufe = hoechsteStufe(fortschritt, l.held, obergrenze)
  const neu = stufe > hoechsteStufe(f, l.held, obergrenze)
  return { fortschritt, gezaehlt: true, punkte: summe, pakete, stufe: neu ? stufe : null }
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
    }
  }
  const wert: Fortschritt = {
    ...roh,
    v: Math.max(von, fassung),
    punkte: anzahl(roh.punkte),
    pakete: texte(roh.pakete),
    einfuehrung: nimm(roh.einfuehrung, istJaNein, false),
    gesehen: {
      ...gesehen,
      karten: texte(gesehen.karten),
      relikte: texte(gesehen.relikte),
      maschinen: texte(gesehen.maschinen),
    },
    letzte: liste(roh.letzte, istEintrag).slice(0, LETZTE_LAEUFE),
    gezaehlt: texte(roh.gezaehlt),
    helden,
  }
  return { wert, neuer: von > fassung, gerettet }
}
