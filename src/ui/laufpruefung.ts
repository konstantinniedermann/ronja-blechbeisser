// Strenge Formprüfung eines gespeicherten Laufs: Beschädigtes und Fremdes fällt hier auf, nicht erst im Spiel.
import {
  ATTRIBUTE,
  GEBIETE,
  GRUPPEN,
  HELDEN,
  KARTEN,
  LECKERLI,
  MASCHINEN,
  RELIKTE,
  SCHALTER,
  SPUREN,
  ZUSTAENDE,
} from '../daten/index.ts'
import { FASSUNG } from '../sim/lauf.ts'
import { ATTRIBUTE_HOECHSTENS } from '../sim/attribute.ts'
import { EIGEN } from '../sim/wirkung.ts'
import type {
  Anlass,
  Auftrag,
  Baustein,
  Ball,
  Bedingung,
  DeckWahl,
  Echo,
  Gegner,
  Grube,
  Kampf,
  Karte,
  Knoten,
  Lauf,
  LohnPosten,
  OffeneWahl,
  Phase,
  Relikt,
  Schritt,
  Ware,
  Zaehler,
  Zahl,
  Ziel,
} from '../sim/typen.ts'
import { istObjekt } from './fortschritt.ts'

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
/** Jedes Feld muss dastehen, auch freiwillige (mit `darf`): Fehlt eines, schlägt die Typprüfung fehl. */
type Form<T> = { [K in keyof T]-?: Pruefer }
type Fall<T, S extends PropertyKey, A> = T extends Record<S, infer U> ? (A extends U ? T : never) : never
type Faelle<T extends Record<S, string>, S extends PropertyKey> = {
  [A in T[S]]: Form<Omit<Fall<T, S, A>, S>>
}

const wenn =
  (ok: (x: unknown) => boolean): Pruefer =>
  (x) => {
    if (!ok(x)) nein('beschaedigt')
  }
/** Weit über allem, was im Spiel vorkommt, und klein genug, dass keine Schleife und keine Anzeige daran hängen bleibt */
const GROSS = 1_000_000
const zwischen =
  (von: number, bis: number, ganz = true): Pruefer =>
  (x) => {
    if (typeof x !== 'number' || !(x >= von && x <= bis) || (ganz && !Number.isInteger(x)))
      nein('beschaedigt')
  }
/** Auch gebrochen und negativ: Werte in Bausteinen */
const zahl = zwischen(-GROSS, GROSS, false)
const ganzzahl = zwischen(-GROSS, GROSS)
/** Mengen, Nummern und Stellen */
const nummer = zwischen(0, GROSS)
const STROM = zwischen(0, 0xffffffff)
/** Darüber beginnt, was erst eine neuere Fassung kennt: Das bleibt liegen. */
const hoechstens =
  (bis: number, von = 0): Pruefer =>
  (x) => {
    zwischen(von, GROSS)(x)
    if ((x as number) > bis) nein('unbekannt')
  }
const STUFEN = 10
const AKTE = 3
const REIHEN = 10
const mindestens1 = zwischen(1, GROSS)
const text = wenn((x) => typeof x === 'string')
const janein = wenn((x) => typeof x === 'boolean')
const wahr = wenn((x) => x === true)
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

const KARTE = objekt<Karte>({
  nr: nummer,
  id: id(KARTEN),
  plus: janein,
  kostenJetzt: darf(ganzzahl),
  fund: darf(wahr),
})
const KARTEN_LISTE = liste(KARTE)
const WAHLKARTE = objekt<{ id: string; plus: boolean }>({ id: id(KARTEN), plus: janein })
const ZUSTAND = id(ZUSTAENDE)
const ZUSTAENDE_HIER = tafel(ganzzahl, ZUSTAND)
const ZIEL = eines<Ziel>({ eins: 1, alle: 1, zufall: 1, selbst: 1 })
const STAPEL = eines<'hand' | 'ablage' | 'zug'>({ hand: 1, ablage: 1, zug: 1 })
const TAT = eines<OffeneWahl['tat']>({
  abwerfen: 1,
  verbrauchen: 1,
  aufDieHand: 1,
  ausbauen: 1,
  vergraben: 1,
})
const ZAEHLER = eines<Zaehler>({
  schwung: 1,
  schutz: 1,
  gespielt: 1,
  verbraucht: 1,
  hand: 1,
  fehlendeKraft: 1,
  stapel: 1,
  oelfleck: 1,
  wucht: 1,
  baelle: 1,
  echos: 1,
  gruben: 1,
  maschinen: 1,
  beiDir: 1,
  amZiel: 1,
  maschinenMit: 1,
})
const ZAHL = objekt<Zahl>({
  n: zahl,
  plus: darf(zahl),
  je: darf(ZAEHLER),
  z: darf(ZUSTAND),
  mal: darf(zahl),
  malPlus: darf(zahl),
  teiler: darf(zahl),
  jeStapel: darf(wahr),
})
const BEDINGUNG = fall<Bedingung, 'art'>('art', {
  inFahrt: {},
  zielHat: { z: ZUSTAND },
  ersteKarte: {},
  kraftUnter: { anteil: zahl },
  keinSchutz: {},
  schutzUebrig: {},
  ab: { was: ZAEHLER, n: zahl, z: darf(ZUSTAND) },
  fundstueck: {},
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
  rempeln: { tu: BAUSTEINE },
  holen: { anzahl: darf(ZAHL), bleiben: darf(janein) },
  kurzschluss: { wert: ZAHL, ziel: ZIEL, rest: darf(eines<'haelfte'>({ haelfte: 1 })) },
  schwelle: { wert: ZAHL, ziel: ZIEL },
  hallen: { anzahl: darf(ZAHL), mal: darf(zahl) },
  ausbuddeln: { anzahl: darf(ZAHL) },
  karte: { id: id(KARTEN), anzahl: ZAHL, nach: STAPEL },
  waehlen: { aus: STAPEL, anzahl: ZAHL, tat: TAT, gratis: darf(janein) },
  wenn: { bed: BEDINGUNG, dann: BAUSTEINE, sonst: darf(BAUSTEINE) },
  eigen: { id: id(EIGEN), wert: darf(ZAHL) },
})
const ANLASS = eines<Anlass>({
  kampfBeginn: 1,
  zugBeginn: 1,
  zugEnde: 1,
  karteGespielt: 1,
  pirouette: 1,
  getroffen: 1,
  gegnerBesiegt: 1,
  kampfEnde: 1,
  verbraucht: 1,
  gemischt: 1,
  rempler: 1,
  rueckweg: 1,
  kurzschluss: 1,
  eingefroren: 1,
  echo: 1,
  aufgetaucht: 1,
})
const SCHRITT = fall<Schritt, 'art'>('art', {
  ball: { nr: nummer, bleibt: janein },
  aufDieHand: { karte: KARTE },
  echo: { nr: nummer, mal: nummer },
  hall: { id: id(KARTEN), plus: janein },
  auftauchen: { nr: nummer, selbst: janein },
  haken: { wann: ANLASS },
})
const AUFTRAG = objekt<Auftrag>({
  tu: BAUSTEINE,
  plus: janein,
  ziel: oderNull(nummer),
  schwung: oderNull(ganzzahl),
  stapel: ganzzahl,
  karte: darf(janein),
  abschluss: darf(
    objekt<NonNullable<Auftrag['abschluss']>>({ karte: KARTE, pirouette: janein, echo: darf(wahr) }),
  ),
  wucht: darf(zahl),
  faktor: darf(zahl),
  echo: darf(wahr),
  rueckweg: darf(wahr),
  schritt: darf(SCHRITT),
})
const GEGNER_FORM = objekt<Gegner>({
  nr: nummer,
  id: id(MASCHINEN),
  kraft: nummer,
  maxKraft: nummer,
  schutz: nummer,
  zustaende: ZUSTAENDE_HIER,
  absicht: objekt<Gegner['absicht']>({ zug: text }),
  stelle: nummer,
  verlauf: liste(text),
  phase: nummer,
  schadenImZug: nummer,
  schadenJeKarte: darf(nummer),
  schwelle: darf(ganzzahl),
  attribute: darf(liste(id(ATTRIBUTE))),
  eingesaugt: darf(
    objekt<NonNullable<Gegner['eingesaugt']>>({ karten: KARTEN_LISTE, rest: ganzzahl, offen: darf(nummer) }),
  ),
})
const GEGNER: Pruefer = (x) => {
  GEGNER_FORM(x)
  const g = x as Gegner
  const { attribute = [] } = g
  if (attribute.length > ATTRIBUTE_HOECHSTENS || new Set(attribute).size < attribute.length)
    nein('beschaedigt')
  id(MASCHINEN[g.id]!.zuege)(g.absicht.zug)
}
const KAMPF_FORM = objekt<Kampf>({
  art: eines<Kampf['art']>({ normal: 1, hart: 1, boss: 1 }),
  gruppe: id(GRUPPEN),
  runde: nummer,
  puste: ganzzahl,
  schwung: ganzzahl,
  schutz: nummer,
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
  baelle: darf(liste(objekt<Ball>({ karte: KARTE, ziel: nummer }))),
  echos: darf(
    liste(
      objekt<Echo>({ nr: nummer, id: id(KARTEN), plus: janein, ziel: oderNull(nummer), zuege: mindestens1 }),
    ),
  ),
  gruben: darf(liste(objekt<Grube>({ karte: KARTE, zuege: nummer }))),
  gespieltImZug: nummer,
  gespieltImKampf: nummer,
  angriffeImKampf: nummer,
  verbrauchtImKampf: nummer,
  haken: tafel(ganzzahl),
  naechsteNr: nummer,
})
const KAMPF: Pruefer = (x) => {
  KAMPF_FORM(x)
  const { baelle = [], gegner } = x as Kampf
  // Fällt das Ziel aus, wird der Ball umgelenkt (lenkeUm in lage.ts), bevor eine gerufene Maschine Gefallene wegräumt.
  if (baelle.some((b) => !gegner.some((g) => g.nr === b.ziel))) nein('beschaedigt')
}
const POSTEN = fall<LohnPosten, 'art'>('art', {
  knochen: { n: nummer },
  karte: { wahl: liste(WAHLKARTE) },
  relikt: { id: id(RELIKTE) },
  reliktWahl: { wahl: liste(id(RELIKTE)) },
  leckerli: { id: id(LECKERLI) },
})
const WARE = fall<Ware, 'art'>('art', {
  karte: { id: id(KARTEN), plus: janein, preis: nummer, verkauft: janein },
  relikt: { id: id(RELIKTE), preis: nummer, verkauft: janein },
  leckerli: { id: id(LECKERLI), preis: nummer, verkauft: janein },
})
const LAUF = objekt<Lauf>({
  v: nummer,
  seed: text,
  eigenerSeed: janein,
  kennung: darf(text),
  zufall: objekt<Lauf['zufall']>({ weg: STROM, kampf: STROM, lohn: STROM, orte: STROM }),
  held: id(HELDEN),
  stufe: hoechstens(STUFEN),
  frei: liste(text),
  akt: hoechstens(AKTE, 1),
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
  reihe: hoechstens(REIHEN),
  spalte: nummer,
  kraft: nummer,
  maxKraft: zwischen(1, GROSS),
  knochen: nummer,
  deck: KARTEN_LISTE,
  naechsteNr: nummer,
  relikte: liste(objekt<Relikt>({ id: id(RELIKTE), stand: ganzzahl })),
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
  seltenPlus: ganzzahl,
  leckerliChance: ganzzahl,
  entfernPreis: nummer,
  // Offene Gebiete und Modus liest die Simulation nur zum Vergleichen: Unbekanntes schadet nicht.
  gebiete: darf(liste(text)),
  gebiet: darf(id(GEBIETE)),
  modus: darf(text),
  schalter: darf(liste(id(SCHALTER))),
  endlos: darf(nummer),
  bosse: darf(liste(text)),
  gesehen: objekt<Lauf['gesehen']>({ gruppen: liste(text), spuren: liste(text), relikte: liste(text) }),
  zaehler: objekt<Lauf['zaehler']>({
    karten: nummer,
    reihen: nummer,
    harte: nummer,
    bosse: nummer,
    kaempfeImAkt: nummer,
    zuege: nummer,
  }),
  ende: oderNull(text),
})
const BRAUCHT = ['kampf', 'lohn', 'stand', 'kiste', 'spur', 'rast'] as const

/** null: in Ordnung */
export function pruefeLauf(x: unknown): Grund | null {
  try {
    if (!istObjekt(x)) nein('beschaedigt')
    wenn((v) => Number.isSafeInteger(v) && (v as number) >= 0)(x.v)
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
