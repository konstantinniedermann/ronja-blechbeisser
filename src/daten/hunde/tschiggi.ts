// Tschiggi: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §7). Texte entstehen in kartentext.ts.
import type { HeldDef, KarteDef, LeckerliDef, PaketDef, ReliktDef, ZustandDef } from '../../sim/typen.ts'

export const KARTEN: readonly KarteDef[] = []
export const RELIKTE: readonly ReliktDef[] = []
/** Talente und Kartenfolgen */
export const ZUSTAENDE: readonly ZustandDef[] = []
export const LECKERLI: readonly LeckerliDef[] = []
export const PAKETE: readonly PaketDef[] = []
/** null: noch nicht wählbar */
export const HELD: HeldDef | null = null
