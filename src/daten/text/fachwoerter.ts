// Macht aus einer Zeichenkette mit Zahlmarken Teile: Text, Zahlen und Fachwörter zum Antippen.
import type { Textzeile } from '../../sim/typen.ts'
import { BEGRIFFE } from '../begriffe.ts'
import { ZUSTAENDE } from '../index.ts'

/** Gebeugte Formen, wo sie in erzeugten Texten vorkommen: «je nasse Maschine», «Eingefrorene nehmen …» */
const GEBEUGT: Record<string, string> = { nass: '[Nn]assen?', eingefroren: '[Ee]ingefrorenen?' }

let suche: { alle: RegExp; einzeln: [string, RegExp][] } | null = null
function fachwoerter() {
  if (suche) return suche
  const paare: [string, string][] = Object.values(BEGRIFFE).flatMap((b): [string, string][] =>
    b.muster ? [[b.id, b.muster]] : [],
  )
  // Talente und Kartenfolgen erklären sich im Satz selbst.
  for (const d of Object.values(ZUSTAENDE)) {
    const formen = GEBEUGT[d.id]
    if (d.erklaerung) paare.push([d.id, formen ? `${d.name}|${formen}` : d.name])
  }
  suche = {
    alle: new RegExp(
      `⟦(-?\\d+):(-?\\d+)⟧|(?<![\\p{L}-])(?:${paare.map(([, m]) => m).join('|')})(?![\\p{L}-])`,
      'gu',
    ),
    einzeln: paare.map(([id, m]) => [id, new RegExp(`^(?:${m})$`, 'u')]),
  }
  return suche
}

/** Zerlegt einen Text in Teile: Zahlen, Fachwörter (je Text nur beim ersten Mal) und den Rest. `ohne` wird nicht verlinkt. */
export function mitBegriffen(text: string, ohne?: string, gesehen = new Set<string>()): Textzeile {
  const { alle, einzeln } = fachwoerter()
  const teile: Textzeile = []
  let von = 0
  for (const t of text.matchAll(alle)) {
    const [ganz, wert, basis] = t
    const id = wert === undefined ? einzeln.find(([, m]) => m.test(ganz))?.[0] : undefined
    if (wert === undefined && (id === undefined || id === ohne || gesehen.has(id))) continue
    if (t.index > von) teile.push({ art: 'text', text: text.slice(von, t.index) })
    if (id === undefined) teile.push({ art: 'zahl', wert: Number(wert), basis: Number(basis) })
    else {
      gesehen.add(id)
      teile.push({ art: 'begriff', id, text: ganz })
    }
    von = t.index + ganz.length
  }
  if (von < text.length) teile.push({ art: 'text', text: text.slice(von) })
  return teile
}

/** Reiner Text einer Zeile, zum Beispiel für Vorlesehilfen */
export const alsText = (zeile: Textzeile): string =>
  zeile.map((t) => (t.art === 'zahl' ? `${t.wert}` : t.text)).join('')
