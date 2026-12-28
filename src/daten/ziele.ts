// Wie schwer ein Kampf an seiner Stelle im Lauf sein soll. Der Wert ist der mittlere Verlust in Prozent der vollen Kraft,
// eine Niederlage zählt 100. Gemessen wird er mit tools/schwierigkeit.mjs, die Werte stehen in varianten.ts.
import type { Kampfart } from '../sim/typen.ts'

type Stuetze = readonly [reihe: number, wert: number]
interface Aktziele {
  normal: readonly Stuetze[]
  hart: readonly Stuetze[]
  boss: number
}
const reihen = (...werte: [number, number, number]): Stuetze[] => [
  [1, werte[0]],
  [4, werte[1]],
  [8, werte[2]],
]
const hart = (von: number, bis: number): Stuetze[] => [
  [4, von],
  [8, bis],
]
const ZIELE: Record<number, Aktziele> = {
  1: { normal: reihen(5, 12, 18), hart: hart(24, 32), boss: 45 },
  2: { normal: reihen(14, 20, 26), hart: hart(34, 42), boss: 50 },
  3: { normal: reihen(22, 28, 34), hart: hart(42, 50), boss: 65 },
}

/** Gerade Linie zwischen den Stützen, davor und danach der Wert am Rand */
export function zwischen(stuetzen: readonly Stuetze[], reihe: number): number {
  const danach = stuetzen.findIndex(([r]) => r >= reihe)
  if (danach < 0) return stuetzen.at(-1)![1]
  const [r1, w1] = stuetzen[danach]!
  const [r0, w0] = stuetzen[Math.max(0, danach - 1)]!
  return r1 <= reihe || r0 >= reihe ? w1 : w0 + ((w1 - w0) * (reihe - r0)) / (r1 - r0)
}

export function zielwert(akt: number, reihe: number, art: Kampfart): number {
  const z = ZIELE[akt]
  if (!z) throw new Error(`Keine Zielwerte für Akt ${akt}`)
  return art === 'boss' ? z.boss : zwischen(z[art], reihe)
}

const ANTEIL = 0.15
const MINDESTENS = 2
/** So weit darf ein Kampf vom Zielwert abweichen. */
export const spielraum = (ziel: number): number => Math.max(MINDESTENS, ziel * ANTEIL)
/** Im Endlos, wo ein Gebiet sonst zu wenig Auswahl hätte */
const WEIT = 0.25
export const imWeitenBand = (wert: number, ziel: number): boolean =>
  Math.abs(wert - ziel) <= ziel * WEIT + 1e-9
/** Der Rand gehört dazu, auch wenn die Zahl beim Rechnen knapp danebenfällt. */
export const imBand = (wert: number, ziel: number): boolean => Math.abs(wert - ziel) <= spielraum(ziel) + 1e-9
