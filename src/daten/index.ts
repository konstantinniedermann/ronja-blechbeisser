// Verzeichnis aller Inhalte. Die Tabellen sind bewusst einfache Objekte: Tests dürfen eigene Einträge ergänzen.
import type {
  GruppeDef,
  HeldDef,
  HeldId,
  KarteDef,
  LeckerliDef,
  MaschineDef,
  PaketDef,
  ReliktDef,
  SpurDef,
  ZustandDef,
} from '../sim/typen.ts'
import { GRUPPENLISTE } from './gruppen.ts'
import { HELDENLISTE } from './helden.ts'
import { LAST, NEUTRAL } from './karten/andere.ts'
import { RONJA } from './karten/ronja.ts'
import { LECKERLILISTE } from './leckerli.ts'
import { AKT1 } from './maschinen/akt1.ts'
import { AKT2 } from './maschinen/akt2.ts'
import { AKT3 } from './maschinen/akt3.ts'
import { PAKETLISTE } from './pakete.ts'
import { RELIKTLISTE } from './relikte.ts'
import { SPURENLISTE } from './spuren.ts'
import { ZUSTANDSLISTE } from './zustaende.ts'

const tafel = <T extends { id: string }>(...listen: (readonly T[])[]): Record<string, T> =>
  Object.fromEntries(listen.flat().map((d) => [d.id, d]))

export const KARTEN: Record<string, KarteDef> = tafel(RONJA, NEUTRAL, LAST)
export const RELIKTE: Record<string, ReliktDef> = tafel(RELIKTLISTE)
export const LECKERLI: Record<string, LeckerliDef> = tafel(LECKERLILISTE)
export const ZUSTAENDE: Record<string, ZustandDef> = tafel(ZUSTANDSLISTE)
export const MASCHINEN: Record<string, MaschineDef> = tafel(AKT1, AKT2, AKT3)
export const GRUPPEN: Record<string, GruppeDef> = tafel(GRUPPENLISTE)
export const SPUREN: Record<string, SpurDef> = tafel(SPURENLISTE)
export const HELDEN: Partial<Record<HeldId, HeldDef>> = tafel(HELDENLISTE)
export const PAKETE: PaketDef[] = [...PAKETLISTE]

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
export const gruppe = hol(GRUPPEN, 'Gruppe')
export const spur = hol(SPUREN, 'Spur')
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
