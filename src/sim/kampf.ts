// Ablauf des Kampfs. Alle Funktionen verändern den übergebenen Lauf (Arbeitskopie aus lauf.ts).
import type { Befehl, Ereignis, Karte, Lauf } from './typen.ts'

export function starteKampf(_l: Lauf, _gruppe: string, _e: Ereignis[]): void {
  throw new Error('Task 1')
}
/** false: unerlaubt, die Arbeitskopie wird verworfen */
export function befehlKampf(_l: Lauf, _b: Befehl, _e: Ereignis[]): boolean {
  throw new Error('Task 1')
}
export function erlaubtKampf(_l: Lauf): Befehl[] {
  throw new Error('Task 1')
}
/** Kosten jetzt, mit Rabatt und Eisfach; null: unspielbar */
export function kostenVon(_l: Lauf, _k: Karte): number | null {
  throw new Error('Task 1')
}
export function brauchtZiel(_k: Karte): boolean {
  throw new Error('Task 1')
}
export interface Vorschau {
  gegner: { nr: number; kraft: number; schutz: number; ko: boolean }[]
  schutz: number
}
/** Kommender Verlust ohne Zufall: gerechnet, nicht ausgeführt. Zufällige Ziele zählen nicht mit. */
export function vorschau(_l: Lauf, _nr: number, _ziel?: number): Vorschau {
  throw new Error('Task 1')
}
/** Fertig gerechneter Schaden der angezeigten Absicht oder null, wenn kein Angriff */
export function absichtSchaden(_l: Lauf, _gegner: number): { schaden: number; mal: number } | null {
  throw new Error('Task 1')
}
