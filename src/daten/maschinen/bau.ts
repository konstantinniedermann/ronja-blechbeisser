// Kurzschreibweisen für Maschinen. Kein eigener Inhalt.
import type { AbsichtArt, MaschineDef, MaschinenBaustein, Muster, Zustand } from '../../sim/typen.ts'

/** Zug: Name, Art der Absicht (eine oder zwei), was geschieht */
type Zug = [name: string, absicht: AbsichtArt | [AbsichtArt, AbsichtArt], ...tu: MaschinenBaustein[]]

export function maschine(
  id: string,
  name: string,
  geschlecht: MaschineDef['geschlecht'],
  kraft: number | [number, number],
  groesse: MaschineDef['groesse'],
  tipp: string,
  zuege: Record<string, Zug>,
  muster: Muster,
  mehr: Partial<MaschineDef> = {},
): MaschineDef {
  return {
    id,
    name,
    geschlecht,
    kraft: typeof kraft === 'number' ? [kraft, kraft] : kraft,
    groesse,
    tipp,
    zuege: Object.fromEntries(
      Object.entries(zuege).map(([zug, [zugname, absicht, ...tu]]) => [
        zug,
        { id: zug, name: zugname, absicht: Array.isArray(absicht) ? absicht : [absicht], tu },
      ]),
    ),
    muster,
    ...mehr,
  }
}

/** `staerke` der verstärkten Gruppen in Akt 3 */
export const VERSTAERKT = 1.6
// Maschinen, die nur in verstärkten Gruppen auftreten, stehen in den Dateien mit den Zahlen, die man dort sieht.
export const kraftImWerk = (n: number) => Math.round(n / VERSTAERKT)

export const folge = (...zuege: string[]): Muster => ({ art: 'folge', zuege })
export const hau = (schaden: number, mal?: number): MaschinenBaustein =>
  mal ? { t: 'angriff', schaden, mal } : { t: 'angriff', schaden }
/** Vom Zuschlag auf die Kraft gilt für den Schaden die Hälfte (maschinenSchaden). */
export const hauImWerk = (n: number, mal?: number) => hau(n / (1 + (VERSTAERKT - 1) / 2), mal)
export const panzer = (n: number, ziel: 'selbst' | 'andere' = 'selbst'): MaschinenBaustein => ({
  t: 'schutz',
  n,
  ziel,
})
export const setz = (
  z: Zustand,
  n: number,
  ziel: 'selbst' | 'held' | 'andere' = 'selbst',
): MaschinenBaustein => ({ t: 'zustand', z, n, ziel })
/** Nimmt der Maschine einen Zustand ganz weg. */
export const loese = (z: Zustand): MaschinenBaustein => setz(z, -99)
export const wirf = (id: string, anzahl: number, nach: 'ablage' | 'zug' = 'ablage'): MaschinenBaustein => ({
  t: 'karte',
  id,
  anzahl,
  nach,
})
export const ruf = (maschine: string, anzahl: number): MaschinenBaustein => ({ t: 'ruf', maschine, anzahl })
/** Angriff, der mit den Ölflecken im Kampf wächst */
export const jeOelfleck = (schaden: number): MaschinenBaustein => ({
  t: 'angriff',
  schaden: 0,
  je: { zaehler: 'oelfleck', schaden },
})
