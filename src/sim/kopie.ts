// Schnelles, vollständiges Kopieren des Laufs. `tu` läuft beim Suchbot sehr oft, structuredClone wäre dafür zu langsam.
import type { Lauf } from './typen.ts'

/** Tiefe Kopie von reinem JSON. Spread übernimmt die Felder am Stück, danach folgen nur noch Objekte und Listen. */
function tief<T>(v: T): T {
  if (Array.isArray(v)) {
    const neu = v.slice()
    for (let i = 0; i < neu.length; i++) {
      const w = neu[i]
      if (typeof w === 'object' && w !== null) neu[i] = tief(w)
    }
    return neu as T
  }
  const neu = { ...v } as Record<string, unknown>
  for (const s in neu) {
    const w = neu[s]
    if (typeof w === 'object' && w !== null) neu[s] = tief(w)
  }
  return neu as T
}

/** Für Vorausrechnungen, die nur den Kampf weiterspielen und dann verworfen werden: Deck, Weg und so weiter sind geteilt. */
export function kopiereKampf(l: Lauf): Lauf {
  return {
    ...l,
    zufall: { ...l.zufall },
    relikte: l.relikte.map((r) => ({ ...r })),
    kampf: l.kampf && tief(l.kampf),
  }
}

/** Unabhängige Kopie. Einzige Ausnahme: Im Kampf wird `weg` geteilt; dort liest ihn niemand, ein neuer Akt ersetzt ihn ganz. */
export function kopiere(l: Lauf): Lauf {
  if (l.phase !== 'kampf') return tief(l)
  const neu = tief({ ...l, weg: null })
  return { ...neu, weg: l.weg }
}
