// Schmale Schicht über localStorage: Zwischenstand, Fortschritt, Einstellungen. Wirft nie; geht das Speichern nicht,
// bleibt alles im Tab.
//
// Zwei Tabs: Der Zwischenstand liegt in einem Umschlag mit Schreibzähler. Geschrieben wird nur, wenn dort noch liegt,
// was dieser Tab zuletzt gelesen oder geschrieben hat; sonst ist er überholt, bis er neu lädt. Auch ein verworfener
// Lauf hinterlässt einen Umschlag, damit ihn ein alter Tab nicht zurückholt. Fortschritt und Einstellungen werden nie
// als Ganzes überschrieben: Jede Änderung wird auf den frisch gelesenen Stand angewendet.
import { GRUPPEN, HELDEN, KARTEN, LECKERLI, MASCHINEN, RELIKTE, SPUREN, ZUSTAENDE } from '../daten/index.ts'
import { FASSUNG } from '../sim/lauf.ts'
import type {
  Auftrag,
  Baustein,
  Bedingung,
  DeckWahl,
  Gegner,
  Kampf,
  Karte,
  Knoten,
  Lauf,
  LohnPosten,
  OffeneWahl,
  Phase,
  Relikt,
  Ware,
  Zaehler,
  Zahl,
  Ziel,
} from '../sim/typen.ts'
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

export const SCHLUESSEL = {
  lauf: 'ronja-blechbeisser:lauf',
  fortschritt: 'ronja-blechbeisser:fortschritt',
  einstellungen: 'ronja-blechbeisser:einstellungen',
} as const

// ---------- Prüfung eines gespeicherten Laufs ----------
/** `neuer` und `unbekannt` können von einer neueren Fassung in einem anderen Tab stammen und bleiben darum liegen. */
export type Grund = 'beschaedigt' | 'aelter' | 'neuer' | 'unbekannt'

class Verworfen extends Error {
  readonly grund: Grund
  constructor(grund: Grund) {
    super(grund)
    this.grund = grund
  }
}
function nein(grund: Grund): never {
  throw new Verworfen(grund)
}

/** Wirft `Verworfen`, wenn der Wert nicht passt. */
type Pruefer = (x: unknown) => void
/** Pflichtfelder müssen alle dastehen, sonst schlägt die Typprüfung fehl. Freiwillige darf man weglassen. */
type Form<T> = { [K in keyof T as undefined extends T[K] ? never : K]: Pruefer } & {
  [K in keyof T]?: Pruefer
}
type Fall<T, S extends PropertyKey, A> = T extends Record<S, infer U> ? (A extends U ? T : never) : never
type Faelle<T extends Record<S, string>, S extends PropertyKey> = {
  [A in T[S]]: Form<Omit<Fall<T, S, A>, S>>
}

const wenn =
  (ok: (x: unknown) => boolean): Pruefer =>
  (x) => {
    if (!ok(x)) nein('beschaedigt')
  }
const zahl = wenn(Number.isFinite)
/** Nummern und Stellen */
const nummer = wenn((x) => Number.isSafeInteger(x) && (x as number) >= 0)
const text = wenn((x) => typeof x === 'string')
const janein = wenn((x) => typeof x === 'boolean')
const oderNull =
  (p: Pruefer): Pruefer =>
  (x) => {
    if (x !== null) p(x)
  }
const darf =
  (p: Pruefer): Pruefer =>
  (x) => {
    if (x !== undefined) p(x)
  }
const liste =
  (p: Pruefer): Pruefer =>
  (x) => {
    if (!Array.isArray(x)) nein('beschaedigt')
    for (const y of x) p(y)
  }
const objekt =
  <T>(form: Form<T>): Pruefer =>
  (x) => {
    if (!istObjekt(x)) nein('beschaedigt')
    for (const [feld, p] of Object.entries<Pruefer>(form as Record<string, Pruefer>)) p(x[feld])
  }
/** Eintrag einer Inhaltstabelle */
const id =
  (tafel: object): Pruefer =>
  (x) => {
    text(x)
    if (!Object.hasOwn(tafel, x as string)) nein('unbekannt')
  }
const eines = <T extends string>(werte: Record<T, 1>): Pruefer => id(werte)
const tafel =
  (p: Pruefer, schluessel: Pruefer = text): Pruefer =>
  (x) => {
    if (!istObjekt(x)) nein('beschaedigt')
    for (const [k, y] of Object.entries(x)) {
      schluessel(k)
      p(y)
    }
  }
/** Vereinigung, unterschieden am Feld `feld` */
const fall =
  <T extends Record<S, string>, S extends string>(feld: S, faelle: Faelle<T, S>): Pruefer =>
  (x) => {
    if (!istObjekt(x)) nein('beschaedigt')
    id(faelle)(x[feld])
    objekt(faelle[x[feld] as T[S]] as Form<unknown>)(x)
  }

const KARTE = objekt<Karte>({ nr: nummer, id: id(KARTEN), plus: janein, kostenJetzt: darf(zahl) })
const KARTEN_LISTE = liste(KARTE)
const WAHLKARTE = objekt<{ id: string; plus: boolean }>({ id: id(KARTEN), plus: janein })
const ZUSTAND = id(ZUSTAENDE)
const ZUSTAENDE_HIER = tafel(zahl, ZUSTAND)
const ZIEL = eines<Ziel>({ eins: 1, alle: 1, zufall: 1, selbst: 1 })
const STAPEL = eines<'hand' | 'ablage' | 'zug'>({ hand: 1, ablage: 1, zug: 1 })
const TAT = eines<OffeneWahl['tat']>({ abwerfen: 1, verbrauchen: 1, aufDieHand: 1, ausbauen: 1 })
const ZAHL = objekt<Zahl>({
  n: zahl,
  plus: darf(zahl),
  je: darf(
    eines<Zaehler>({
      schwung: 1,
      schutz: 1,
      gespielt: 1,
      verbraucht: 1,
      hand: 1,
      fehlendeKraft: 1,
      stapel: 1,
      oelfleck: 1,
    }),
  ),
  mal: darf(zahl),
  malPlus: darf(zahl),
  teiler: darf(zahl),
})
const BEDINGUNG = fall<Bedingung, 'art'>('art', {
  inFahrt: {},
  zielHat: { z: ZUSTAND },
  ersteKarte: {},
  kraftUnter: { anteil: zahl },
  keinSchutz: {},
  schutzUebrig: {},
})
const BAUSTEINE = liste((x) => BAUSTEIN(x))
const BAUSTEIN: Pruefer = fall<Baustein, 't'>('t', {
  schaden: { wert: ZAHL, ziel: ZIEL, mal: darf(ZAHL) },
  selbstschaden: { wert: ZAHL, durchSchutz: darf(janein) },
  schutz: { wert: ZAHL },
  schutzWeg: { ziel: ZIEL },
  zustand: { z: ZUSTAND, wert: ZAHL, ziel: ZIEL },
  ziehen: { wert: ZAHL },
  puste: { wert: ZAHL },
  heilen: { wert: ZAHL },
  schwung: { wert: ZAHL },
  entladen: { tu: BAUSTEINE },
  karte: { id: id(KARTEN), anzahl: ZAHL, nach: STAPEL },
  waehlen: { aus: STAPEL, anzahl: ZAHL, tat: TAT, gratis: darf(janein) },
  wenn: { bed: BEDINGUNG, dann: BAUSTEINE, sonst: darf(BAUSTEINE) },
  eigen: { id: text, wert: darf(ZAHL) },
})
const AUFTRAG = objekt<Auftrag>({
  tu: BAUSTEINE,
  plus: janein,
  ziel: oderNull(nummer),
  schwung: oderNull(zahl),
  stapel: zahl,
  abschluss: darf(objekt<NonNullable<Auftrag['abschluss']>>({ karte: KARTE, pirouette: janein })),
})
const GEGNER_FORM = objekt<Gegner>({
  nr: nummer,
  id: id(MASCHINEN),
  kraft: zahl,
  maxKraft: zahl,
  schutz: zahl,
  zustaende: ZUSTAENDE_HIER,
  absicht: objekt<Gegner['absicht']>({ zug: text }),
  stelle: nummer,
  verlauf: liste(text),
  phase: nummer,
  schadenImZug: zahl,
  eingesaugt: darf(objekt<NonNullable<Gegner['eingesaugt']>>({ karten: KARTEN_LISTE, rest: zahl })),
})
const GEGNER: Pruefer = (x) => {
  GEGNER_FORM(x)
  const g = x as Gegner
  id(MASCHINEN[g.id]!.zuege)(g.absicht.zug)
}
const KAMPF = objekt<Kampf>({
  art: eines<Kampf['art']>({ normal: 1, hart: 1, boss: 1 }),
  gruppe: id(GRUPPEN),
  runde: nummer,
  puste: zahl,
  schwung: zahl,
  schutz: zahl,
  zustaende: ZUSTAENDE_HIER,
  hand: KARTEN_LISTE,
  zug: KARTEN_LISTE,
  ablage: KARTEN_LISTE,
  verbraucht: KARTEN_LISTE,
  gegner: liste(GEGNER),
  wahl: oderNull(
    objekt<OffeneWahl>({ aus: STAPEL, nrn: liste(nummer), anzahl: nummer, tat: TAT, gratis: darf(janein) }),
  ),
  rest: liste(AUFTRAG),
  gespieltImZug: zahl,
  gespieltImKampf: zahl,
  angriffeImKampf: zahl,
  verbrauchtImKampf: zahl,
  haken: tafel(zahl),
  naechsteNr: nummer,
})
const POSTEN = fall<LohnPosten, 'art'>('art', {
  knochen: { n: zahl },
  karte: { wahl: liste(WAHLKARTE) },
  relikt: { id: id(RELIKTE) },
  reliktWahl: { wahl: liste(id(RELIKTE)) },
  leckerli: { id: id(LECKERLI) },
})
const WARE = fall<Ware, 'art'>('art', {
  karte: { id: id(KARTEN), plus: janein, preis: zahl, verkauft: janein },
  relikt: { id: id(RELIKTE), preis: zahl, verkauft: janein },
  leckerli: { id: id(LECKERLI), preis: zahl, verkauft: janein },
})
const LAUF = objekt<Lauf>({
  v: nummer,
  seed: text,
  eigenerSeed: janein,
  kennung: darf(text),
  zufall: objekt<Lauf['zufall']>({ weg: zahl, kampf: zahl, lohn: zahl, orte: zahl }),
  held: id(HELDEN),
  stufe: nummer,
  frei: liste(text),
  akt: nummer,
  weg: objekt<Lauf['weg']>({
    knoten: liste(
      objekt<Knoten>({
        reihe: nummer,
        spalte: nummer,
        art: eines<Knoten['art']>({ kampf: 1, hart: 1, rast: 1, stand: 1, kiste: 1, spur: 1, boss: 1 }),
        nach: liste(nummer),
      }),
    ),
    boss: id(GRUPPEN),
  }),
  reihe: nummer,
  spalte: nummer,
  kraft: zahl,
  maxKraft: zahl,
  knochen: zahl,
  deck: KARTEN_LISTE,
  naechsteNr: nummer,
  relikte: liste(objekt<Relikt>({ id: id(RELIKTE), stand: zahl })),
  leckerli: liste(oderNull(id(LECKERLI))),
  phase: eines<Phase>({
    weg: 1,
    kampf: 1,
    lohn: 1,
    rast: 1,
    stand: 1,
    kiste: 1,
    spur: 1,
    sieg: 1,
    niederlage: 1,
  }),
  kampf: oderNull(KAMPF),
  lohn: oderNull(objekt<NonNullable<Lauf['lohn']>>({ posten: liste(oderNull(POSTEN)), boss: janein })),
  stand: oderNull(objekt<NonNullable<Lauf['stand']>>({ waren: liste(WARE), entfernt: janein })),
  kiste: oderNull(objekt<NonNullable<Lauf['kiste']>>({ relikt: oderNull(id(RELIKTE)) })),
  spur: oderNull(
    objekt<NonNullable<Lauf['spur']>>({ id: id(SPUREN), ergebnis: oderNull(text), kampf: darf(id(GRUPPEN)) }),
  ),
  rast: oderNull(objekt<NonNullable<Lauf['rast']>>({ getan: janein })),
  wahl: oderNull(
    objekt<DeckWahl>({
      tat: eines<DeckWahl['tat']>({ entfernen: 1, ausbauen: 1, verwandeln: 1, verdoppeln: 1 }),
      nrn: liste(nummer),
      anzahl: nummer,
      abbrechbar: janein,
    }),
  ),
  seltenPlus: zahl,
  leckerliChance: zahl,
  entfernPreis: zahl,
  gesehen: objekt<Lauf['gesehen']>({ gruppen: liste(text), spuren: liste(text), relikte: liste(text) }),
  zaehler: objekt<Lauf['zaehler']>({
    karten: zahl,
    reihen: zahl,
    harte: zahl,
    bosse: zahl,
    kaempfeImAkt: zahl,
    zuege: zahl,
  }),
  ende: oderNull(text),
})
const BRAUCHT = ['kampf', 'lohn', 'stand', 'kiste', 'spur', 'rast'] as const

/** null: in Ordnung */
function pruefeLauf(x: unknown): Grund | null {
  try {
    if (!istObjekt(x)) nein('beschaedigt')
    nummer(x.v)
    if (x.v !== FASSUNG) nein((x.v as number) < FASSUNG ? 'aelter' : 'neuer')
    LAUF(x)
    const l = x as unknown as Lauf
    if (BRAUCHT.some((p) => l.phase === p && l[p] === null)) nein('beschaedigt')
    if (l.wahl?.nrn.some((nr) => !l.deck.some((k) => k.nr === nr))) nein('beschaedigt')
    return null
  } catch (f) {
    return f instanceof Verworfen ? f.grund : 'beschaedigt'
  }
}

// ---------- Einstellungen ----------
export interface Einstellungen {
  musik: boolean
  klaenge: boolean
  schnell: boolean
  wenigerBewegung: 'system' | 'an' | 'aus'
}
function liesEinstellungen(x: unknown): { wert: Einstellungen; neuer: boolean } | null {
  if (!istObjekt(x)) return null
  const { musik, klaenge, schnell, wenigerBewegung: w } = x
  const wert: Einstellungen = {
    ...x,
    musik: musik !== false,
    klaenge: klaenge !== false,
    schnell: schnell === true,
    wenigerBewegung: w === 'an' || w === 'aus' ? w : 'system',
  }
  return { wert, neuer: false }
}

// ---------- Speicher ----------
export type Ablage = Pick<Storage, 'getItem' | 'setItem'>
/** `gut`: gespeichert. `nurHier`: nur in diesem Tab. `ueberholt`: anderswo weitergespielt, nichts geschrieben. */
export type Stand = 'gut' | 'nurHier' | 'ueberholt'
export type Hinweis = 'voll' | 'gesperrt' | 'neuereFassung' | 'fortschrittDefekt'

export interface Speicher {
  /** Lauf zum Weiterspielen; null: keiner da. Hebt «überholt» auf: Danach gilt der geladene Stand. */
  ladeLauf(): { lauf: Lauf } | { verworfen: Grund } | null
  /** Gibt dem neuen Lauf seine Kennung. Weitergespielt wird mit dem zurückgegebenen Lauf. */
  beginneLauf(l: Lauf): { lauf: Lauf; stand: Stand }
  /** Nach jedem Befehl, auch nach dem letzten. Merkt zugleich, was in der Sammlung neu ist. */
  speichereLauf(l: Lauf): Stand
  /** Zählt den beendeten Lauf, darf mehrmals kommen. null: überholt, der andere Tab zählt ihn. */
  beendeLauf(l: Lauf, jetzt: number): Abschluss | null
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
    form: (x: unknown) => { wert: T; neuer: boolean } | null,
    defekt?: Hinweis,
  ) {
    /** Letzter lesbarer Stand und der Text dazu */
    let grund = leer
    let grundRoh: string | null = null
    let schreibbar = true
    /** Änderungen, die noch nicht gespeichert sind */
    let offen: ((alt: T) => T)[] = []

    function hole(): T {
      const roh = lies(k)
      if (roh === null) {
        grund = leer
        grundRoh = null
        schreibbar = true
      } else if (roh !== undefined && roh !== grundRoh) {
        const x = form(entziffere(roh))
        if (x) {
          grund = x.wert
          grundRoh = roh
        } else if (defekt) melde(defekt)
        schreibbar = !x?.neuer
        if (!schreibbar) melde('neuereFassung')
      }
      return offen.reduce((alt, f) => f(alt), grund)
    }
    function aendere(f: (alt: T) => T): T {
      const alt = hole()
      const neu = f(alt)
      if (neu !== alt) offen.push(f)
      if (offen.length > 0 && schreibbar) {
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
  const fortschritt = akte(SCHLUESSEL.fortschritt, leererFortschritt(), liesFortschritt, 'fortschrittDefekt')
  const einstellungen = akte(SCHLUESSEL.einstellungen, liesEinstellungen({})!.wert, liesEinstellungen)

  // ---------- Zwischenstand ----------
  /** Umschlag, den dieser Tab zuletzt gelesen oder geschrieben hat */
  let bekannt = lies(SCHLUESSEL.lauf) ?? null
  let zaehler = 0
  let ueberholt = false
  /** Neuer als das Gespeicherte, weil das Schreiben nicht ging */
  let nurHier: { lauf: Lauf | null } | null = null

  function pruefe(): boolean {
    if (ueberholt) return true
    const roh = lies(SCHLUESSEL.lauf)
    // Nichts da: Die Browserdaten wurden gelöscht. Ein anderer Tab hinterlässt immer einen Umschlag.
    if (roh === undefined || roh === null || roh === bekannt) return false
    ueberholt = true
    o.beiUeberholt?.()
    return true
  }

  function lege(lauf: Lauf | null): Stand {
    if (pruefe()) return 'ueberholt'
    const roh = JSON.stringify({ zaehler: ++zaehler, lauf })
    if (!schreibe(SCHLUESSEL.lauf, roh)) {
      nurHier = { lauf }
      return 'nurHier'
    }
    bekannt = roh
    nurHier = null
    return 'gut'
  }

  function ladeLauf(): ReturnType<Speicher['ladeLauf']> {
    const roh = lies(SCHLUESSEL.lauf)
    if (nurHier && (roh === undefined || roh === null || roh === bekannt)) {
      ueberholt = false
      return nurHier.lauf && { lauf: nurHier.lauf }
    }
    ueberholt = false
    nurHier = null
    bekannt = roh ?? null
    if (roh === undefined || roh === null) return null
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
    if (stand !== 'ueberholt') fortschritt.aendere((f) => seheLauf(f, l))
    return stand
  }

  const fenster = o.fenster ?? (typeof window === 'undefined' ? undefined : window)
  // Eingefrorene Tabs verpassen `storage`; `visibilitychange` steigt bis zum Fenster auf.
  for (const art of ['storage', 'pageshow', 'visibilitychange'])
    fenster?.addEventListener(art, () => void pruefe())

  return {
    ladeLauf,
    speichereLauf,
    beginneLauf(l) {
      const lauf = { ...l, kennung: neueKennung() }
      return { lauf, stand: speichereLauf(lauf) }
    },
    beendeLauf(l, jetzt) {
      if (pruefe()) return null
      let abschluss: Abschluss | null = null
      fortschritt.aendere((f) => {
        const a = beendeLauf(f, l, jetzt)
        abschluss ??= a
        return a.fortschritt
      })
      return abschluss
    },
    verwerfeLauf: () => lege(null),
    ueberholt: pruefe,
    fortschritt: fortschritt.hole,
    aendereFortschritt: fortschritt.aendere,
    einstellungen: einstellungen.hole,
    setzeEinstellungen: (teil) => einstellungen.aendere((alt) => ({ ...alt, ...teil })),
    hinweis: () => hinweise.shift() ?? null,
  }
}
