// Verzeichnis aller Inhalte. Die Tabellen sind bewusst einfache Objekte: Tests dürfen eigene Einträge ergänzen.
import type {
  AttributDef,
  GebietDef,
  GruppeDef,
  HeldDef,
  HeldId,
  KarteDef,
  LeckerliDef,
  MaschineDef,
  PaketDef,
  ReliktDef,
  SchalterDef,
  SpurDef,
  ZustandDef,
} from '../sim/typen.ts'
import { ATTRIBUTLISTE } from './attribute.ts'
import { GEBIETLISTE } from './gebiete.ts'
import { GRUPPENLISTE } from './gruppen.ts'
import { HELDENLISTE } from './helden.ts'
import * as ava from './hunde/ava.ts'
import * as gaius from './hunde/gaius.ts'
import * as hera from './hunde/hera.ts'
import * as ivy from './hunde/ivy.ts'
import * as tschiggi from './hunde/tschiggi.ts'
import * as yuki from './hunde/yuki.ts'
import { LAST, NEUTRAL } from './karten/andere.ts'
import { RONJA } from './karten/ronja.ts'
import { LECKERLILISTE } from './leckerli.ts'
import { AKT1 } from './maschinen/akt1.ts'
import { AKT2 } from './maschinen/akt2.ts'
import { AKT3 } from './maschinen/akt3.ts'
import { BACH } from './maschinen/bach.ts'
import { PASS } from './maschinen/pass.ts'
import { WALD } from './maschinen/wald.ts'
import { PAKETLISTE } from './pakete.ts'
import { RELIKTLISTE } from './relikte.ts'
import { SCHALTERLISTE } from './schalter.ts'
import { SPURENLISTE } from './spuren.ts'
import { ZUSTANDSLISTE } from './zustaende.ts'

const tafel = <T extends { id: string }>(...listen: (readonly T[])[]): Record<string, T> =>
  Object.fromEntries(listen.flat().map((d) => [d.id, d]))

/** In der Reihenfolge, in der sie freigeschaltet werden */
const HUNDE = [gaius, hera, yuki, ivy, ava, tschiggi]
/** Alles aus den Dateien der Hunde unter diesem Namen */
const eigene = <S extends keyof (typeof HUNDE)[number]>(was: S) => HUNDE.map((h) => h[was])

export const KARTEN: Record<string, KarteDef> = tafel(RONJA, ...eigene('KARTEN'), NEUTRAL, LAST)
export const RELIKTE: Record<string, ReliktDef> = tafel(RELIKTLISTE, ...eigene('RELIKTE'))
export const LECKERLI: Record<string, LeckerliDef> = tafel(LECKERLILISTE, ...eigene('LECKERLI'))
export const ZUSTAENDE: Record<string, ZustandDef> = tafel(ZUSTANDSLISTE, ...eigene('ZUSTAENDE'))
export const MASCHINEN: Record<string, MaschineDef> = tafel(AKT1, WALD, AKT2, BACH, AKT3, PASS)
export const ATTRIBUTE: Record<string, AttributDef> = tafel(ATTRIBUTLISTE)
export const GRUPPEN: Record<string, GruppeDef> = tafel(GRUPPENLISTE)
export const SPUREN: Record<string, SpurDef> = tafel(SPURENLISTE)
export const GEBIETE: Record<string, GebietDef> = tafel(GEBIETLISTE)
export const SCHALTER: Record<string, SchalterDef> = tafel(SCHALTERLISTE)
/** Wählbar ist ein Hund, sobald seine Datei `HELD` setzt. */
export const HELDEN: Partial<Record<HeldId, HeldDef>> = tafel(
  HELDENLISTE,
  eigene('HELD').filter((h) => h !== null),
)
export const PAKETE: PaketDef[] = [...PAKETLISTE, ...eigene('PAKETE').flat()]

const hol =
  <T>(liste: Record<string, T | undefined>, was: string) =>
  (id: string): T => {
    const d = liste[id]
    if (!d) throw new Error(`${was} «${id}» gibt es nicht`)
    return d
  }
const grund = hol(KARTEN, 'Karte')
export const relikt = hol(RELIKTE, 'Relikt')
export const leckerli = hol(LECKERLI, 'Leckerli')
export const zustand = hol(ZUSTAENDE, 'Zustand')
export const maschine = hol(MASCHINEN, 'Maschine')
export const attribut = hol(ATTRIBUTE, 'Attribut')
export const gruppe = hol(GRUPPEN, 'Gruppe')
export const spur = hol(SPUREN, 'Spur')
export const schalter = hol(SCHALTER, 'Schalter')
export const heldDef = hol(HELDEN, 'Held')

/** Ausgebaute Fassungen, je Eintrag einmal gebaut. Darum Einträge in KARTEN ersetzen, nie an Ort ändern. */
const ausgebaut = new WeakMap<KarteDef, KarteDef>()

/** Definition einer Karte; ausgebaut mit den Abweichungen aus `plus` und `kostenPlus`. Zuschläge in Zahlen rechnet rechnen.ts. */
export function karte(id: string, plus = false): KarteDef {
  const d = grund(id)
  if (!plus) return d
  let p = ausgebaut.get(d)
  if (!p) {
    p = { ...d, ...(d.kostenPlus === undefined ? {} : { kosten: d.kostenPlus }), ...d.plus }
    ausgebaut.set(d, p)
  }
  return p
}
