// Kleinigkeiten der Darstellung, die ein Neuladen überstehen sollen, aber nicht zum Spielstand gehören: gegangener Weg,
// gesehenes Aktbild, was das Schlussbild zu feiern hatte. Fehlen sie, fehlt nur Schmuck.
import type { Lauf } from '../../sim/typen.ts'

const SCHLUESSEL = 'ronja-blechbeisser:anzeige'

export interface Schluss {
  /** Punkte vor diesem Lauf */
  vorher: number
  pakete: string[]
  stufe: number | null
}
interface Stand {
  kennung: string
  akt: number
  /** Spalten der gegangenen Reihen in diesem Akt */
  spalten: number[]
  aktbild: boolean
  schluss: Schluss | null
}
export interface Merker {
  hole(l: Lauf): Readonly<Stand>
  setze(l: Lauf, teil: Partial<Omit<Stand, 'kennung' | 'akt'>>): void
}

const istZahl = (x: unknown): x is number => typeof x === 'number'

function lies(): Stand | null {
  try {
    const x = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Partial<Stand> | null
    if (!x || typeof x.kennung !== 'string' || !istZahl(x.akt)) return null
    const s = x.schluss
    const ganz = s && istZahl(s.vorher) && Array.isArray(s.pakete) && (s.stufe === null || istZahl(s.stufe))
    return {
      kennung: x.kennung,
      akt: x.akt,
      spalten: Array.isArray(x.spalten) ? x.spalten.filter(istZahl) : [],
      aktbild: x.aktbild === true,
      schluss: ganz ? s : null,
    }
  } catch {
    return null
  }
}

export function erstelleMerker(): Merker {
  let stand = lies()
  const hole = (l: Lauf): Stand => {
    const kennung = l.kennung ?? l.seed
    if (stand?.kennung === kennung && stand.akt === l.akt) return stand
    return { kennung, akt: l.akt, spalten: [], aktbild: false, schluss: null }
  }
  return {
    hole,
    setze(l, teil) {
      stand = { ...hole(l), ...teil }
      try {
        localStorage.setItem(SCHLUESSEL, JSON.stringify(stand))
      } catch {
        // Dann gilt es nur bis zum Neuladen.
      }
    },
  }
}
