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
import { ZUSTANDSLISTE } from './zustaende.ts'

export const KARTEN: Record<string, KarteDef> = {}
export const RELIKTE: Record<string, ReliktDef> = {}
export const LECKERLI: Record<string, LeckerliDef> = {}
export const ZUSTAENDE: Record<string, ZustandDef> = Object.fromEntries(ZUSTANDSLISTE.map((z) => [z.id, z]))
export const MASCHINEN: Record<string, MaschineDef> = {}
export const GRUPPEN: Record<string, GruppeDef> = {}
export const SPUREN: Record<string, SpurDef> = {}
export const HELDEN: Partial<Record<HeldId, HeldDef>> = {}
export const PAKETE: PaketDef[] = []

const hol =
  <T>(tafel: Record<string, T | undefined>, was: string) =>
  (id: string): T => {
    const d = tafel[id]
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
