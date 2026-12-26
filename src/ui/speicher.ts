// Schmale Schicht über localStorage: Zwischenstand, Fortschritt, Einstellungen. Wirft nie; geht das Speichern nicht,
// bleibt alles im Tab.
//
// Zwei Tabs: Der Zwischenstand liegt in einem Umschlag mit Schreibzähler. Geschrieben wird nur, wenn dort noch liegt,
// was dieser Tab zuletzt gelesen oder geschrieben hat; sonst ist er überholt, bis er neu lädt. Auch ein verworfener
// Lauf hinterlässt einen Umschlag, damit ihn ein alter Tab nicht zurückholt. Fortschritt und Einstellungen werden nie
// als Ganzes überschrieben: Jede Änderung wird auf den frisch gelesenen Stand angewendet.
import type { Lauf } from '../sim/typen.ts'
import type { Ablage } from './ablage.ts'
import {
  beendeLauf,
  istObjekt,
  leererFortschritt,
  liesFortschritt,
  seheLauf,
  type Abschluss,
  type Fortschritt,
  type Roh,
} from './fortschritt.ts'
import { pruefeLauf, type Grund } from './laufpruefung.ts'

export const SCHLUESSEL = {
  lauf: 'ronja-blechbeisser:lauf',
  fortschritt: 'ronja-blechbeisser:fortschritt',
  /** Rohtext eines beschädigten Fortschritts, abgelegt vor dem Überschreiben */
  fortschrittDefekt: 'ronja-blechbeisser:fortschritt-defekt',
  einstellungen: 'ronja-blechbeisser:einstellungen',
} as const

// ---------- Einstellungen ----------
export interface Einstellungen {
  musik: boolean
  klaenge: boolean
  schnell: boolean
  /** Einführung und Erklärungen für Neulinge */
  hinweise: boolean
  wenigerBewegung: 'system' | 'an' | 'aus'
}
function liesEinstellungen(x: unknown): { wert: Einstellungen; neuer: boolean } | null {
  if (!istObjekt(x)) return null
  const { musik, klaenge, schnell, hinweise, wenigerBewegung: w } = x
  const wert: Einstellungen = {
    ...x,
    musik: musik !== false,
    klaenge: klaenge !== false,
    schnell: schnell === true,
    hinweise: hinweise !== false,
    wenigerBewegung: w === 'an' || w === 'aus' ? w : 'system',
  }
  return { wert, neuer: false }
}

// ---------- Speicher ----------
export type { Ablage }
/**
 * `gut`: gespeichert. `nurHier`: nur in diesem Tab. `ueberholt`: anderswo weitergespielt, nichts geschrieben.
 * `ungeladen`: Es liegt ein Stand da, den dieser Tab nie geladen hat; nichts geschrieben, zuerst `ladeLauf`.
 */
export type Stand = 'gut' | 'nurHier' | 'ueberholt' | 'ungeladen'
export type Hinweis = 'voll' | 'gesperrt' | 'neuereFassung' | 'fortschrittDefekt'

export interface Speicher {
  /** Lauf zum Weiterspielen; null: keiner da. Hebt «überholt» auf: Danach gilt der geladene Stand. */
  ladeLauf(): { lauf: Lauf } | { verworfen: Grund } | null
  /** Gibt dem neuen Lauf seine Kennung. Weitergespielt wird mit dem zurückgegebenen Lauf. */
  beginneLauf(l: Lauf): { lauf: Lauf; stand: Stand }
  /** Nach jedem Befehl, auch nach dem letzten. Merkt zugleich, was in der Sammlung neu ist. */
  speichereLauf(l: Lauf): Stand
  /** Zählt den beendeten Lauf, darf mehrmals kommen. null: überholt (der andere Tab zählt ihn) oder nie geladen. */
  beendeLauf(l: Lauf, jetzt: number, obergrenze?: number): Abschluss | null
  /** Nach dem Schlussbild: Es gibt keinen Lauf mehr zum Weiterspielen. */
  verwerfeLauf(): Stand
  /** Anderswo weitergespielt? */
  ueberholt(): boolean
  fortschritt(): Fortschritt
  /** `f` muss rein sein: Klappt das Schreiben nicht, läuft sie später nochmals auf dem dann neusten Stand. */
  aendereFortschritt(f: (alt: Fortschritt) => Fortschritt): Fortschritt
  einstellungen(): Einstellungen
  setzeEinstellungen(teil: Partial<Einstellungen>): Einstellungen
  /** Nächster noch nicht gezeigter Hinweis, jede Art höchstens einmal */
  hinweis(): Hinweis | null
}

export interface SpeicherWahl {
  /** Schon der Zugriff auf localStorage kann werfen, darum eine Funktion. */
  ablage?: () => Ablage
  /** Meldet `storage` und die Rückkehr in den Tab. */
  fenster?: Pick<EventTarget, 'addEventListener'>
  /** Einmal, sobald ein anderer Tab weitergespielt hat, bis zum nächsten `ladeLauf` */
  beiUeberholt?: () => void
}

const neueKennung = () =>
  Date.now().toString(36) + '-' + Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(36)

const istVoll = (f: unknown) =>
  f instanceof DOMException && ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'].includes(f.name)

function entziffere(roh: string): unknown {
  try {
    return JSON.parse(roh)
  } catch {
    return undefined
  }
}

export function erstelleSpeicher(o: SpeicherWahl = {}): Speicher {
  const ablage = o.ablage ?? (() => localStorage)

  const hinweise: Hinweis[] = []
  const gemeldet = new Set<Hinweis>()
  const melde = (h: Hinweis) => {
    if (gemeldet.has(h)) return
    gemeldet.add(h)
    hinweise.push(h)
  }

  /** undefined: kein Zugriff */
  function lies(k: string): string | null | undefined {
    try {
      return ablage().getItem(k)
    } catch {
      melde('gesperrt')
      return undefined
    }
  }
  function schreibe(k: string, roh: string): boolean {
    try {
      ablage().setItem(k, roh)
      return true
    } catch (f) {
      melde(istVoll(f) ? 'voll' : 'gesperrt')
      return false
    }
  }

  /** Stand, den mehrere Tabs gemeinsam ändern */
  function akte<T>(
    k: string,
    leer: T,
    form: (x: unknown) => { wert: T; neuer: boolean; gerettet?: boolean } | null,
    defekt?: { hinweis: Hinweis; schluessel: string },
  ) {
    /** Letzter lesbarer Stand und der Text dazu */
    let grund = leer
    let grundRoh: string | null = null
    /** false: Der Stand liess sich nicht lesen oder stammt von einer neueren Fassung. Dann nie schreiben. */
    let schreibbar = false
    /** Beschädigter Text, der vor dem nächsten Schreiben beiseitekommt */
    let defektRoh: string | null = null
    /** Änderungen, die noch nicht gespeichert sind */
    let offen: ((alt: T) => T)[] = []

    function lesGrund(): void {
      const roh = lies(k)
      schreibbar = roh !== undefined
      if (roh === undefined) return
      defektRoh = null
      if (roh === null) {
        grund = leer
        grundRoh = null
        return
      }
      if (roh === grundRoh) return
      const x = form(entziffere(roh))
      if (x) grund = x.wert
      if (x?.neuer) {
        schreibbar = false
        melde('neuereFassung')
      } else if (defekt && (!x || x.gerettet)) {
        defektRoh = roh
        melde(defekt.hinweis)
      } else if (x) grundRoh = roh
    }
    function hole(): T {
      lesGrund()
      return offen.reduce((alt, f) => f(alt), grund)
    }
    function aendere(f: (alt: T) => T): T {
      const alt = hole()
      const neu = f(alt)
      if (neu !== alt) offen.push(f)
      if (offen.length > 0 && schreibbar) {
        if (defekt && defektRoh !== null) schreibe(defekt.schluessel, defektRoh)
        const roh = JSON.stringify(neu)
        if (schreibe(k, roh)) {
          grund = neu
          grundRoh = roh
          offen = []
        }
      }
      return neu
    }
    return { hole, aendere }
  }
  const fortschritt = akte(SCHLUESSEL.fortschritt, leererFortschritt(), liesFortschritt, {
    hinweis: 'fortschrittDefekt',
    schluessel: SCHLUESSEL.fortschrittDefekt,
  })
  const einstellungen = akte(SCHLUESSEL.einstellungen, liesEinstellungen({})!.wert, liesEinstellungen)

  // ---------- Zwischenstand ----------
  /** Umschlag, den dieser Tab zuletzt gelesen oder geschrieben hat */
  let bekannt: string | null = null
  /** Erst danach darf dieser Tab einen vorhandenen Umschlag ersetzen. */
  let geladen = false
  let zaehler = 0
  let ueberholt = false
  /** Neuer als das Gespeicherte, weil das Schreiben nicht ging */
  let nurHier: { lauf: Lauf | null } | null = null

  /** Darf dieser Tab schreiben? `gut`: ja. `nurHier`: Es lässt sich nicht nachsehen, also nein. */
  function lage(): Stand {
    if (ueberholt) return 'ueberholt'
    const roh = lies(SCHLUESSEL.lauf)
    if (roh === undefined) return 'nurHier'
    // Nichts da: Die Browserdaten wurden gelöscht. Ein anderer Tab hinterlässt immer einen Umschlag.
    if (roh === null || roh === bekannt) return 'gut'
    if (!geladen) return 'ungeladen'
    ueberholt = true
    o.beiUeberholt?.()
    return 'ueberholt'
  }

  function lege(lauf: Lauf | null): Stand {
    const stand = lage()
    if (stand === 'ueberholt' || stand === 'ungeladen') return stand
    geladen = true
    const roh = JSON.stringify({ zaehler: ++zaehler, lauf })
    if (stand === 'nurHier' || !schreibe(SCHLUESSEL.lauf, roh)) {
      nurHier = { lauf }
      return 'nurHier'
    }
    bekannt = roh
    nurHier = null
    return 'gut'
  }

  function ladeLauf(): ReturnType<Speicher['ladeLauf']> {
    const roh = lies(SCHLUESSEL.lauf)
    geladen = true
    ueberholt = false
    // Unlesbar: `bekannt` bleibt, damit ein fremder Stand später noch auffällt.
    if (roh === undefined || (nurHier && (roh === null || roh === bekannt)))
      return nurHier?.lauf ? { lauf: nurHier.lauf } : null
    nurHier = null
    bekannt = roh
    if (roh === null) return null
    const umschlag = entziffere(roh)
    const { zaehler: z, lauf }: Roh = istObjekt(umschlag) ? umschlag : {}
    const ganz = Number.isSafeInteger(z)
    if (ganz) zaehler = z as number
    if (ganz && lauf === null) return null
    const grund = ganz ? pruefeLauf(lauf) : 'beschaedigt'
    if (grund === null) return { lauf: lauf as Lauf }
    if (grund === 'beschaedigt' || grund === 'aelter') lege(null)
    return { verworfen: grund }
  }

  function speichereLauf(l: Lauf): Stand {
    const stand = lege(l)
    if (stand === 'gut' || stand === 'nurHier') fortschritt.aendere((f) => seheLauf(f, l))
    return stand
  }

  const fenster = o.fenster ?? (typeof window === 'undefined' ? undefined : window)
  // Eingefrorene Tabs verpassen `storage`; `visibilitychange` steigt bis zum Fenster auf.
  for (const art of ['storage', 'pageshow', 'visibilitychange'])
    fenster?.addEventListener(art, () => void lage())

  return {
    ladeLauf,
    speichereLauf,
    beginneLauf(l) {
      const lauf = { ...l, kennung: neueKennung() }
      return { lauf, stand: speichereLauf(lauf) }
    },
    beendeLauf(l, jetzt, obergrenze) {
      if (['ueberholt', 'ungeladen'].includes(lage())) return null
      let abschluss: Abschluss | null = null
      fortschritt.aendere((f) => {
        const a = beendeLauf(f, l, jetzt, obergrenze)
        abschluss ??= a
        return a.fortschritt
      })
      return abschluss
    },
    verwerfeLauf: () => lege(null),
    ueberholt: () => lage() === 'ueberholt',
    fortschritt: fortschritt.hole,
    aendereFortschritt: fortschritt.aendere,
    einstellungen: einstellungen.hole,
    setzeEinstellungen: (teil) => einstellungen.aendere((alt) => ({ ...alt, ...teil })),
    hinweis: () => hinweise.shift() ?? null,
  }
}
