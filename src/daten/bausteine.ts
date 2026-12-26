// Kurzschreibweisen für die Inhalte. Kein eigener Inhalt.
import type { Baustein, Bedingung, Haken, Zaehler, Zahl, Ziel, Zustand } from '../sim/typen.ts'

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
/** Grundwert und dazu `mal` je `teiler` des Zählers: «5 Schaden, dazu 1 je 5 Schutz» */
export const dazu = (grund: Zahl, jeZahl: Zahl): Zahl => ({ ...jeZahl, ...grund })
/** Zähler, die einen Zustand zählen: `jeZ('amZiel', 'nass', 1)` */
export const jeZ = (
  zaehler: 'beiDir' | 'amZiel' | 'maschinenMit',
  zustand: Zustand,
  mal: number,
  malPlus = 0,
  teiler = 1,
): Zahl => ({ ...je(zaehler, mal, malPlus, teiler), z: zustand })
/** Im Haken eines Talents: zwei gleiche wirken doppelt */
export const jeStapel = (wert: Zahl): Zahl => ({ ...wert, jeStapel: true })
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

export const wenn = (bed: Bedingung, dann: Baustein[], sonst?: Baustein[]): Baustein =>
  sonst ? { t: 'wenn', bed, dann, sonst } : { t: 'wenn', bed, dann }
/** «Ab 10 Schutz: …»; `zustand` für Zähler, die einen Zustand zählen */
export const ab = (
  was: Zaehler,
  n: number,
  dann: Baustein[],
  sonst?: Baustein[],
  zustand?: Zustand,
): Baustein => wenn(zustand ? { art: 'ab', was, n, z: zustand } : { art: 'ab', was, n }, dann, sonst)
export const alsFundstueck = (dann: Baustein[], sonst?: Baustein[]): Baustein =>
  wenn({ art: 'fundstueck' }, dann, sonst)
export const rempeln = (...tu: Baustein[]): Baustein => ({ t: 'rempeln', tu })
/** Ohne Anzahl alle. `bleiben`: Nur die Rückwege wirken, die Bälle bleiben liegen. */
export const holen = (anzahl?: Zahl, bleiben = false): Baustein => ({
  t: 'holen',
  ...(anzahl ? { anzahl } : {}),
  ...(bleiben ? { bleiben } : {}),
})
/** `rest`: Die abgerundete Hälfte des Nass bleibt. */
export const kurzschluss = (wert: Zahl, ziel: 'eins' | 'alle' = 'eins', rest?: 'haelfte'): Baustein => ({
  t: 'kurzschluss',
  wert,
  ziel,
  ...(rest ? { rest } : {}),
})
export const schwelle = (wert: Zahl, ziel: 'eins' | 'alle' = 'eins'): Baustein => ({
  t: 'schwelle',
  wert,
  ziel,
})
/** Ohne Anzahl alle, jedes `mal` Mal */
export const hallen = (anzahl?: Zahl, mal = 1): Baustein => ({
  t: 'hallen',
  ...(anzahl ? { anzahl } : {}),
  ...(mal > 1 ? { mal } : {}),
})
/** Ohne Anzahl alles */
export const ausbuddeln = (anzahl?: Zahl): Baustein =>
  anzahl ? { t: 'ausbuddeln', anzahl } : { t: 'ausbuddeln' }
export const vergraben = (anzahl: Zahl, aus: 'hand' | 'ablage' = 'hand'): Baustein => ({
  t: 'waehlen',
  aus,
  anzahl,
  tat: 'vergraben',
})
