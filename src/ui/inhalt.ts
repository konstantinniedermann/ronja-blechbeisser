// Der eine Zugang der Oberfläche zu erzeugten Texten. Namen und Aufrufe entsprechen src/daten/kartentext.ts (Task 2);
// bis es das gibt, liefert eine Quelle von aussen die Texte (Musterseite in tests/muster).
import { karte as karteDef, ZUSTAENDE } from '../daten/index.ts'
import type { Karte, KarteDef, Lauf, Textzeile, Zustand } from '../sim/typen.ts'

export interface Kurzzahl {
  art: 'schaden' | 'schutz' | 'ziehen' | 'puste' | 'heilen' | 'schwung' | 'zustand'
  wert: number
  basis: number
  /** So viele Treffer; `wert` gilt je Treffer */
  mal: number
  /** `wert` gilt je Einheit, zum Beispiel je Schwung */
  je?: string
  z?: Zustand
}
export interface Textquelle {
  kartentext(was: KarteDef | Karte, plus?: boolean, lauf?: Lauf | null, ziel?: number | null): Textzeile[]
  kurzzahl(was: KarteDef | Karte, plus?: boolean, lauf?: Lauf | null, ziel?: number | null): Kurzzahl | null
  relikttext(id: string): Textzeile
  leckerlitext(id: string): Textzeile
  zustandstext(id: Zustand, n: number): Textzeile
  absichttext(lauf: Lauf, gegnerNr: number): Textzeile
  begriff(id: string): { name: string; text: string }
}

let quelle: Textquelle = {
  kartentext: (was, plus = 'nr' in was && was.plus) => [[{ art: 'text', text: karteDef(was.id, plus).name }]],
  kurzzahl: () => null,
  relikttext: () => [],
  leckerlitext: () => [],
  zustandstext: (id, n) => [
    { art: 'text', text: (ZUSTAENDE[id]?.erklaerung ?? '').replaceAll('{n}', String(n)) },
  ],
  absichttext: () => [],
  begriff: (id) => ({ name: ZUSTAENDE[id]?.name ?? id, text: ZUSTAENDE[id]?.erklaerung ?? '' }),
}
export const setzeTextquelle = (q: Textquelle) => (quelle = q)
export const inhalt = () => quelle
