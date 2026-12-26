// Kleinigkeiten der Darstellung, die ein Neuladen überstehen sollen, aber nicht zum Spielstand gehören: gegangener Weg,
// gesehenes Aktbild, was am jetzigen Ort geschah, was das Schlussbild zu feiern hatte. Fehlen sie, fehlt nur Schmuck.
import { aktNummer } from '../../sim/punkte.ts'
import type { Ereignis, Lauf } from '../../sim/typen.ts'
import type { Ablage } from '../ablage.ts'
import { geschehen } from './logik.ts'

const SCHLUESSEL = 'ronja-blechbeisser:anzeige'

export interface Schluss {
  /** Punkte vor diesem Lauf */
  vorher: number
  pakete: string[]
  stufe: number | null
  hunde: string[]
  gebiete: string[]
  /** Der Endlos brachte mehr Reihen als je zuvor. */
  rekord: boolean
}
interface Stand {
  kennung: string
  akt: number
  /** Spalten der gegangenen Reihen in diesem Akt */
  spalten: number[]
  aktbild: boolean
  schluss: Schluss | null
  /** Was an diesem Ort geschah; `ort` sagt, wo */
  geschehen: { ort: string; liste: Ereignis[] } | null
}
export interface Merker {
  hole(l: Lauf): Readonly<Stand>
  setze(l: Lauf, teil: Partial<Omit<Stand, 'kennung' | 'akt'>>): void
}

const texte = (x: unknown): string[] =>
  Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []
const istZahl = (x: unknown): x is number => typeof x === 'number'

/** Nur, was sich auch zeigen lässt: Eine andere Fassung kann Unbekanntes hinterlassen. */
function zeigbar(x: Partial<Stand>['geschehen']): Stand['geschehen'] {
  try {
    if (!x || typeof x.ort !== 'string') return null
    geschehen(x.liste)
    return x
  } catch {
    return null
  }
}

function lies(ablage: () => Ablage): Stand | null {
  try {
    const x = JSON.parse(ablage().getItem(SCHLUESSEL) ?? 'null') as Partial<Stand> | null
    if (!x || typeof x.kennung !== 'string' || !istZahl(x.akt)) return null
    const s = x.schluss
    const ganz = s && istZahl(s.vorher) && Array.isArray(s.pakete) && (s.stufe === null || istZahl(s.stufe))
    return {
      kennung: x.kennung,
      akt: x.akt,
      spalten: Array.isArray(x.spalten) ? x.spalten.filter(istZahl) : [],
      aktbild: x.aktbild === true,
      // Die letzten drei fehlen in Ständen aus Etappe 1.
      schluss: ganz
        ? { ...s, hunde: texte(s.hunde), gebiete: texte(s.gebiete), rekord: s.rekord === true }
        : null,
      geschehen: zeigbar(x.geschehen),
    }
  } catch {
    return null
  }
}

export function erstelleMerker(ablage: () => Ablage): Merker {
  let stand = lies(ablage)
  const hole = (l: Lauf): Stand => {
    const kennung = l.kennung ?? l.seed
    if (stand?.kennung === kennung && stand.akt === aktNummer(l)) return stand
    return { kennung, akt: aktNummer(l), spalten: [], aktbild: false, schluss: null, geschehen: null }
  }
  return {
    hole,
    setze(l, teil) {
      stand = { ...hole(l), ...teil }
      try {
        ablage().setItem(SCHLUESSEL, JSON.stringify(stand))
      } catch {
        // Dann gilt es nur bis zum Neuladen.
      }
    },
  }
}
