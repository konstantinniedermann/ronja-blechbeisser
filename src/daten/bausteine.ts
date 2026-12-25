// Kurzschreibweisen für die Inhalte. Kein eigener Inhalt.
import type { Baustein, Haken, Zahl, Ziel, Zustand } from '../sim/typen.ts'

/** Feste Zahl, ausgebaut um `plus` höher */
export const z = (n: number, plus = 0): Zahl => (plus ? { n, plus } : { n })
/** `mal` je `teiler` des Zählers */
export const je = (zaehler: NonNullable<Zahl['je']>, mal: number, malPlus = 0, teiler = 1): Zahl => ({
  n: 0,
  je: zaehler,
  mal,
  ...(malPlus ? { malPlus } : {}),
  ...(teiler > 1 ? { teiler } : {}),
})
export const schaden = (wert: Zahl, ziel: Ziel = 'eins', mal?: Zahl): Baustein =>
  mal ? { t: 'schaden', wert, ziel, mal } : { t: 'schaden', wert, ziel }
export const schutz = (wert: Zahl): Baustein => ({ t: 'schutz', wert })
export const gib = (name: Zustand, wert: Zahl, ziel: Ziel = 'selbst'): Baustein => ({
  t: 'zustand',
  z: name,
  wert,
  ziel,
})
export const ziehen = (wert: Zahl): Baustein => ({ t: 'ziehen', wert })
export const puste = (wert: Zahl): Baustein => ({ t: 'puste', wert })
export const heilen = (wert: Zahl): Baustein => ({ t: 'heilen', wert })
export const schwung = (wert: Zahl): Baustein => ({ t: 'schwung', wert })
export const entladen = (...tu: Baustein[]): Baustein => ({ t: 'entladen', tu })
export const inFahrt = (dann: Baustein[], sonst?: Baustein[]): Baustein =>
  sonst ? { t: 'wenn', bed: { art: 'inFahrt' }, dann, sonst } : { t: 'wenn', bed: { art: 'inFahrt' }, dann }
export const beginn = (...tu: Baustein[]): Haken[] => [{ wann: 'kampfBeginn', tu }]
